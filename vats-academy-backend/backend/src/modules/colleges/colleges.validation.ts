// ============================================================
//  src/modules/colleges/colleges.validation.ts
//  Zod validation schemas for the College module.
// ============================================================

import { z } from 'zod';
import { COLLEGE_TYPES } from './colleges.types';

export const collegeIdParamSchema = z.object({
  id: z.string({ required_error: 'College ID is required' }).min(1),
});

export const createCollegeSchema = z.object({
  name: z.string({ required_error: 'College name is required' }).min(2).max(255),
  code: z
    .string({ required_error: 'College code is required' })
    .min(2)
    .max(50)
    .regex(/^[A-Z0-9_-]+$/i, 'Code must contain only alphanumeric characters, dashes, or underscores'),
  universityId: z.string({ required_error: 'University ID is required' }).min(1),
  collegeType: z.enum(COLLEGE_TYPES as [string, ...string[]]).optional().default('affiliated'),
  email: z.string().email('Invalid email address').max(150).nullable().optional(),
  phone: z.string().max(20).nullable().optional(),
  website: z.string().url('Invalid website URL').max(255).nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  state: z.string().max(100).nullable().optional(),
  country: z.string().max(100).optional().default('India'),
  pincode: z.string().max(20).nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateCollegeSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  code: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[A-Z0-9_-]+$/i, 'Code must contain only alphanumeric characters, dashes, or underscores')
    .optional(),
  universityId: z.string().min(1).optional(),
  collegeType: z.enum(COLLEGE_TYPES as [string, ...string[]]).optional(),
  email: z.string().email('Invalid email address').max(150).nullable().optional(),
  phone: z.string().max(20).nullable().optional(),
  website: z.string().url('Invalid website URL').max(255).nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  state: z.string().max(100).nullable().optional(),
  country: z.string().max(100).optional(),
  pincode: z.string().max(20).nullable().optional(),
  isActive: z.boolean().optional(),
});

export const collegeFilterSchema = z.object({
  search: z.string().optional(),
  universityId: z.string().optional(),
  collegeType: z.enum(COLLEGE_TYPES as [string, ...string[]]).optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  includeDeleted: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});
