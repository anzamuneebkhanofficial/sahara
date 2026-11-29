import { v4 as uuidv4 } from 'uuid';
import { CaseQueries } from '../queries/cases.queries.js';
import { StatsQueries } from '../queries/stats.queries.js';
import { OrganizationQueries } from '../queries/organizations.queries.js';
import { UserQueries } from '../queries/users.queries.js';
import { ReportQueries } from '../queries/reports.queries.js';
import { deleteFromCloudinary } from '../services/cloudinary.service.js';
import { AuditQueries } from '../queries/audit.queries.js';
import { apiError } from '../utils/api-response.js';

export const CaseController = {
  // Public Feed of cases
  async listPublicCases(req, res, next) {
    try {
      const { category, city, search, page = 1, limit = 12 } = req.query;
      const offset = (Number(page) - 1) * Number(limit);

      const result = await CaseQueries.listPublic({
        category,
        city,
        search,
        limit,
        offset,
      });

      res.json({
        success: true,
        cases: result.data,
        pagination: {
          total: result.total,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(result.total / Number(limit)),
        },
      });
    } catch (err) {
      next(err);
    }
  },

  // Public Case Details
  async getCaseById(req, res, next) {
    try {
      const caseItem = await CaseQueries.findById(req.params.id, { publicOnly: true });
      if (!caseItem || !['VERIFIED', 'PUBLISHED'].includes(caseItem.status)) {
        return apiError(res, 404, 'Case not found', 'CASE_NOT_FOUND');
      }
      res.json({ success: true, case: caseItem });
    } catch (err) {
      next(err);
    }
  },

  // Volunteer: Create a new case
  async createCase(req, res, next) {
    try {
      const volunteerId = req.user.id;
      const {
        title,
        publicName,
        category,
        city,
        area,
        address,
        fullAddress,
        story,
        targetAmount,
        sourceVideoUrl,
        videoPlatform,
        beneficiaryName,
        beneficiaryCNIC,
        beneficiaryPhone,
        representativeName,
        representativePhone,
        internalNotes,
        media = [],
        needs = [],
      } = req.body;

      if (!title || !publicName || !category || !city || !story) {
        return apiError(res, 400, 'Title, person name, category, city, and story details are mandatory.', 'INVALID_CASE');
      }

      const caseId = uuidv4();
      const privateId = uuidv4();

      const newCase = await CaseQueries.create(
        {
          id: caseId,
          title,
          publicName,
          category,
          city,
          area,
          fullAddress: fullAddress || address || null,
          story,
          status: 'PENDING_REVIEW',
          targetAmount: targetAmount ? Number(targetAmount) : null,
          sourceVideoUrl: sourceVideoUrl || null,
          videoPlatform: videoPlatform || null,
          volunteerId,
        },
        {
          id: privateId,
          beneficiaryName,
          beneficiaryCNIC,
          beneficiaryPhone,
          representativeName,
          representativePhone,
          internalNotes,
        },
        media.map((m) => ({
          id: uuidv4(),
          url: m.url || m.secure_url || null,
          publicId: m.publicId || m.public_id || null,
          resourceType: m.resourceType || m.resource_type || 'image',
          format: m.format || null,
          displayOrder: m.displayOrder ?? 0,
        })),
        needs.map((n) => ({
          id: uuidv4(),
          item: n.item || '',
          cost: n.cost || 0,
          displayOrder: n.displayOrder ?? 0,
        }))
      );

      await AuditQueries.log({
        id: uuidv4(),
        action: 'CASE_SUBMITTED',
        performedBy: req.user.email,
        performedByRole: req.user.role,
        targetType: 'case',
        targetId: caseId,
        details: `New case submitted: "${title}"`,
        ipAddress: req.ip,
      });

      res.status(201).json({
        success: true,
        message: 'Case submitted successfully and entered verification queue.',
        case: newCase,
      });
    } catch (err) {
      next(err);
    }
  },

  // Volunteer: Get My Cases
  async getMyCases(req, res, next) {
    try {
      const cases = await CaseQueries.listByVolunteer(req.user.id);
      res.json({ success: true, cases });
    } catch (err) {
      next(err);
    }
  },

  // Volunteer: Get one of their own cases, including cases still under review
  async getMyCase(req, res, next) {
    try {
      const caseItem = await CaseQueries.findById(req.params.id);
      if (!caseItem || caseItem.volunteer_id !== req.user.id) {
        return apiError(res, 404, 'Case not found.', 'CASE_NOT_FOUND');
      }
      res.json({ success: true, case: caseItem });
    } catch (err) {
      next(err);
    }
  },

  // Volunteer: Update Own Case
  async updateCase(req, res, next) {
    try {
      const { id } = req.params;
      const updated = await CaseQueries.update(id, req.user.id, req.body);
      if (!updated) {
        return apiError(res, 404, 'Case not found or unauthorized to update.', 'CASE_NOT_FOUND');
      }

      res.json({ success: true, message: 'Case updated successfully', case: updated });
    } catch (err) {
      next(err);
    }
  },

  // Volunteer: Delete Own Case
  async deleteCase(req, res, next) {
    try {
      const { id } = req.params;
      const result = await CaseQueries.delete(id, req.user.id);

      if (!result.success) {
        return apiError(res, 404, 'Case not found or unauthorized to delete.', 'CASE_NOT_FOUND');
      }

      // Cleanup Cloudinary media
      if (result.mediaToDelete && result.mediaToDelete.length > 0) {
        for (const item of result.mediaToDelete) {
          try {
            await deleteFromCloudinary(item.public_id, item.resource_type);
          } catch (delErr) {
            console.error(`[Cloudinary Cleanup] Failed to delete ${item.public_id}:`, delErr.message);
          }
        }
      }

      await AuditQueries.log({
        id: uuidv4(),
        action: 'CASE_DELETED',
        performedBy: req.user.email,
        performedByRole: req.user.role,
        targetType: 'case',
        targetId: id,
        details: `Volunteer deleted case ${id}`,
        ipAddress: req.ip,
      });

      res.json({ success: true, message: 'Case and associated media deleted successfully' });
    } catch (err) {
      next(err);
    }
  },

  // File Abuse / Fraud Report
  async reportCase(req, res, next) {
    try {
      const { caseId, reporterName, reporterEmail, category, description } = req.body;
      if (!caseId || !category || !description) {
        return apiError(res, 400, 'Case, category, and report description are required.', 'INVALID_REPORT');
      }

      const report = await ReportQueries.create({
        id: uuidv4(),
        caseId,
        reporterName,
        reporterEmail,
        category,
        description,
      });

      res.status(201).json({ success: true, message: 'Report submitted for administrative review', report });
    } catch (err) {
      next(err);
    }
  }
};
