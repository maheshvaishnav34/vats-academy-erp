// ============================================================
//  src/modules/fees/fees.validation.ts
//  Zod validation schemas for Student Fee Allocations.
// ============================================================

import { z } from 'zod';

export const customInstallmentSchema = z.object({
  installmentNo: z.coerce.number().int().positive(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be in YYYY-MM-DD format'),
  amount: z.coerce.number().positive('Amount must be positive'),
});

export const createAllocationSchema = z
  .object({
    studentId: z.string().min(1, 'Student ID is required'),
    admissionId: z.string().optional(),
    feeStructureId: z.string().min(1, 'Fee Structure ID is required'),
    scholarshipId: z.string().optional(),
    branchId: z.string().min(1, 'Branch ID is required'),
    academicSessionId: z.string().optional(),
    planType: z.enum(['single', 'semester', 'quarterly', 'monthly', 'custom']).optional().default('single'),
    customInstallments: z.array(customInstallmentSchema).optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    notes: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.planType === 'custom') {
        return Array.isArray(data.customInstallments) && data.customInstallments.length > 0;
      }
      return true;
    },
    {
      message: 'customInstallments array is required when planType is custom',
      path: ['customInstallments'],
    },
  );

export const applyWaiverSchema = z.object({
  waiverAmount: z.coerce.number().positive('Waiver amount must be positive'),
  waiverReason: z.string().min(3, 'Waiver reason must be at least 3 characters'),
});

export const feeAllocationFilterSchema = z.object({
  studentId: z.string().optional(),
  branchId: z.string().optional(),
  status: z.string().optional(),
  feeStructureId: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const allocationIdParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});
