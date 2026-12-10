// ============================================================
//  src/middlewares/audit.middleware.ts
//  Writes an audit log entry after each mutating request.
//  Only logs POST, PUT, PATCH, DELETE methods.
//  TODO: Implement full DB write in the audit-logs module.
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

export const auditLogger = (req: Request, res: Response, next: NextFunction): void => {
  const MUTATING_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];

  if (!MUTATING_METHODS.includes(req.method)) {
    return next();
  }

  res.on('finish', () => {
    const entry = {
      userId: req.user?.sub ?? 'anonymous',
      branchId: req.branchId ?? 'N/A',
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      timestamp: new Date().toISOString(),
    };

    logger.info('AUDIT', entry);

    // TODO: Persist to audit_logs table via audit-logs module
    // auditLogRepository.create(entry).catch(logger.error);
  });

  next();
};
