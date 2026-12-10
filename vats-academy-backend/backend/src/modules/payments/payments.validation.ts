// ============================================================
//  src/modules/payments/payments.validation.ts
//  Validation schemas for the Payments module.
// ============================================================

import { z } from 'zod';

export const createPaymentSchema = z.object({
  studentId: z.string().min(1, 'Student ID is required'),
  admissionId: z.string().optional(),
  branchId: z.string().min(1, 'Branch ID is required'),
  amount: z.coerce.number().positive('Payment amount must be positive'),
  method: z.enum(['cash', 'bank_transfer', 'upi', 'card', 'cheque', 'online_gateway']).optional().default('cash'),
  currency: z.string().max(10).optional().default('INR'),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').optional(),
  transactionRef: z.string().optional(),
  bankName: z.string().optional(),
  chequeDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date format must be YYYY-MM-DD').optional(),
  idempotencyKey: z.string().max(255).optional(),
  invoiceId: z.string().optional(),
  installmentIds: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

export const verifyPaymentSchema = z.object({
  status: z.enum(['successful', 'failed']),
  notes: z.string().optional(),
});

export const paymentFilterSchema = z.object({
  studentId: z.string().optional(),
  branchId: z.string().optional(),
  status: z.string().optional(),
  method: z.string().optional(),
  search: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const paymentIdParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});
