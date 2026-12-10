// ============================================================
//  src/modules/admissions/admissions.validation.ts
//  Zod validation schemas for Admission & Application requests.
// ============================================================

import { z } from 'zod';
import { APPLICATION_STATUSES } from './admissions.types';

export const createApplicationSchema = z.object({
  branchId: z.string().min(1, 'Branch ID is required'),
  courseId: z.string().min(1, 'Course ID is required'),
  leadId: z.string().optional().nullable(),
  universityId: z.string().optional().nullable(),
  collegeId: z.string().optional().nullable(),
  academicSessionId: z.string().optional().nullable(),
  intakeId: z.string().optional().nullable(),
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  email: z.string().email('Invalid email address').max(150).optional().nullable(),
  phone: z.string().trim().min(7, 'Phone number is too short').max(20, 'Phone number is too long'),
  dateOfBirth: z.coerce.date().optional().nullable(),
  gender: z.string().trim().max(20).optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const updateApplicationSchema = z.object({
  branchId: z.string().min(1).optional(),
  courseId: z.string().min(1).optional(),
  leadId: z.string().optional().nullable(),
  universityId: z.string().optional().nullable(),
  collegeId: z.string().optional().nullable(),
  academicSessionId: z.string().optional().nullable(),
  intakeId: z.string().optional().nullable(),
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  email: z.string().email('Invalid email address').max(150).optional().nullable(),
  phone: z.string().trim().min(7).max(20).optional(),
  dateOfBirth: z.coerce.date().optional().nullable(),
  gender: z.string().trim().max(20).optional().nullable(),
  status: z.enum(APPLICATION_STATUSES as unknown as [string, ...string[]]).optional(),
  notes: z.string().optional().nullable(),
});

export const reviewApplicationSchema = z.object({
  status: z.enum(['approved', 'rejected', 'documents_pending', 'under_review']),
  rejectionReason: z.string().max(500).optional().nullable(),
  notes: z.string().optional().nullable(),
}).refine(
  (data) => data.status !== 'rejected' || (data.rejectionReason && data.rejectionReason.trim().length > 0),
  { message: 'Rejection reason is mandatory when rejecting an application', path: ['rejectionReason'] },
);

export const confirmAdmissionSchema = z.object({
  notes: z.string().optional().nullable(),
});

export const convertToStudentSchema = z.object({
  bloodGroup: z.string().trim().max(10).optional().nullable(),
  category: z.string().trim().max(50).optional().nullable(),
  addressLine1: z.string().trim().max(255).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  pincode: z.string().trim().max(20).optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const createApplicationDocumentSchema = z.object({
  name: z.string().trim().min(1, 'Document name is required').max(200),
  type: z.string().trim().min(1, 'Document type is required').max(100),
  filePath: z.string().trim().min(1, 'File path is required').max(500),
  mimeType: z.string().trim().min(1, 'MIME type is required').max(100),
  size: z.number().int().min(1, 'File size must be positive'),
});

export const verifyApplicationDocumentSchema = z.object({
  status: z.enum(['verified', 'rejected']),
  rejectionReason: z.string().max(500).optional().nullable(),
}).refine(
  (data) => data.status !== 'rejected' || (data.rejectionReason && data.rejectionReason.trim().length > 0),
  { message: 'Rejection reason is mandatory when rejecting a document', path: ['rejectionReason'] },
);

export const admissionIdParamSchema = z.object({
  id: z.string().min(1, 'Application/Admission ID is required'),
});

export const admissionDocumentParamSchema = z.object({
  id: z.string().min(1, 'Application/Admission ID is required'),
  documentId: z.string().min(1, 'Document ID is required'),
});

export const admissionsFilterSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  courseId: z.string().trim().optional(),
  universityId: z.string().trim().optional(),
  collegeId: z.string().trim().optional(),
  academicSessionId: z.string().trim().optional(),
  intakeId: z.string().trim().optional(),
  leadId: z.string().trim().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'applicationNo', 'firstName', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
