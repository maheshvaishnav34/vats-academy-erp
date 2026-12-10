// ============================================================
//  src/modules/refunds/refunds.validation.ts
//  Validation schemas for the Refunds module.
// ============================================================

import { z } from 'zod';

export const createRefundSchema = z.object({
  paymentId: z.string().min(1, 'Payment ID is required'),
  amount: z.coerce.number().positive('Refund amount must be positive'),
  reason: z.string().min(3, 'Reason must be at least 3 characters'),
  notes: z.string().optional(),
});

export const reviewRefundSchema = z
  .object({
    action: z.enum(['approve', 'reject']),
    rejectionReason: z.string().optional(),
    notes: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.action === 'reject') {
        return !!data.rejectionReason && data.rejectionReason.length >= 3;
      }
      return true;
    },
    {
      message: 'rejectionReason is required when action is reject',
      path: ['rejectionReason'],
    },
  );

export const processRefundSchema = z.object({
  refundMethod: z.string().min(2, 'Refund method is required'),
  transactionRef: z.string().optional(),
  notes: z.string().optional(),
});

export const refundFilterSchema = z.object({
  paymentId: z.string().optional(),
  studentId: z.string().optional(),
  branchId: z.string().optional(),
  status: z.string().optional(),
  search: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const refundIdParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});
