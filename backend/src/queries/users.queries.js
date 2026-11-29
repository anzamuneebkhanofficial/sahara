import pool from '../config/db.js';
import { AuditQueries } from './audit.queries.js';

export const UserQueries = {
  async findByEmail(email) {
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE email = ? LIMIT 1',
      [email.toLowerCase().trim()]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const [rows] = await pool.execute(
      'SELECT id, name, email, phone, bio, avatar_url, city, is_verified, account_status, cases_count, created_at FROM users WHERE id = ? LIMIT 1',
      [id]
    );
    return rows[0] || null;
  },

  async findPublicById(id) {
    const [rows] = await pool.execute(
      `SELECT id, name, bio, avatar_url, city, is_verified, cases_count, created_at
       FROM users
       WHERE id = ? AND account_status = 'ACTIVE' AND is_verified = 1
         AND EXISTS (
           SELECT 1 FROM audit_logs
           WHERE audit_logs.target_id = users.id
             AND audit_logs.action = 'VOLUNTEER_VERIFIED'
             AND audit_logs.performed_by_role = 'ADMIN'
         )
       LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async create({ id, name, email, passwordHash, phone, city }, auditEvent) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      await connection.execute(
        `INSERT INTO users (id, name, email, password_hash, phone, city, is_verified, account_status, cases_count)
         VALUES (?, ?, ?, ?, ?, ?, 0, 'ACTIVE', 0)`,
        [id, name.trim(), email.toLowerCase().trim(), passwordHash, phone || null, city || null]
      );
      await AuditQueries.log(auditEvent, connection);
      await connection.commit();
    } catch (error) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('[VolunteerRegistration] Rollback failed:', rollbackError.stack || rollbackError.message);
      }
      throw error;
    } finally {
      connection.release();
    }
    return { id, name: name.trim(), email: email.toLowerCase().trim() };
  },

  async updateVerification(id, isVerified, auditEvent) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [users] = await connection.execute(
        "SELECT id FROM users WHERE id = ? AND account_status = 'ACTIVE' LIMIT 1",
        [id]
      );
      if (users.length === 0) {
        await connection.rollback();
        return null;
      }
      await connection.execute(
        "UPDATE users SET is_verified = ? WHERE id = ? AND account_status = 'ACTIVE'",
        [isVerified ? 1 : 0, id]
      );
      await AuditQueries.log(auditEvent, connection);
      await connection.commit();
    } catch (error) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error('[VolunteerVerification] Rollback failed:', rollbackError.stack || rollbackError.message);
      }
      throw error;
    } finally {
      connection.release();
    }
    return this.findById(id);
  },

  async updateProfile(id, { name, phone, bio, city, avatarUrl, avatarPublicId }) {
    await pool.execute(
      `UPDATE users 
       SET name = COALESCE(?, name),
           phone = COALESCE(?, phone),
           bio = COALESCE(?, bio),
           city = COALESCE(?, city),
           avatar_url = COALESCE(?, avatar_url),
           avatar_public_id = COALESCE(?, avatar_public_id)
       WHERE id = ?`,
      [name || null, phone || null, bio || null, city || null, avatarUrl || null, avatarPublicId || null, id]
    );
    return this.findById(id);
  },

  async incrementCaseCount(id) {
    await pool.execute('UPDATE users SET cases_count = cases_count + 1 WHERE id = ?', [id]);
  },

  async decrementCaseCount(id) {
    await pool.execute('UPDATE users SET cases_count = GREATEST(0, cases_count - 1) WHERE id = ?', [id]);
  },

  async listVolunteers({ limit = 20, offset = 0, search = '' }) {
    const conditions = ['account_status = "ACTIVE"'];
    const params = [];
    if (search) {
      conditions.push('(name LIKE ? OR city LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    const where = `WHERE ${conditions.join(' AND ')}`;
    const sql = `SELECT users.id, users.name, users.email, users.phone, users.bio, users.avatar_url,
                        users.city,
                        (users.is_verified = 1 AND EXISTS (
                          SELECT 1 FROM audit_logs
                          WHERE audit_logs.target_id = users.id
                            AND audit_logs.action = 'VOLUNTEER_VERIFIED'
                            AND audit_logs.performed_by_role = 'ADMIN'
                        )) AS is_verified,
                        users.cases_count, users.created_at
                 FROM users ${where}
                 ORDER BY cases_count DESC, created_at DESC LIMIT ? OFFSET ?`;
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.execute(sql, params);
    const [countRows] = await pool.execute(`SELECT COUNT(*) as total FROM users ${where}`, params.slice(0, -2));
    return { data: rows, total: countRows[0].total };
  }
};
