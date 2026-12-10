// src/modules/audit-logs/audit-logs.types.ts
export interface AuditLogsBaseDto { /* TODO: define fields */ }
export interface CreateAuditLogsDto extends AuditLogsBaseDto { /* TODO */ }
export interface UpdateAuditLogsDto extends Partial<AuditLogsBaseDto> { /* TODO */ }
export interface AuditLogsFilter {
  search?: string;
  page?: number;
  limit?: number;
  branchId?: string;
}
export interface AuditLogsEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  /* TODO: add entity fields */
}
