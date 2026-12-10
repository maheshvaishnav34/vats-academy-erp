// ============================================================
//  src/modules/intakes/intakes.validation.ts
//  Zod validation schemas for the Intake module.
// ============================================================

import { z } from 'zod';
import { INTAKE_STATUSES } from './intakes.types';

export const intakeIdParamSchema = z.object({
  id: z.string({ required_error: 'Intake ID is required' }).min(1),
});

export const createIntakeSchema = z
  .object({
    name: z.string({ required_error: 'Intake name is required' }).min(2).max(100),
    code: z
      .string()
      .max(50)
      .regex(/^[A-Z0-9_-]+$/i, 'Code must contain only alphanumeric characters, dashes, or underscores')
      .nullable()
      .optional(),
    academicSessionId: z.string({ required_error: 'Academic Session ID is required' }).min(1),
    courseId: z.string().nullable().optional(),
    universityCourseId: z.string().nullable().optional(),
    collegeCourseId: z.string().nullable().optional(),
    startDate: z.string({ required_error: 'Start date is required' }).refine((val) => !isNaN(Date.parse(val)), {
      message: 'Invalid start date format',
    }),
    admissionStartDate: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Invalid admission start date format',
      })
      .nullable()
      .optional(),
    admissionEndDate: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Invalid admission end date format',
      })
      .nullable()
      .optional(),
    capacity: z.coerce.number().int().positive().nullable().optional(),
    status: z
      .preprocess(
        (val) => (typeof val === 'string' ? val.toLowerCase() : val),
        z.enum(INTAKE_STATUSES as [string, ...string[]]),
      )
      .optional()
      .default('upcoming'),
    isActive: z.boolean().optional().default(true),
  })
  .refine(
    (data) => {
      if (data.admissionStartDate && data.admissionEndDate) {
        return new Date(data.admissionEndDate) >= new Date(data.admissionStartDate);
      }
      return true;
    },
    {
      message: 'Admission end date must be after or on admission start date',
      path: ['admissionEndDate'],
    },
  );

export const updateIntakeSchema = z
  .object({
    name: z.string().min(2).max(100).optional(),
    code: z
      .string()
      .max(50)
      .regex(/^[A-Z0-9_-]+$/i, 'Code must contain only alphanumeric characters, dashes, or underscores')
      .nullable()
      .optional(),
    academicSessionId: z.string().min(1).optional(),
    courseId: z.string().nullable().optional(),
    universityCourseId: z.string().nullable().optional(),
    collegeCourseId: z.string().nullable().optional(),
    startDate: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Invalid start date format',
      })
      .optional(),
    admissionStartDate: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Invalid admission start date format',
      })
      .nullable()
      .optional(),
    admissionEndDate: z
      .string()
      .refine((val) => !isNaN(Date.parse(val)), {
        message: 'Invalid admission end date format',
      })
      .nullable()
      .optional(),
    capacity: z.coerce.number().int().positive().nullable().optional(),
    status: z
      .preprocess(
        (val) => (typeof val === 'string' ? val.toLowerCase() : val),
        z.enum(INTAKE_STATUSES as [string, ...string[]]),
      )
      .optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.admissionStartDate && data.admissionEndDate) {
        return new Date(data.admissionEndDate) >= new Date(data.admissionStartDate);
      }
      return true;
    },
    {
      message: 'Admission end date must be after or on admission start date',
      path: ['admissionEndDate'],
    },
  );

export const updateIntakeStatusSchema = z.object({
  status: z.preprocess(
    (val) => (typeof val === 'string' ? val.toLowerCase() : val),
    z.enum(INTAKE_STATUSES as [string, ...string[]], {
      required_error: 'Status is required',
    }),
  ),
});

export const intakeFilterSchema = z.object({
  search: z.string().optional(),
  academicSessionId: z.string().optional(),
  courseId: z.string().optional(),
  status: z
    .preprocess(
      (val) => (typeof val === 'string' ? val.toLowerCase() : val),
      z.enum(INTAKE_STATUSES as [string, ...string[]]),
    )
    .optional(),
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
