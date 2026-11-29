import pool from '../config/db.js';

export const ReportQueries = {
  async create({ id, caseId, reporterName, reporterEmail, category, description }) {
    await pool.execute(
      `INSERT INTO reports (id, case_id, reporter_name, reporter_email, category, description, status)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDING')`,
      [id, caseId, reporterName || 'Anonymous', reporterEmail || null, category, description]
    );
    const [rows] = await pool.execute('SELECT * FROM reports WHERE id = ?', [id]);
    return rows[0];
  },

  async list({ status = 'ALL', limit = 20, offset = 0 }) {
    let sql = `SELECT r.*, c.title as case_title 
               FROM reports r 
               LEFT JOIN cases c ON r.case_id = c.id`;
    const params = [];
    if (status !== 'ALL') {
      sql += ' WHERE r.status = ?';
      params.push(status);
    }
    sql += ' ORDER BY r.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), Number(offset));

    const [rows] = await pool.execute(sql, params);
    const [countRows] = await pool.execute('SELECT COUNT(*) as total FROM reports');
    return { data: rows, total: countRows[0].total };
  },

  async resolve(id, resolutionNote) {
    await pool.execute(
      `UPDATE reports 
       SET status = 'RESOLVED', resolution_note = ?, resolved_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      [resolutionNote, id]
    );
    const [rows] = await pool.execute('SELECT * FROM reports WHERE id = ?', [id]);
    return rows[0];
  }
};
