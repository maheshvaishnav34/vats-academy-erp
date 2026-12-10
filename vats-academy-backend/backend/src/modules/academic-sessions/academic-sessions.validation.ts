// ============================================================
//  src/modules/academic-sessions/academic-sessions.validation.ts
//  Zod validation schemas for the Academic Session module.
// ============================================================

import { z } from 'zod';

export const sessionIdParamSchema = z.object({
  id: z.string({ required_error: 'Academic Session ID is required' }).min(1),
});

export const createAcademicSessionSchema = z
  .object({
    name: z.string({ required_error: 'Session name is required' }).min(2).max(100),
    code: z
      .string({ required_error: 'Session code is required' })
      .min(2)
      .max(50)
      .regex(/^[A-Z0-9_-]+$/i, 'Code must contain only alphanumeric characters, dashes, or underscores'),
    year: z.coerce
      .number({ required_error: 'Academic year is required' })
      .int()
      .min(2000)
      .max(2100),
    startDate: z.string({ required_error: 'Start date is required' }).refine((val) => !isNaN(Date.parse(val)), {
      message: 'Invalid start date format',
    }),
    endDate: z.string({ required_error: 'End date is required' }).refine((val) => !isNaN(Date.parse(val)), {
      message: 'Invalid end date format',
    }),
    isActive: z.boolean().optional().default(true),
  })
  .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

export const updateAcademicSessionSchema = z
  .object({
    name: z.string().min(2).max(100).optional(),
    code: z
      .string()
      .min(2)
      .max(50)
      .regex(/^[A-Z0-9_-]+$/i, 'Code must contain only alphanumeric characters, dashes, or underscores')
      .optional(),
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    startDate: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Invalid start date format',
      })
      .optional(),
    endDate: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Invalid end date format',
      })
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return new Date(data.endDate) > new Date(data.startDate);
      }
      return true;
    },
    {
      message: 'End date must be after start date',
      path: ['endDate'],
    },
  );

export const academicSessionFilterSchema = z.object({
  search: z.string().optional(),
  year: z.coerce.number().int().optional(),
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
