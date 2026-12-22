// ============================================================
//  src/modules/branches/branches.validation.ts
//  Zod validation schemas for the Branches module endpoints.
// ============================================================

import { z } from 'zod';

export const createBranchSchema = z.object({
  name: z
    .string({ required_error: 'Branch name is required' })
    .trim()
    .min(2, 'Branch name must be at least 2 characters')
    .max(200, 'Branch name cannot exceed 200 characters'),
  code: z
    .string({ required_error: 'Branch code is required' })
    .trim()
    .min(2, 'Branch code must be at least 2 characters')
    .max(20, 'Branch code cannot exceed 20 characters')
    .regex(
      /^[A-Za-z0-9_-]+$/,
      'Branch code can only contain letters, numbers, hyphens and underscores',
    )
    .transform((val) => val.toUpperCase()),
  address: z.string().trim().max(1000).nullable().optional(),
  city: z.string().trim().max(100).nullable().optional(),
  state: z.string().trim().max(100).nullable().optional(),
  country: z.string().trim().max(100).default('India').nullable().optional(),
  pincode: z.string().trim().max(20).nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  email: z
    .string()
    .trim()
    .email('Invalid branch email address')
    .max(150)
    .nullable()
    .optional(),
  managerId: z.string().trim().nullable().optional(),
  isActive: z.boolean().default(true).optional(),
  whatsappNumber: z.string().trim().max(20).nullable().optional(),
  adminWhatsappNumber: z.string().trim().max(20).nullable().optional(),
  receiptPrefix: z.string().trim().max(30).nullable().optional(),
  gstEnabled: z.boolean().optional(),
  fallbackMobile: z.string().trim().max(20).nullable().optional(),
  defaultIntakeName: z.string().trim().max(100).nullable().optional(),
  timezone: z.string().trim().max(100).nullable().optional(),
  currency: z.string().trim().max(10).nullable().optional(),
  latitude: z.union([z.number(), z.string()]).nullable().optional(),
  longitude: z.union([z.number(), z.string()]).nullable().optional(),
});

export const updateBranchSchema = z
  .object({
    name: z.string().trim().min(2).max(200).optional(),
    code: z
      .string()
      .trim()
      .min(2)
      .max(20)
      .regex(
        /^[A-Za-z0-9_-]+$/,
        'Branch code can only contain letters, numbers, hyphens and underscores',
      )
      .transform((val) => val.toUpperCase())
      .optional(),
    address: z.string().trim().max(1000).nullable().optional(),
    city: z.string().trim().max(100).nullable().optional(),
    state: z.string().trim().max(100).nullable().optional(),
    country: z.string().trim().max(100).nullable().optional(),
    pincode: z.string().trim().max(20).nullable().optional(),
    phone: z.string().trim().max(20).nullable().optional(),
    email: z
      .string()
      .trim()
      .email('Invalid branch email address')
      .max(150)
      .nullable()
      .optional(),
    managerId: z.string().trim().nullable().optional(),
    isActive: z.boolean().optional(),
    whatsappNumber: z.string().trim().max(20).nullable().optional(),
    adminWhatsappNumber: z.string().trim().max(20).nullable().optional(),
    receiptPrefix: z.string().trim().max(30).nullable().optional(),
    gstEnabled: z.boolean().optional(),
    fallbackMobile: z.string().trim().max(20).nullable().optional(),
    defaultIntakeName: z.string().trim().max(100).nullable().optional(),
    timezone: z.string().trim().max(100).nullable().optional(),
    currency: z.string().trim().max(10).nullable().optional(),
    latitude: z.union([z.number(), z.string()]).nullable().optional(),
    longitude: z.union([z.number(), z.string()]).nullable().optional(),
  })
  .strict();

export const branchStatusSchema = z
  .object({
    isActive: z.boolean({ required_error: 'isActive status boolean is required' }),
  })
  .strict();

export const branchIdSchema = z.object({
  id: z.string({ required_error: 'Branch ID is required' }).trim(),
});

export const branchUserParamSchema = z.object({
  id: z.string({ required_error: 'Branch ID is required' }).trim(),
  userId: z.string({ required_error: 'User ID is required' }).trim(),
});

export const userIdParamSchema = z.object({
  userId: z.string({ required_error: 'User ID is required' }).trim(),
});

export const assignBranchUserSchema = z
  .object({
    userId: z.string({ required_error: 'User ID is required' }).trim(),
    isPrimary: z.boolean().default(false).optional(),
  })
  .strict();

export const branchFilterSchema = z.object({
  search: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  isActive: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .transform((val) => (typeof val === 'boolean' ? val : val === 'true'))
    .optional(),
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(10).optional(),
});

export const branchUserFilterSchema = z.object({
  search: z.string().trim().optional(),
  page: z.coerce.number().min(1).default(1).optional(),
  limit: z.coerce.number().min(1).max(100).default(10).optional(),
});

export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type UpdateBranchInput = z.infer<typeof updateBranchSchema>;
export type BranchStatusInput = z.infer<typeof branchStatusSchema>;
export type AssignBranchUserInput = z.infer<typeof assignBranchUserSchema>;
export type BranchFilterInput = z.infer<typeof branchFilterSchema>;
