import pool from '../config/db.js';
import { AuditQueries } from './audit.queries.js';

export const OrganizationQueries = {
  async findByEmail(email) {
    const [rows] = await pool.execute(
      'SELECT * FROM organizations WHERE email = ? LIMIT 1',
      [email.toLowerCase().trim()]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT id, name, email, phone, description, website, logo_url, city, address, 
              registration_number, category, is_verified, account_status, created_at 
       FROM organizations WHERE id = ? LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async create({ id, name, email, passwordHash, phone, description, website, city, address, registrationNumber, category }, auditEvent) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.execute(
        `INSERT INTO organizations
          (id, name, email, password_hash, phone, description, website, city, address, registration_number, category, is_verified, account_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'PENDING')`,
        [
          id,
          name.trim(),
          email.toLowerCase().trim(),
          passwordHash,
          phone || null,
          description || null,
          website || null,
          city || null,
          address || null,
          registrationNumber || null,
          category || null,
        ]
      );
      await AuditQueries.log(auditEvent, connection);
      await connection.commit();
      return { id, name: name.trim(), email: email.toLowerCase().trim(), account_status: 'PENDING', is_verified: 0 };
    } catch (error) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('[OrganizationRegistration] Rollback failed:', rollbackError.stack || rollbackError.message);
      }
      throw error;
    } finally {
      connection.release();
    }
  },

  async listPublic({ limit = 20, offset = 0, category = '', city = '', search = '' }) {
    const conditions = [
      "account_status = 'ACTIVE'",
      'is_verified = 1',
      `EXISTS (
        SELECT 1 FROM audit_logs
        WHERE audit_logs.target_id = organizations.id
          AND audit_logs.action = 'ORGANIZATION_VERIFIED'
          AND audit_logs.performed_by_role = 'ADMIN'
      )`,
    ];
    const params = [];

    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (city) {
      conditions.push('city = ?');
      params.push(city);
    }
    if (search) {
      conditions.push('(name LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;
    const sql = `SELECT id, name, description, website, logo_url, city, category, is_verified, created_at
                 FROM organizations ${where}
                 ORDER BY name ASC LIMIT ? OFFSET ?`;
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.execute(sql, params);
    const [countRows] = await pool.execute(
      `SELECT COUNT(*) as total FROM organizations ${where}`,
      params.slice(0, -2)
    );
    return { data: rows, total: countRows[0].total };
  },

  async listAllAdmin({ limit = 50, offset = 0, status = '' }) {
    let sql = `SELECT organizations.id, organizations.name, organizations.email, organizations.phone,
                      organizations.description, organizations.website, organizations.logo_url,
                      organizations.city, organizations.address, organizations.registration_number,
                      organizations.category,
                      (organizations.is_verified = 1 AND EXISTS (
                        SELECT 1 FROM audit_logs
                        WHERE audit_logs.target_id = organizations.id
                          AND audit_logs.action = 'ORGANIZATION_VERIFIED'
                          AND audit_logs.performed_by_role = 'ADMIN'
                      )) AS is_verified,
                      organizations.account_status, organizations.created_at
               FROM organizations`;
    const params = [];
    if (status && status !== 'ALL') {
      sql += ' WHERE account_status = ?';
      params.push(status);
    }
    sql += " ORDER BY CASE account_status WHEN 'PENDING' THEN 0 WHEN 'ACTIVE' THEN 1 ELSE 2 END, created_at DESC LIMIT ? OFFSET ?";
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.execute(sql, params);
    const [countRows] = await pool.execute(
      status && status !== 'ALL'
        ? 'SELECT COUNT(*) as total FROM organizations WHERE account_status = ?'
        : 'SELECT COUNT(*) as total FROM organizations',
      status && status !== 'ALL' ? [status] : []
    );
    return { data: rows, total: countRows[0].total };
  },

  async updateStatus(id, status, isVerified = 0, auditEvent) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [organizations] = await connection.execute(
        'SELECT id FROM organizations WHERE id = ? LIMIT 1',
        [id]
      );
      if (organizations.length === 0) {
        await connection.rollback();
        return null;
      }
      await connection.execute(
        'UPDATE organizations SET account_status = ?, is_verified = ? WHERE id = ?',
        [status, isVerified ? 1 : 0, id]
      );
      await AuditQueries.log(auditEvent, connection);
      await connection.commit();
    } catch (error) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('[OrganizationStatusUpdate] Rollback failed:', rollbackError.stack || rollbackError.message);
      }
      throw error;
    } finally {
      connection.release();
    }
    return this.findById(id);
  },

  async updateProfile(id, { phone, description, website, city, address, registrationNumber, category }) {
    await pool.execute(
      `UPDATE organizations
       SET phone = COALESCE(?, phone),
           description = COALESCE(?, description),
           website = COALESCE(?, website),
           city = COALESCE(?, city),
           address = COALESCE(?, address),
           registration_number = COALESCE(?, registration_number),
           category = COALESCE(?, category)
       WHERE id = ?`,
      [phone || null, description || null, website || null, city || null, address || null, registrationNumber || null, category || null, id]
    );
    return this.findById(id);
  },

  async listSavedCases(organizationId) {
    const [rows] = await pool.execute(
      `SELECT c.id, c.title, c.public_name, c.category, c.city, c.area, c.story, c.status,
              c.target_amount, c.raised_amount, c.published_at, c.created_at,
              u.name AS volunteer_name,
              (SELECT url FROM case_media cm WHERE cm.case_id = c.id ORDER BY display_order ASC LIMIT 1) AS primary_media_url,
              (SELECT resource_type FROM case_media cm WHERE cm.case_id = c.id ORDER BY display_order ASC LIMIT 1) AS primary_media_type
       FROM cases c
       LEFT JOIN users u ON c.volunteer_id = u.id
       WHERE c.status IN ('PUBLISHED', 'VERIFIED')
         AND EXISTS (
           SELECT 1 FROM audit_logs saved
           WHERE saved.target_type = 'case'
             AND saved.target_id = c.id
             AND saved.performed_by_role = 'ORGANIZATION'
             AND saved.performed_by = ?
             AND saved.action = 'ORGANIZATION_SAVED_CASE'
             AND NOT EXISTS (
               SELECT 1 FROM audit_logs newer
               WHERE newer.target_type = 'case'
                 AND newer.target_id = c.id
                 AND newer.performed_by_role = 'ORGANIZATION'
                 AND newer.performed_by = ?
                 AND newer.action IN ('ORGANIZATION_SAVED_CASE', 'ORGANIZATION_REMOVED_SAVED_CASE')
                 AND newer.created_at > saved.created_at
             )
         )
       ORDER BY c.created_at DESC`,
      [organizationId, organizationId]
    );
    return rows;
  },

  async isCaseSaved(organizationId, caseId) {
    const [rows] = await pool.execute(
      `SELECT action
       FROM audit_logs
       WHERE target_type = 'case'
         AND target_id = ?
         AND performed_by_role = 'ORGANIZATION'
         AND performed_by = ?
         AND action IN ('ORGANIZATION_SAVED_CASE', 'ORGANIZATION_REMOVED_SAVED_CASE')
       ORDER BY created_at DESC
       LIMIT 1`,
      [caseId, organizationId]
    );
    return rows[0]?.action === 'ORGANIZATION_SAVED_CASE';
  }
};
