import pool from '../config/db.js';

export const CaseQueries = {
  async findById(id, { publicOnly = false } = {}) {
    const fields = publicOnly
      ? `c.id, c.title, c.public_name, c.category, c.city, c.area, c.story, c.status,
         c.target_amount, c.raised_amount, c.source_video_url, c.video_platform, c.volunteer_id,
         c.verified_at, c.published_at, c.created_at, c.updated_at,
         u.name as volunteer_name, u.avatar_url as volunteer_avatar`
      : 'c.*, u.name as volunteer_name, u.email as volunteer_email, u.avatar_url as volunteer_avatar';
    const [rows] = await pool.execute(
      `SELECT ${fields}
       FROM cases c
       LEFT JOIN users u ON c.volunteer_id = u.id
       WHERE c.id = ? LIMIT 1`,
      [id]
    );
    if (!rows[0]) return null;

    const caseItem = rows[0];

    // Fetch media
    const [mediaRows] = await pool.execute(
      publicOnly
        ? 'SELECT id, url, resource_type, format, display_order FROM case_media WHERE case_id = ? ORDER BY display_order ASC, created_at ASC'
        : 'SELECT id, url, public_id, resource_type, format, display_order FROM case_media WHERE case_id = ? ORDER BY display_order ASC, created_at ASC',
      [id]
    );
    caseItem.media = mediaRows;

    // Fetch itemized needs
    const [needsRows] = await pool.execute(
      'SELECT id, item, cost, display_order FROM case_needs WHERE case_id = ? ORDER BY display_order ASC',
      [id]
    );
    caseItem.needs = needsRows;

    // Fetch updates
    const [updatesRows] = await pool.execute(
      'SELECT id, title, body, author_name, created_at FROM case_updates WHERE case_id = ? ORDER BY created_at DESC',
      [id]
    );
    caseItem.updates = updatesRows;

    return caseItem;
  },

  async findPrivateData(caseId) {
    const [rows] = await pool.execute(
      'SELECT * FROM case_private_data WHERE case_id = ? LIMIT 1',
      [caseId]
    );
    const [docs] = await pool.execute(
      'SELECT * FROM case_private_documents WHERE case_id = ? ORDER BY created_at ASC',
      [caseId]
    );
    return { privateData: rows[0] || null, documents: docs };
  },

  async create(caseData, privateData = null, mediaItems = [], needs = []) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await connection.execute(
        `INSERT INTO cases 
          (id, title, public_name, category, city, area, full_address, story, status, target_amount, raised_amount, source_video_url, video_platform, volunteer_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          caseData.id,
          caseData.title,
          caseData.publicName,
          caseData.category,
          caseData.city,
          caseData.area || null,
          caseData.fullAddress || null,
          caseData.story,
          caseData.status || 'PENDING_REVIEW',
          caseData.targetAmount || null,
          0.00,
          caseData.sourceVideoUrl || null,
          caseData.videoPlatform || null,
          caseData.volunteerId,
        ]
      );

      // Save private data if provided
      if (privateData) {
        await connection.execute(
          `INSERT INTO case_private_data
            (id, case_id, beneficiary_name, beneficiary_cnic, beneficiary_phone, representative_name, representative_phone, consent_granted, internal_notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            privateData.id,
            caseData.id,
            privateData.beneficiaryName || null,
            privateData.beneficiaryCNIC || null,
            privateData.beneficiaryPhone || null,
            privateData.representativeName || null,
            privateData.representativePhone || null,
            1,
            privateData.internalNotes || null,
          ]
        );
      }

      // Save media
      if (mediaItems && mediaItems.length > 0) {
        for (const m of mediaItems) {
          await connection.execute(
            `INSERT INTO case_media (id, case_id, url, public_id, resource_type, format, display_order)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              m.id,
              caseData.id,
              m.url || m.secure_url || null,
              m.publicId || m.public_id || null,
              m.resourceType || m.resource_type || 'image',
              m.format || null,
              m.displayOrder ?? 0
            ]
          );
        }
      }

      // Save itemized needs
      if (needs && needs.length > 0) {
        for (const n of needs) {
          await connection.execute(
            `INSERT INTO case_needs (id, case_id, item, cost, display_order)
             VALUES (?, ?, ?, ?, ?)`,
            [n.id, caseData.id, n.item, n.cost, n.displayOrder || 0]
          );
        }
      }

      // Increment volunteer cases count
      await connection.execute(
        'UPDATE users SET cases_count = cases_count + 1 WHERE id = ?',
        [caseData.volunteerId]
      );

      await connection.commit();
      connection.release();
      return this.findById(caseData.id);
    } catch (err) {
      await connection.rollback();
      connection.release();
      throw err;
    }
  },

  async update(id, volunteerId, updateFields) {
    const { title, publicName, category, city, area, fullAddress, story, targetAmount, sourceVideoUrl, videoPlatform } = updateFields;
    const [result] = await pool.execute(
      `UPDATE cases 
       SET title = COALESCE(?, title),
           public_name = COALESCE(?, public_name),
           category = COALESCE(?, category),
           city = COALESCE(?, city),
           area = COALESCE(?, area),
           full_address = COALESCE(?, full_address),
           story = COALESCE(?, story),
           target_amount = COALESCE(?, target_amount),
           source_video_url = COALESCE(?, source_video_url),
           video_platform = COALESCE(?, video_platform)
       WHERE id = ? AND volunteer_id = ?`,
      [title || null, publicName || null, category || null, city || null, area || null, fullAddress || null, story || null, targetAmount || null, sourceVideoUrl || null, videoPlatform || null, id, volunteerId]
    );
    if (result.affectedRows === 0) {
      const [ownedRows] = await pool.execute(
        'SELECT id FROM cases WHERE id = ? AND volunteer_id = ? LIMIT 1',
        [id, volunteerId]
      );
      if (!ownedRows[0]) return null;
    }
    return this.findById(id);
  },

  async delete(id, volunteerId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Retrieve media public_ids for Cloudinary deletion
      const [mediaRows] = await connection.execute(
        'SELECT public_id, resource_type FROM case_media WHERE case_id = ?',
        [id]
      );

      // Delete case (cascade handles child tables)
      const [res] = await connection.execute(
        'DELETE FROM cases WHERE id = ? AND volunteer_id = ?',
        [id, volunteerId]
      );

      if (res.affectedRows > 0) {
        await connection.execute(
          'UPDATE users SET cases_count = GREATEST(0, cases_count - 1) WHERE id = ?',
          [volunteerId]
        );
      }

      await connection.commit();
      connection.release();
      return { success: res.affectedRows > 0, mediaToDelete: mediaRows };
    } catch (err) {
      await connection.rollback();
      connection.release();
      throw err;
    }
  },

  async listPublic({ category, city, search, limit = 12, offset = 0 }) {
    let sql = `SELECT c.id, c.title, c.public_name, c.category, c.city, c.area, c.story, c.status, 
                      c.target_amount, c.raised_amount, c.source_video_url, c.video_platform, c.volunteer_id,
                      c.published_at, c.created_at, u.name as volunteer_name, u.avatar_url as volunteer_avatar,
                      (SELECT url FROM case_media cm WHERE cm.case_id = c.id ORDER BY display_order ASC LIMIT 1) as primary_media_url,
                      (SELECT resource_type FROM case_media cm WHERE cm.case_id = c.id ORDER BY display_order ASC LIMIT 1) as primary_media_type
               FROM cases c
               LEFT JOIN users u ON c.volunteer_id = u.id
               WHERE c.status IN ('PUBLISHED', 'VERIFIED')`;
    const params = [];

    if (category && category !== 'All') {
      sql += ' AND c.category = ?';
      params.push(category);
    }
    if (city && city !== 'All') {
      sql += ' AND c.city = ?';
      params.push(city);
    }
    if (search) {
      sql += ' AND (c.title LIKE ? OR c.story LIKE ? OR c.public_name LIKE ? OR c.city LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY c.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.execute(sql, params);

    let countSql = "SELECT COUNT(*) as total FROM cases c WHERE c.status IN ('PUBLISHED', 'VERIFIED')";
    const countParams = [];
    if (category && category !== 'All') {
      countSql += ' AND c.category = ?';
      countParams.push(category);
    }
    if (city && city !== 'All') {
      countSql += ' AND c.city = ?';
      countParams.push(city);
    }
    if (search) {
      countSql += ' AND (c.title LIKE ? OR c.story LIKE ? OR c.public_name LIKE ? OR c.city LIKE ?)';
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
    }

    const [countRows] = await pool.execute(countSql, countParams);
    return { data: rows, total: countRows[0].total };
  },

  async listByVolunteer(volunteerId) {
    const [rows] = await pool.execute(
      `SELECT c.*,
              (SELECT url FROM case_media cm WHERE cm.case_id = c.id ORDER BY display_order ASC LIMIT 1) as primary_media_url
       FROM cases c
       WHERE c.volunteer_id = ?
       ORDER BY c.created_at DESC`,
      [volunteerId]
    );
    return rows;
  },

  async listPublicByVolunteer(volunteerId) {
    const [rows] = await pool.execute(
      `SELECT c.id, c.title, c.public_name, c.category, c.city, c.area, c.story, c.status,
              c.target_amount, c.raised_amount, c.published_at, c.created_at,
              (SELECT url FROM case_media cm WHERE cm.case_id = c.id ORDER BY display_order ASC LIMIT 1) as primary_media_url,
              (SELECT resource_type FROM case_media cm WHERE cm.case_id = c.id ORDER BY display_order ASC LIMIT 1) as primary_media_type
       FROM cases c
       WHERE c.volunteer_id = ? AND c.status IN ('PUBLISHED', 'VERIFIED')
       ORDER BY c.created_at DESC`,
      [volunteerId]
    );
    return rows;
  },

  async listAllAdmin({ status, category, search, limit = 20, offset = 0 }) {
    let sql = `SELECT c.*, u.name as volunteer_name, u.email as volunteer_email,
                      (SELECT url FROM case_media cm WHERE cm.case_id = c.id ORDER BY display_order ASC LIMIT 1) as primary_media_url,
                      (SELECT resource_type FROM case_media cm WHERE cm.case_id = c.id ORDER BY display_order ASC LIMIT 1) as primary_media_type
               FROM cases c
               LEFT JOIN users u ON c.volunteer_id = u.id
               WHERE 1=1`;
    const params = [];

    if (status && status !== 'All') {
      sql += ' AND c.status = ?';
      params.push(status);
    }
    if (category && category !== 'All') {
      sql += ' AND c.category = ?';
      params.push(category);
    }
    if (search) {
      sql += ' AND (c.title LIKE ? OR c.public_name LIKE ? OR u.name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    sql += ' ORDER BY c.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.execute(sql, params);
    let countSql = 'SELECT COUNT(*) as total FROM cases c LEFT JOIN users u ON c.volunteer_id = u.id WHERE 1=1';
    const countParams = [];
    if (status && status !== 'All') {
      countSql += ' AND c.status = ?';
      countParams.push(status);
    }
    if (category && category !== 'All') {
      countSql += ' AND c.category = ?';
      countParams.push(category);
    }
    if (search) {
      countSql += ' AND (c.title LIKE ? OR c.public_name LIKE ? OR u.name LIKE ?)';
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    const [countRows] = await pool.execute(countSql, countParams);
    return { data: rows, total: countRows[0].total };
  },

  async updateStatusAdmin(caseId, status, feedback = '') {
    const publishedAt = status === 'PUBLISHED' ? new Date() : null;
    const closedAt = status === 'CLOSED' ? new Date() : null;

    let sql = `UPDATE cases 
               SET status = ?,
                   admin_feedback = ?,
                   verified_by_admin = CASE WHEN ? IN ('VERIFIED','PUBLISHED') THEN 1 ELSE verified_by_admin END,
                   verified_at = CASE WHEN ? IN ('VERIFIED','PUBLISHED') AND verified_at IS NULL THEN CURRENT_TIMESTAMP ELSE verified_at END,
                   published_at = COALESCE(?, published_at),
                   closed_at = COALESCE(?, closed_at)
               WHERE id = ?`;
    await pool.execute(sql, [status, feedback || null, status, status, publishedAt, closedAt, caseId]);
    return this.findById(caseId);
  }
};
