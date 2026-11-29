import { verifyAccessToken } from '../utils/token.js';
import { apiError } from '../utils/api-response.js';

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return apiError(res, 401, 'Authentication required. No bearer token provided.', 'MISSING_AUTHENTICATION');
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyAccessToken(token);

  if (!decoded) {
    return apiError(res, 401, 'Invalid or expired token. Please log in again.', 'INVALID_OR_EXPIRED_TOKEN');
  }

  req.user = decoded; // { id, email, role, name }
  next();
}

/**
 * Role-Based Access Control (RBAC) middleware
 * @param  {...string} roles Allowed roles ('ADMIN', 'VOLUNTEER', 'ORGANIZATION')
 */
export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return apiError(res, 403, 'Access forbidden: insufficient permissions for this resource.', 'INSUFFICIENT_PERMISSIONS');
    }
    next();
  };
}
