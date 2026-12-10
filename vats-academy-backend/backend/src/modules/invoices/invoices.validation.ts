// ============================================================
//  src/modules/invoices/invoices.validation.ts
//  Validation schemas for the Invoices module.
// ============================================================

import { z } from 'zod';

export const createInvoiceSchema = z.object({
  studentId: z.string().min(1, 'Student ID is required'),
  allocationId: z.string().min(1, 'Allocation ID is required'),
  installmentIds: z.array(z.string()).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be in YYYY-MM-DD format').optional(),
  notes: z.string().optional(),
});

export const cancelInvoiceSchema = z.object({
  reason: z.string().min(3, 'Cancellation reason must be at least 3 characters'),
});

export const invoiceFilterSchema = z.object({
  studentId: z.string().optional(),
  allocationId: z.string().optional(),
  branchId: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const invoiceIdParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});
