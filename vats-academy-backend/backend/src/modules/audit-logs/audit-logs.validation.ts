// src/modules/audit-logs/audit-logs.validation.ts
import { z } from 'zod';

export const createAuditLogsSchema = z.object({ /* TODO */ });
export const updateAuditLogsSchema = z.object({ /* TODO */ }).partial();
export const auditLogsIdSchema = z.object({ id: z.string().cuid() });
export const auditLogsFilterSchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().optional(),
  limit: z.coerce.number().optional(),
  branchId: z.string().optional(),
});

export type CreateAuditLogsInput = z.infer<typeof createAuditLogsSchema>;
export type UpdateAuditLogsInput = z.infer<typeof updateAuditLogsSchema>;
