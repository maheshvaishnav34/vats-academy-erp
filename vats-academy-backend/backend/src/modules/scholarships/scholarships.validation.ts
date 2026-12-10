// ============================================================
//  src/modules/scholarships/scholarships.validation.ts
//  Validation schemas for the Scholarships module.
// ============================================================

import { z } from 'zod';

export const createScholarshipSchema = z
  .object({
    code: z.string().min(2, 'Code must be at least 2 characters').max(50),
    name: z.string().min(2, 'Name must be at least 2 characters').max(200),
    type: z.enum(['percentage', 'fixed_amount']).default('percentage'),
    discountPct: z.coerce.number().min(0).max(100).optional(),
    discountAmt: z.coerce.number().positive().optional(),
    maxDiscount: z.coerce.number().positive().optional(),
    criteria: z.string().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.type === 'percentage') {
        return data.discountPct !== undefined && data.discountPct > 0;
      }
      return data.discountAmt !== undefined && data.discountAmt > 0;
    },
    {
      message: 'Percentage discount requires positive discountPct, and fixed_amount requires positive discountAmt',
    },
  );

export const updateScholarshipSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  type: z.enum(['percentage', 'fixed_amount']).optional(),
  discountPct: z.coerce.number().min(0).max(100).optional(),
  discountAmt: z.coerce.number().positive().optional(),
  maxDiscount: z.coerce.number().positive().optional().nullable(),
  criteria: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const scholarshipFilterSchema = z.object({
  search: z.string().optional(),
  type: z.string().optional(),
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const scholarshipIdParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});
