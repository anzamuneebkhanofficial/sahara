import pool from '../config/db.js';

export const StatsQueries = {
  async getPublicStats() {
    const [[totals]] = await pool.execute(
      `SELECT
         (SELECT COUNT(*) FROM users) AS total_registered_users,
         (SELECT COUNT(*) FROM users
          WHERE account_status = 'ACTIVE' AND is_verified = 1
            AND EXISTS (
              SELECT 1 FROM audit_logs
              WHERE audit_logs.target_id = users.id
                AND audit_logs.action = 'VOLUNTEER_VERIFIED'
                AND audit_logs.performed_by_role = 'ADMIN'
            )) AS total_verified_volunteers,
         (SELECT COUNT(*) FROM organizations) AS total_registered_organizations,
         (SELECT COUNT(*) FROM organizations
          WHERE account_status = 'ACTIVE' AND is_verified = 1
            AND EXISTS (
              SELECT 1 FROM audit_logs
              WHERE audit_logs.target_id = organizations.id
                AND audit_logs.action = 'ORGANIZATION_VERIFIED'
                AND audit_logs.performed_by_role = 'ADMIN'
            )) AS total_verified_organizations,
         (SELECT COUNT(*) FROM cases) AS total_cases_reported,
         (SELECT COUNT(*) FROM cases WHERE status IN ('PUBLISHED', 'VERIFIED')) AS total_published_cases`
    );
    const [categories] = await pool.execute(
      `SELECT category, COUNT(*) as count 
       FROM cases 
       WHERE status IN ('PUBLISHED', 'VERIFIED')
       GROUP BY category 
       ORDER BY count DESC`
    );

    return {
      totalRegisteredUsers: totals.total_registered_users,
      totalVerifiedVolunteers: totals.total_verified_volunteers,
      totalRegisteredOrganizations: totals.total_registered_organizations,
      totalVerifiedOrganizations: totals.total_verified_organizations,
      totalVolunteers: totals.total_registered_users,
      totalOrganizations: totals.total_verified_organizations,
      totalCases: totals.total_cases_reported,
      totalPublishedCases: totals.total_published_cases,
      casesByCategory: categories,
    };
  },

  async getAdminStats() {
    const [volunteers] = await pool.execute('SELECT COUNT(*) as total FROM users');
    const [organizations] = await pool.execute('SELECT COUNT(*) as total FROM organizations');
    const [cases] = await pool.execute('SELECT COUNT(*) as total FROM cases');
    const [pendingCases] = await pool.execute("SELECT COUNT(*) as total FROM cases WHERE status = 'PENDING_REVIEW'");
    const [pendingOrgs] = await pool.execute("SELECT COUNT(*) as total FROM organizations WHERE account_status = 'PENDING'");
    const [reports] = await pool.execute("SELECT COUNT(*) as total FROM reports WHERE status = 'PENDING'");
    const [verifiedVolunteers] = await pool.execute(
      `SELECT COUNT(*) as total FROM users
       WHERE account_status = 'ACTIVE' AND is_verified = 1
         AND EXISTS (
           SELECT 1 FROM audit_logs
           WHERE audit_logs.target_id = users.id
             AND audit_logs.action = 'VOLUNTEER_VERIFIED'
             AND audit_logs.performed_by_role = 'ADMIN'
         )`
    );

    return {
      totalVolunteers: volunteers[0].total || 0,
      verifiedVolunteers: verifiedVolunteers[0].total || 0,
      totalOrganizations: organizations[0].total || 0,
      totalCases: cases[0].total || 0,
      pendingCases: pendingCases[0].total || 0,
      pendingOrganizations: pendingOrgs[0].total || 0,
      pendingReports: reports[0].total || 0,
    };
  }
};
