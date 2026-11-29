import { randomUUID } from 'node:crypto';

const errorCodes = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  429: 'RATE_LIMITED',
};

export function apiError(res, status, message, code = errorCodes[status] || 'REQUEST_FAILED') {
  const requestId = res.getHeader('X-Request-Id') || randomUUID();
  res.setHeader('X-Request-Id', requestId);
  return res.status(status).json({
    success: false,
    message,
    error: { code, requestId },
  });
}
