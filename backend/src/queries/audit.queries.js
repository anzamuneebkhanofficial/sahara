import pool from '../config/db.js';

export const AuditQueries = {
  async log({ id, action, performedBy, performedByRole, targetType, targetId, details, ipAddress }, executor = pool) {
    try {
      await executor.execute(
        `INSERT INTO audit_logs 
          (id, action, performed_by, performed_by_role, target_type, target_id, details, ip_address)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, action, performedBy, performedByRole, targetType, targetId, details || null, ipAddress || null]
      );
    } catch (err) {
      console.error(JSON.stringify({
        level: 'error',
        event: 'audit_log_write_failed',
        action,
        targetType,
        targetId,
        code: err.code,
        message: err.message,
        stack: err.stack,
      }));
      throw err;
    }
  },

  async listRecent({ limit = 50, offset = 0 }) {
    const [rows] = await pool.execute(
      'SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [Number(limit), Number(offset)]
    );
    const [countRows] = await pool.execute('SELECT COUNT(*) as total FROM audit_logs');
    return { data: rows, total: countRows[0].total };
  }
};
