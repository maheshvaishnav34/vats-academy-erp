// ============================================================
//  src/utils/audit.ts
//  Centralized helper for persisting audit logs to database.
// ============================================================

import { prisma } from '../config/database';
import { logger } from './logger';
import { Prisma } from '@prisma/client';

export interface AuditLogParams {
  userId?: string | null;
  action: string;
  module: string;
  targetId?: string | null;
  oldData?: Record<string, unknown> | null;
  newData?: Record<string, unknown> | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

const REDACTED_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'refreshToken',
  'tokenHash',
  'secret',
  'authorization',
]);

/**
 * Recursively sanitizes objects to redact sensitive auth credentials and PII.
 */
export function sanitizeAuditPayload(data: unknown): unknown {
  if (!data || typeof data !== 'object') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map(sanitizeAuditPayload);
  }

  const record = data as Record<string, unknown>;
  const sanitized: Record<string, unknown> = {};

  for (const [key, val] of Object.entries(record)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      sanitized[key] = '[REDACTED]';
    } else if (val && typeof val === 'object' && !(val instanceof Date)) {
      if ('toFixed' in val && typeof (val as any).toFixed === 'function') {
        sanitized[key] = Number(val.toString());
      } else {
        sanitized[key] = sanitizeAuditPayload(val);
      }
    } else {
      sanitized[key] = val;
    }
  }

  return sanitized;
}

/**
 * Persists an audit log record inside an ongoing Prisma database transaction.
 * Ensures the audit record is committed or rolled back with the mutation.
 */
export async function recordAuditLogInTx(
  tx: Prisma.TransactionClient,
  params: AuditLogParams,
): Promise<void> {
  const sanitizedOld = params.oldData ? (sanitizeAuditPayload(params.oldData) as Prisma.InputJsonValue) : undefined;
  const sanitizedNew = params.newData ? (sanitizeAuditPayload(params.newData) as Prisma.InputJsonValue) : undefined;

  await tx.auditLog.create({
    data: {
      userId: params.userId ?? null,
      action: params.action,
      module: params.module,
      targetId: params.targetId ?? null,
      oldData: sanitizedOld,
      newData: sanitizedNew,
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
    },
  });
}

/**
 * Persists an audit log record to MySQL asynchronously.
 * Catches errors internally so non-transactional audit failure never crashes the business request.
 */
export async function recordAuditLog(params: AuditLogParams): Promise<void> {
  try {
    const sanitizedOld = params.oldData ? (sanitizeAuditPayload(params.oldData) as Prisma.InputJsonValue) : undefined;
    const sanitizedNew = params.newData ? (sanitizeAuditPayload(params.newData) as Prisma.InputJsonValue) : undefined;

    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        module: params.module,
        targetId: params.targetId ?? null,
        oldData: sanitizedOld,
        newData: sanitizedNew,
        ipAddress: params.ipAddress ?? null,
        userAgent: params.userAgent ?? null,
      },
    });
  } catch (error) {
    logger.error('Failed to write audit log entry:', { error, params });
  }
}
