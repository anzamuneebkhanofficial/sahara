import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { UserQueries } from '../queries/users.queries.js';
import { OrganizationQueries } from '../queries/organizations.queries.js';
import { AuditQueries } from '../queries/audit.queries.js';
import { signAccessToken, signRefreshToken } from '../utils/token.js';
import { apiError } from '../utils/api-response.js';

export const AuthController = {
  // Volunteer / Donor Registration
  async registerVolunteer(req, res, next) {
    try {
      const { name, email, password, phone, city } = req.body;
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const trimmedName = typeof name === 'string' ? name.trim() : '';

      if (!trimmedName || !normalizedEmail || typeof password !== 'string' || password.length < 6) {
        return apiError(res, 400, 'Name, a valid email, and a password of at least 6 characters are required.', 'INVALID_REGISTRATION');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return apiError(res, 400, 'Enter a valid email address.', 'INVALID_EMAIL');
      }

      const existingUser = await UserQueries.findByEmail(normalizedEmail);
      if (existingUser) {
        return apiError(res, 409, 'An account with this email already exists.', 'DUPLICATE_ACCOUNT');
      }

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      const userId = uuidv4();
      const tokenPayload = { id: userId, name: trimmedName, email: normalizedEmail, role: 'VOLUNTEER' };

      await UserQueries.create({
        id: userId,
        name: trimmedName,
        email: normalizedEmail,
        passwordHash,
        phone,
        city,
      }, {
        id: uuidv4(),
        action: 'VOLUNTEER_REGISTERED',
        performedBy: normalizedEmail,
        performedByRole: 'VOLUNTEER',
        targetType: 'user',
        targetId: userId,
        details: `Volunteer registered: ${trimmedName} (${normalizedEmail})`,
        ipAddress: req.ip,
      });

      const accessToken = signAccessToken(tokenPayload);
      const refreshToken = signRefreshToken(tokenPayload);

      res.status(201).json({
        success: true,
        message: 'Volunteer account created successfully.',
        user: tokenPayload,
        accessToken,
        refreshToken,
      });
    } catch (err) {
      next(err);
    }
  },

  // Volunteer Login
  async loginVolunteer(req, res, next) {
    try {
      const { email, password } = req.body;
      if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
        return apiError(res, 400, 'Email and password are required.', 'MISSING_CREDENTIALS');
      }

      const user = await UserQueries.findByEmail(email);
      if (!user) {
        return apiError(res, 401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
      }

      if (user.account_status === 'SUSPENDED') {
        return apiError(res, 403, 'Account has been suspended. Please contact support.', 'ACCOUNT_SUSPENDED');
      }

      const isMatch = await bcrypt.compare(password, user.password_hash);
      if (!isMatch) {
        return apiError(res, 401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
      }

      const tokenPayload = { id: user.id, name: user.name, email: user.email, role: 'VOLUNTEER' };
      const accessToken = signAccessToken(tokenPayload);
      const refreshToken = signRefreshToken(tokenPayload);

      res.json({
        success: true,
        message: 'Logged in successfully.',
        user: tokenPayload,
        accessToken,
        refreshToken,
      });
    } catch (err) {
      next(err);
    }
  },

  // Organization Registration
  async registerOrganization(req, res, next) {
    try {
      const { name, email, password, phone, description, website, city, address, registrationNumber, category } = req.body;
      const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
      const trimmedName = typeof name === 'string' ? name.trim() : '';
      const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';
      const trimmedCity = typeof city === 'string' ? city.trim() : '';
      const trimmedDescription = typeof description === 'string' ? description.trim() : '';

      if (!trimmedName || !normalizedEmail || typeof password !== 'string' || !trimmedPhone || !trimmedCity || typeof category !== 'string' || !category.trim() || !trimmedDescription) {
        return apiError(res, 400, 'Organization name, email, password, phone, city, category, and mission are required.', 'INVALID_REGISTRATION');
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return apiError(res, 400, 'Enter a valid organization email address.', 'INVALID_EMAIL');
      }

      if (password.length < 6) {
        return apiError(res, 400, 'Password must be at least 6 characters.', 'INVALID_PASSWORD');
      }

      const existingOrg = await OrganizationQueries.findByEmail(normalizedEmail);
      if (existingOrg) {
        return apiError(res, 409, 'An organization with this email already exists.', 'DUPLICATE_ORGANIZATION');
      }

      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);
      const orgId = uuidv4();

      const org = await OrganizationQueries.create({
        id: orgId,
        name: trimmedName,
        email: normalizedEmail,
        passwordHash,
        phone: trimmedPhone,
        description: trimmedDescription,
        website,
        city: trimmedCity,
        address,
        registrationNumber,
        category,
      }, {
        id: uuidv4(),
        action: 'ORGANIZATION_REGISTERED',
        performedBy: normalizedEmail,
        performedByRole: 'ORGANIZATION',
        targetType: 'organization',
        targetId: orgId,
        details: `Organization registered: ${trimmedName} (Status: PENDING approval)`,
        ipAddress: req.ip,
      });

      res.status(201).json({
        success: true,
        message: 'Organization registered successfully and is pending administrator verification.',
        organization: {
          id: org.id,
          name: org.name,
          email: org.email,
          account_status: org.account_status,
          is_verified: org.is_verified,
        },
      });
    } catch (err) {
      next(err);
    }
  },

  // Organization Login
  async loginOrganization(req, res, next) {
    try {
      const { email, password } = req.body;
      if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
        return apiError(res, 400, 'Email and password are required.', 'MISSING_CREDENTIALS');
      }

      const org = await OrganizationQueries.findByEmail(email);
      if (!org) {
        return apiError(res, 401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
      }

      if (org.account_status === 'SUSPENDED') {
        return apiError(res, 403, 'Organization account has been suspended.', 'ACCOUNT_SUSPENDED');
      }

      if (org.account_status === 'PENDING') {
        return apiError(res, 403, 'Your organization account is currently under administrative review.', 'ORGANIZATION_PENDING');
      }

      const isMatch = await bcrypt.compare(password, org.password_hash);
      if (!isMatch) {
        return apiError(res, 401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
      }

      const tokenPayload = { id: org.id, name: org.name, email: org.email, role: 'ORGANIZATION' };
      const accessToken = signAccessToken(tokenPayload);
      const refreshToken = signRefreshToken(tokenPayload);

      res.json({
        success: true,
        message: 'Organization logged in successfully.',
        organization: tokenPayload,
        accessToken,
        refreshToken,
      });
    } catch (err) {
      next(err);
    }
  },

  // Admin Login via securely hashed environment credentials
  async loginAdmin(req, res, next) {
    try {
      const { email, password } = req.body;
      const envAdminEmail = (process.env.ADMIN_EMAIL || 'admin@sahara.org').trim().toLowerCase();
      const envAdminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

      if ((typeof email !== 'string' && typeof email !== 'number') || !String(email).trim() || typeof password !== 'string' || !password) {
        return apiError(res, 400, 'Admin email and password are required.', 'MISSING_CREDENTIALS');
      }

      const inputEmail = String(email).trim().toLowerCase();

      // Check email match
      if (inputEmail !== envAdminEmail) {
        return apiError(res, 401, 'Access denied: invalid admin credentials.', 'INVALID_ADMIN_CREDENTIALS');
      }

      // Verify bcrypt hash OR direct fallback if configured
      let isMatch = false;
      if (envAdminPasswordHash && envAdminPasswordHash.startsWith('$2')) {
        isMatch = await bcrypt.compare(password, envAdminPasswordHash);
      } else {
        isMatch = Boolean(process.env.ADMIN_PASSWORD) && password === process.env.ADMIN_PASSWORD;
      }

      if (!isMatch) {
        await AuditQueries.log({
          id: uuidv4(),
          action: 'ADMIN_LOGIN_FAILED',
          performedBy: inputEmail,
          performedByRole: 'ADMIN',
          targetType: 'auth',
          targetId: 'none',
          details: 'Failed admin login attempt',
          ipAddress: req.ip,
        });
        return apiError(res, 401, 'Access denied: invalid admin credentials.', 'INVALID_ADMIN_CREDENTIALS');
      }

      const tokenPayload = { id: 'admin_sys', name: 'System Administrator', email: envAdminEmail, role: 'ADMIN' };
      const accessToken = signAccessToken(tokenPayload);
      const refreshToken = signRefreshToken(tokenPayload);

      await AuditQueries.log({
        id: uuidv4(),
        action: 'ADMIN_LOGIN_SUCCESS',
        performedBy: envAdminEmail,
        performedByRole: 'ADMIN',
        targetType: 'auth',
        targetId: 'admin_sys',
        details: 'Admin authenticated successfully',
        ipAddress: req.ip,
      });

      res.json({
        success: true,
        message: 'Admin access granted.',
        admin: tokenPayload,
        accessToken,
        refreshToken,
      });
    } catch (err) {
      next(err);
    }
  },

  // Check Current Session (`/api/auth/me`)
  async getMe(req, res) {
    res.json({
      success: true,
      user: req.user,
    });
  }
};
