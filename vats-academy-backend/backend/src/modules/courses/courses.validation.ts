// ============================================================
//  src/modules/courses/courses.validation.ts
//  Zod validation schemas for the Course module.
// ============================================================

import { z } from 'zod';
import { COURSE_LEVELS } from './courses.types';

export const courseIdParamSchema = z.object({
  id: z.string({ required_error: 'Course ID is required' }).min(1),
});

export const offeringIdParamSchema = z.object({
  offeringId: z.string({ required_error: 'Offering ID is required' }).min(1),
});

export const createCourseSchema = z.object({
  name: z.string({ required_error: 'Course name is required' }).min(2).max(255),
  code: z
    .string({ required_error: 'Course code is required' })
    .min(2)
    .max(50)
    .regex(/^[A-Z0-9_-]+$/i, 'Code must contain only alphanumeric characters, dashes, or underscores'),
  level: z
    .preprocess(
      (val) => (typeof val === 'string' ? val.toLowerCase() : val),
      z.enum(COURSE_LEVELS as [string, ...string[]]),
    )
    .optional()
    .default('undergraduate'),
  category: z.string().max(100).nullable().optional(),
  collegeId: z.string().nullable().optional(),
  duration: z.coerce.number().int().positive().optional().default(3),
  durationUnit: z.string().max(20).optional().default('years'),
  totalSemesters: z.coerce.number().int().positive().nullable().optional(),
  eligibilityCriteria: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  fees: z.coerce.number().nonnegative().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const updateCourseSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  code: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[A-Z0-9_-]+$/i, 'Code must contain only alphanumeric characters, dashes, or underscores')
    .optional(),
  level: z
    .preprocess(
      (val) => (typeof val === 'string' ? val.toLowerCase() : val),
      z.enum(COURSE_LEVELS as [string, ...string[]]),
    )
    .optional(),
  category: z.string().max(100).nullable().optional(),
  collegeId: z.string().nullable().optional(),
  duration: z.coerce.number().int().positive().optional(),
  durationUnit: z.string().max(20).optional(),
  totalSemesters: z.coerce.number().int().positive().nullable().optional(),
  eligibilityCriteria: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  fees: z.coerce.number().nonnegative().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const courseFilterSchema = z.object({
  search: z.string().optional(),
  level: z
    .preprocess(
      (val) => (typeof val === 'string' ? val.toLowerCase() : val),
      z.enum(COURSE_LEVELS as [string, ...string[]]),
    )
    .optional(),
  category: z.string().optional(),
  collegeId: z.string().optional(),
  universityId: z.string().optional(),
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

export const mapUniversityCourseSchema = z.object({
  universityId: z.string({ required_error: 'University ID is required' }).min(1),
  fees: z.coerce.number({ required_error: 'Fees amount is required' }).nonnegative(),
  duration: z.coerce.number().int().positive().nullable().optional(),
  durationUnit: z.string().max(20).nullable().optional(),
  eligibilityCriteria: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

export const mapCollegeCourseSchema = z.object({
  collegeId: z.string({ required_error: 'College ID is required' }).min(1),
  fees: z.coerce.number({ required_error: 'Fees amount is required' }).nonnegative(),
  duration: z.coerce.number().int().positive().nullable().optional(),
  durationUnit: z.string().max(20).nullable().optional(),
  eligibilityCriteria: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});
