// ============================================================
//  src/modules/receipts/receipts.validation.ts
//  Validation schemas for the Receipts module.
// ============================================================

import { z } from 'zod';

export const cancelReceiptSchema = z.object({
  reason: z.string().min(3, 'Cancellation reason must be at least 3 characters'),
});

export const receiptFilterSchema = z.object({
  studentId: z.string().optional(),
  paymentId: z.string().optional(),
  branchId: z.string().optional(),
  search: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const receiptIdParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});
