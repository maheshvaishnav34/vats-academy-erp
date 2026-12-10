// ============================================================
//  src/modules/universities/universities.validation.ts
//  Zod validation schemas for the University module.
// ============================================================

import { z } from 'zod';
import { UNIVERSITY_TYPES } from './universities.types';

export const universityIdParamSchema = z.object({
  id: z.string({ required_error: 'University ID is required' }).min(1),
});

export const createUniversitySchema = z.object({
  name: z.string({ required_error: 'University name is required' }).min(2).max(255),
  code: z
    .string({ required_error: 'University code is required' })
    .min(2)
    .max(50)
    .regex(/^[A-Z0-9_-]+$/i, 'Code must contain only alphanumeric characters, dashes, or underscores'),
  type: z.enum(UNIVERSITY_TYPES as [string, ...string[]]).optional().default('private'),
  email: z.string().email('Invalid email address').max(150).nullable().optional(),
  phone: z.string().max(50).nullable().optional(),
  website: z.string().url('Invalid website URL').max(255).nullable().optional().or(z.literal('')),
  logo: z.string().nullable().optional(),
  image: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  state: z.string().max(100).nullable().optional(),
  country: z.string().max(100).optional().default('India'),
  pincode: z.string().max(20).nullable().optional(),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  accreditation: z.record(z.unknown()).nullable().optional(),
  affiliationDetails: z.string().nullable().optional(),
  about: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateUniversitySchema = z.object({
  name: z.string().min(2).max(255).optional(),
  code: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[A-Z0-9_-]+$/i, 'Code must contain only alphanumeric characters, dashes, or underscores')
    .optional(),
  type: z.enum(UNIVERSITY_TYPES as [string, ...string[]]).optional(),
  email: z.string().email('Invalid email address').max(150).nullable().optional(),
  phone: z.string().max(50).nullable().optional(),
  website: z.string().url('Invalid website URL').max(255).nullable().optional().or(z.literal('')),
  logo: z.string().nullable().optional(),
  image: z.string().nullable().optional(),
  address: z.string().nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  state: z.string().max(100).nullable().optional(),
  country: z.string().max(100).optional(),
  pincode: z.string().max(20).nullable().optional(),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  accreditation: z.record(z.unknown()).nullable().optional(),
  affiliationDetails: z.string().nullable().optional(),
  about: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const universityFilterSchema = z.object({
  search: z.string().optional(),
  type: z.enum(UNIVERSITY_TYPES as [string, ...string[]]).optional(),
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
