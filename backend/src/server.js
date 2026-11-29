import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { randomUUID } from 'node:crypto';
import { router as apiRouter } from './routes/api.routes.js';
import pool, { testConnection } from './config/db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security & Middlewares
app.use((req, res, next) => {
  req.requestId = randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  next();
});
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  })
);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health Check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    service: 'Sahara Humanitarian Platform API (MySQL2 + Express)',
  });
});

// Primary API Router
app.use('/api', apiRouter);

app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    message: `No API route matches ${req.method} ${req.path}.`,
    error: { code: 'API_ROUTE_NOT_FOUND', requestId: req.requestId },
  });
});

app.use((err, req, res, next) => {
  const isDuplicate = err.code === 'ER_DUP_ENTRY';
  const isDatabaseUnavailable = ['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'PROTOCOL_CONNECTION_LOST'].includes(err.code);
  const isMalformedJson = err.type === 'entity.parse.failed';
  const isUploadTooLarge = err.code === 'LIMIT_FILE_SIZE';
  const isInvalidUpload = typeof err.code === 'string' && err.code.startsWith('LIMIT_');
  const path = req.originalUrl.split('?')[0];
  let status = Number(err.status || err.statusCode) || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'Internal Server Error';

  if (isDuplicate) {
    status = 409;
    code = 'DUPLICATE_RECORD';
    message = path.endsWith('/auth/organization/register')
      ? 'An organization with this email already exists.'
      : path.endsWith('/auth/volunteer/register')
        ? 'An account with this email already exists.'
        : 'A record with the supplied unique value already exists.';
  } else if (isDatabaseUnavailable) {
    status = 503;
    code = 'DATABASE_UNAVAILABLE';
    message = 'The database is temporarily unavailable. Try again shortly.';
  } else if (isMalformedJson) {
    status = 400;
    code = 'INVALID_JSON';
    message = 'The request body contains invalid JSON.';
  } else if (isUploadTooLarge) {
    status = 413;
    code = 'UPLOAD_TOO_LARGE';
    message = 'The uploaded file exceeds the 100 MB size limit.';
  } else if (isInvalidUpload) {
    status = 400;
    code = 'INVALID_UPLOAD';
    message = 'The upload request contains an invalid file field or file limit.';
  } else if (status < 400 || status > 599) {
    status = 500;
  }

  const requestId = req.requestId || randomUUID();
  console.error(JSON.stringify({
    level: 'error',
    event: 'api_request_failed',
    requestId,
    method: req.method,
    path,
    status,
    code,
    message: err.message || 'Unknown error',
    stack: err.stack,
  }));

  const isDevelopment = process.env.NODE_ENV !== 'production';
  const publicCode = status >= 500 && !isDatabaseUnavailable && !isDevelopment
    ? 'INTERNAL_SERVER_ERROR'
    : code;
  res.status(status).json({
    success: false,
    message: status >= 500 && !isDatabaseUnavailable && !isDevelopment
      ? `The server could not complete the request. Reference: ${requestId}`
      : message,
    error: {
      code: publicCode,
      requestId,
      ...(isDevelopment && status >= 500 && { details: err.message || 'Unknown error' }),
    },
  });
});

// Start Server
async function start() {
  if (!(await testConnection())) {
    throw new Error('Backend startup aborted because the database connection check failed.');
  }

  await new Promise((resolve, reject) => {
    const server = app.listen(PORT);
    server.once('error', reject);
    server.once('listening', () => {
      console.log(`[Sahara Backend] Running on http://localhost:${PORT}`);
      resolve();
    });
  });
}

start().catch(async (error) => {
  console.error('[Sahara Backend] Startup failed:', error.stack || error.message);
  try {
    await pool.end();
  } catch (closeError) {
    console.error('[Sahara Backend] Failed to close the database pool after startup failure:', closeError.stack || closeError.message);
  }
  process.exitCode = 1;
});
