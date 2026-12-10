// ============================================================
//  src/modules/fee-structures/fee-structures.validation.ts
//  Zod validation schemas for Fee Categories and Fee Structures.
// ============================================================

import { z } from 'zod';

export const createFeeCategorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(150),
  code: z.string().min(2, 'Code must be at least 2 characters').max(50),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const updateFeeCategorySchema = z.object({
  name: z.string().min(2).max(150).optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const feeCategoryFilterSchema = z.object({
  search: z.string().optional(),
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const feeStructureItemSchema = z.object({
  feeCategoryId: z.string().min(1, 'Fee category is required'),
  label: z.string().min(1, 'Item label is required').max(200),
  amount: z.coerce.number().positive('Item amount must be positive'),
  isMandatory: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().nonnegative().optional().default(0),
});

export const createFeeStructureSchema = z.object({
  code: z.string().min(2, 'Code must be at least 2 characters').max(50),
  name: z.string().min(2, 'Name must be at least 2 characters').max(200),
  description: z.string().optional(),
  courseId: z.string().optional(),
  academicSessionId: z.string().optional(),
  branchId: z.string().optional(),
  currency: z.string().max(10).optional().default('INR'),
  items: z.array(feeStructureItemSchema).min(1, 'At least one fee structure item is required'),
});

export const updateFeeStructureSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  description: z.string().optional(),
  courseId: z.string().optional().nullable(),
  academicSessionId: z.string().optional().nullable(),
  branchId: z.string().optional().nullable(),
  currency: z.string().max(10).optional(),
  isActive: z.boolean().optional(),
  items: z.array(feeStructureItemSchema).min(1).optional(),
});

export const feeStructureFilterSchema = z.object({
  search: z.string().optional(),
  courseId: z.string().optional(),
  academicSessionId: z.string().optional(),
  branchId: z.string().optional(),
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const idParamSchema = z.object({
  id: z.string().min(1, 'ID is required'),
});
