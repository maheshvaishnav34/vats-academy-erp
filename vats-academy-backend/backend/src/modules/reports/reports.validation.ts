// ============================================================
//  src/modules/reports/reports.validation.ts
//  Validation schemas for the Reports module.
// ============================================================

import { z } from 'zod';

export const studentReportFilterSchema = z.object({
  branchId: z.string().optional(),
  courseId: z.string().optional(),
  academicSessionId: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const admissionReportFilterSchema = z.object({
  branchId: z.string().optional(),
  source: z.string().optional(),
  status: z.string().optional(),
  assignedToId: z.string().optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const financeReportFilterSchema = z.object({
  branchId: z.string().optional(),
  method: z.string().optional(),
  status: z.string().optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const operationsReportFilterSchema = z.object({
  branchId: z.string().optional(),
  module: z.string().optional(),
  action: z.string().optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const createExportJobSchema = z.object({
  reportType: z.enum(['students', 'admissions', 'finances', 'operations']),
  format: z.enum(['csv', 'xlsx', 'pdf']).optional().default('csv'),
  branchId: z.string().optional(),
  filters: z.record(z.unknown()).optional(),
});

export const reportJobIdParamSchema = z.object({
  id: z.string().min(1, 'Job ID is required'),
});
