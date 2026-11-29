import express from 'express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { AuthController } from '../controllers/auth.controller.js';
import { CaseController } from '../controllers/cases.controller.js';
import { StatsQueries } from '../queries/stats.queries.js';
import { OrganizationQueries } from '../queries/organizations.queries.js';
import { UserQueries } from '../queries/users.queries.js';
import { ReportQueries } from '../queries/reports.queries.js';
import { AuditQueries } from '../queries/audit.queries.js';
import { CaseQueries } from '../queries/cases.queries.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadBufferToCloudinary } from '../services/cloudinary.service.js';
import { apiError } from '../utils/api-response.js';

export const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }, // 100MB max
});

// ========================================================
// 1. PUBLIC ROUTES (No authentication required)
// ========================================================

// Platform live stats from MySQL
router.get('/public/stats', async (req, res, next) => {
  try {
    const stats = await StatsQueries.getPublicStats();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ success: true, stats });
  } catch (err) {
    next(err);
  }
});

// Cases listing & detail
router.get('/cases', CaseController.listPublicCases);
router.get('/cases/:id', CaseController.getCaseById);

// Public Volunteer Profiles
router.get('/volunteers/:id', async (req, res, next) => {
  try {
    const user = await UserQueries.findPublicById(req.params.id);
    if (!user) return apiError(res, 404, 'Volunteer profile not found', 'VOLUNTEER_NOT_FOUND');
    const userCases = await CaseQueries.listPublicByVolunteer(req.params.id);
    res.json({ success: true, user, cases: userCases });
  } catch (err) {
    next(err);
  }
});

// Public Organization directory
router.get('/organizations', async (req, res, next) => {
  try {
    const { category, city, search, page = 1, limit = 20 } = req.query;
    const pageNumber = Number(page);
    const pageSize = Number(limit);
    if (!Number.isInteger(pageNumber) || pageNumber < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
      return apiError(res, 400, 'Page must be positive and limit must be between 1 and 100.', 'INVALID_PAGINATION');
    }
    const offset = (pageNumber - 1) * pageSize;
    const result = await OrganizationQueries.listPublic({ category, city, search, limit: pageSize, offset });
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      success: true,
      organizations: result.data,
      pagination: { total: result.total, page: pageNumber, limit: pageSize, totalPages: Math.ceil(result.total / pageSize) },
    });
  } catch (err) {
    next(err);
  }
});

// Report a case
router.post('/reports', CaseController.reportCase);

// ========================================================
// 2. AUTHENTICATION ROUTES
// ========================================================
router.post('/auth/volunteer/register', AuthController.registerVolunteer);
router.post('/auth/volunteer/login', AuthController.loginVolunteer);
router.post('/auth/organization/register', AuthController.registerOrganization);
router.post('/auth/organization/login', AuthController.loginOrganization);
router.post('/auth/admin/login', AuthController.loginAdmin);
router.get('/auth/me', authenticate, AuthController.getMe);

// ========================================================
// 3. VOLUNTEER PROTECTED ROUTES
// ========================================================
router.post('/volunteer/cases', authenticate, authorize('VOLUNTEER'), CaseController.createCase);
router.get('/volunteer/my-cases', authenticate, authorize('VOLUNTEER'), CaseController.getMyCases);
router.get('/volunteer/cases/:id', authenticate, authorize('VOLUNTEER'), CaseController.getMyCase);
router.put('/volunteer/cases/:id', authenticate, authorize('VOLUNTEER'), CaseController.updateCase);
router.delete('/volunteer/cases/:id', authenticate, authorize('VOLUNTEER'), CaseController.deleteCase);

router.put('/volunteer/profile', authenticate, authorize('VOLUNTEER'), async (req, res, next) => {
  try {
    const updated = await UserQueries.updateProfile(req.user.id, req.body);
    res.json({ success: true, message: 'Profile updated successfully', user: updated });
  } catch (err) {
    next(err);
  }
});

// ========================================================
// 4. ORGANIZATION PROTECTED ROUTES
// ========================================================
router.get('/organization/cases', authenticate, authorize('ORGANIZATION'), CaseController.listPublicCases);
router.get('/organization/profile', authenticate, authorize('ORGANIZATION'), async (req, res, next) => {
  try {
    const org = await OrganizationQueries.findById(req.user.id);
    res.json({ success: true, organization: org });
  } catch (err) {
    next(err);
  }
});

router.put('/organization/profile', authenticate, authorize('ORGANIZATION'), async (req, res, next) => {
  try {
    const updated = await OrganizationQueries.updateProfile(req.user.id, req.body);
    await AuditQueries.log({
      id: randomUUID(),
      action: 'ORGANIZATION_PROFILE_UPDATED',
      performedBy: req.user.email,
      performedByRole: 'ORGANIZATION',
      targetType: 'organization',
      targetId: req.user.id,
      details: 'Organization profile information updated.',
      ipAddress: req.ip,
    });
    res.json({ success: true, message: 'Organization profile updated.', organization: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/organization/saved-cases', authenticate, authorize('ORGANIZATION'), async (req, res, next) => {
  try {
    const cases = await OrganizationQueries.listSavedCases(req.user.id);
    res.json({ success: true, cases });
  } catch (err) {
    next(err);
  }
});

router.get('/organization/cases/:id/saved', authenticate, authorize('ORGANIZATION'), async (req, res, next) => {
  try {
    const saved = await OrganizationQueries.isCaseSaved(req.user.id, req.params.id);
    res.json({ success: true, saved });
  } catch (err) {
    next(err);
  }
});

router.put('/organization/cases/:id/saved', authenticate, authorize('ORGANIZATION'), async (req, res, next) => {
  try {
    const { saved } = req.body;
    if (typeof saved !== 'boolean') {
      return apiError(res, 400, 'Saved status must be true or false.', 'INVALID_SAVED_STATUS');
    }
    const caseItem = await CaseQueries.findById(req.params.id);
    if (!caseItem || !['VERIFIED', 'PUBLISHED'].includes(caseItem.status)) {
      return apiError(res, 404, 'Verified case not found.', 'CASE_NOT_FOUND');
    }
    await AuditQueries.log({
      id: randomUUID(),
      action: saved ? 'ORGANIZATION_SAVED_CASE' : 'ORGANIZATION_REMOVED_SAVED_CASE',
      performedBy: req.user.id,
      performedByRole: 'ORGANIZATION',
      targetType: 'case',
      targetId: req.params.id,
      details: saved ? 'Organization saved a verified case for coordination.' : 'Organization removed a saved case.',
      ipAddress: req.ip,
    });
    res.json({ success: true, saved });
  } catch (err) {
    next(err);
  }
});

// ========================================================
// 5. ADMIN PROTECTED ROUTES
// ========================================================
router.get('/admin/stats', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const stats = await StatsQueries.getAdminStats();
    res.json({ success: true, stats });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/cases', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { status, category, search, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    const result = await CaseQueries.listAllAdmin({ status, category, search, limit, offset });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/cases/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const caseItem = await CaseQueries.findById(req.params.id);
    if (!caseItem) {
      return apiError(res, 404, 'Case not found.', 'CASE_NOT_FOUND');
    }
    res.json({ success: true, case: caseItem });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/cases/:id/private', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const data = await CaseQueries.findPrivateData(req.params.id);
    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/cases/:id/status', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { status, feedback } = req.body;
    const allowedStatuses = ['NEEDS_MORE_INFO', 'VERIFIED', 'PUBLISHED', 'REJECTED', 'FLAGGED', 'CLOSED'];
    if (!allowedStatuses.includes(status)) {
      return apiError(res, 400, 'A valid case review status is required.', 'INVALID_CASE_STATUS');
    }
    const updated = await CaseQueries.updateStatusAdmin(req.params.id, status, feedback);
    if (!updated) {
      return apiError(res, 404, 'Case not found.', 'CASE_NOT_FOUND');
    }
    res.json({ success: true, message: `Case status changed to ${status}`, case: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/organizations', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const result = await OrganizationQueries.listAllAdmin({ limit: 50 });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/volunteers', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const result = await UserQueries.listVolunteers({ limit: 100 });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/volunteers/:id/verification', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { isVerified } = req.body;
    if (typeof isVerified !== 'boolean') {
      return apiError(res, 400, 'Verification status must be true or false.', 'INVALID_VERIFICATION_STATUS');
    }
    const volunteer = await UserQueries.updateVerification(req.params.id, isVerified, {
      id: randomUUID(),
      action: isVerified ? 'VOLUNTEER_VERIFIED' : 'VOLUNTEER_VERIFICATION_REVOKED',
      performedBy: req.user.email,
      performedByRole: 'ADMIN',
      targetType: 'user',
      targetId: req.params.id,
      details: `Volunteer verification ${isVerified ? 'granted' : 'revoked'} by administrator.`,
      ipAddress: req.ip,
    });
    if (!volunteer) {
      return apiError(res, 404, 'Active volunteer not found.', 'VOLUNTEER_NOT_FOUND');
    }
    res.json({ success: true, volunteer });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/organizations/:id/status', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { status, isVerified } = req.body;
    if (!['ACTIVE', 'SUSPENDED', 'PENDING'].includes(status) || typeof isVerified !== 'boolean') {
      return apiError(res, 400, 'A valid organization status and verification value are required.', 'INVALID_ORGANIZATION_STATUS');
    }
    const updated = await OrganizationQueries.updateStatus(req.params.id, status, isVerified, {
      id: randomUUID(),
      action: isVerified ? 'ORGANIZATION_VERIFIED' : 'ORGANIZATION_STATUS_UPDATED',
      performedBy: req.user.email,
      performedByRole: 'ADMIN',
      targetType: 'organization',
      targetId: req.params.id,
      details: `Organization status changed to ${status}; verification ${isVerified ? 'granted' : 'not granted'}.`,
      ipAddress: req.ip,
    });
    if (!updated) {
      return apiError(res, 404, 'Organization not found.', 'ORGANIZATION_NOT_FOUND');
    }
    res.json({ success: true, organization: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/reports', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { status = 'ALL' } = req.query;
    const result = await ReportQueries.list({ status });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/reports/:id/resolve', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { resolutionNote } = req.body;
    const resolved = await ReportQueries.resolve(req.params.id, resolutionNote);
    res.json({ success: true, report: resolved });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/audit-logs', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const logs = await AuditQueries.listRecent({ limit: 100 });
    res.json({ success: true, ...logs });
  } catch (err) {
    next(err);
  }
});

// ========================================================
// 6. CLOUDINARY UPLOAD ROUTES (Authenticated)
// ========================================================
router.post('/uploads/media', authenticate, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return apiError(res, 400, 'No file uploaded.', 'MISSING_UPLOAD');
    }

    const isVideo = req.file.mimetype.startsWith('video');
    const folder = isVideo ? 'Charity/Cases/Videos' : 'Charity/Cases/Images';
    const resourceType = isVideo ? 'video' : 'image';

    const uploaded = await uploadBufferToCloudinary(req.file.buffer, folder, resourceType);
    res.json({ success: true, media: uploaded });
  } catch (err) {
    next(err);
  }
});
