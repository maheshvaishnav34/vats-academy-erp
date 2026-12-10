// ============================================================
//  src/modules/students/students.validation.ts
//  Zod validation schemas for Student Management module endpoints.
// ============================================================

import { z } from 'zod';
import { STUDENT_STATUSES } from './students.types';

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'] as const;
const genders = ['male', 'female', 'other'] as const;
const addressTypes = ['permanent', 'correspondence', 'local'] as const;
const guardianRelations = ['father', 'mother', 'legal_guardian', 'local_guardian', 'guardian', 'other'] as const;

/* ─── 1. Sub-resource Schemas ────────────────────────────── */
export const createStudentAddressSchema = z.object({
  type: z.enum(addressTypes, { required_error: 'Address type is required' }),
  addressLine1: z.string().trim().min(3, 'Address line 1 must be at least 3 characters').max(255),
  addressLine2: z.string().trim().max(255).nullable().optional(),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State is required').max(100),
  country: z.string().trim().max(100).default('India').optional(),
  pincode: z.string().trim().min(3, 'PIN code is required').max(20),
  isPrimary: z.boolean().default(false).optional(),
});

export const updateStudentAddressSchema = createStudentAddressSchema.partial();

export const createStudentGuardianSchema = z.object({
  name: z.string().trim().min(2, 'Guardian name must be at least 2 characters').max(150),
  relationship: z.string().trim().min(2).max(50),
  phone: z.string().trim().min(7, 'Phone number must be at least 7 characters').max(20),
  alternatePhone: z.string().trim().max(20).nullable().optional(),
  email: z.string().trim().email('Invalid email address').max(150).nullable().optional(),
  occupation: z.string().trim().max(100).nullable().optional(),
  annualIncome: z.string().trim().max(50).nullable().optional(),
  address: z.string().trim().nullable().optional(),
  isPrimary: z.boolean().default(false).optional(),
  isEmergencyContact: z.boolean().default(false).optional(),
});

export const updateStudentGuardianSchema = createStudentGuardianSchema.partial();

export const createStudentAcademicHistorySchema = z.object({
  level: z.string().trim().min(2, 'Level is required').max(50),
  institution: z.string().trim().min(2, 'Institution name is required').max(200),
  boardOrUniversity: z.string().trim().min(2, 'Board or University is required').max(150),
  streamOrMajor: z.string().trim().max(100).nullable().optional(),
  subjects: z.string().trim().nullable().optional(),
  yearOfPassing: z.coerce.number().min(1950).max(new Date().getFullYear() + 1),
  percentageOrCgpa: z.string().trim().min(1, 'Score/percentage is required').max(20),
  rollNumber: z.string().trim().max(50).nullable().optional(),
});

export const updateStudentAcademicHistorySchema = createStudentAcademicHistorySchema.partial();

export const createStudentDocumentSchema = z.object({
  name: z.string().trim().min(2, 'Document name is required').max(200),
  type: z.string().trim().min(2, 'Document type is required').max(100),
  filePath: z.string().trim().min(2, 'File path/key is required').max(500),
  mimeType: z.string().trim().min(2).max(100),
  size: z.coerce.number().min(1, 'File size must be greater than 0'),
});

export const verifyStudentDocumentSchema = z
  .object({
    status: z.enum(['verified', 'rejected']),
    rejectionReason: z.string().trim().max(500).optional(),
  })
  .refine(
    (data) => {
      if (data.status === 'rejected') {
        return !!data.rejectionReason && data.rejectionReason.trim().length > 0;
      }
      return true;
    },
    {
      message: 'Rejection reason is required when status is rejected',
      path: ['rejectionReason'],
    },
  );

export const createStudentNoteSchema = z.object({
  title: z.string().trim().max(150).nullable().optional(),
  content: z.string().trim().min(3, 'Content must be at least 3 characters'),
  category: z.string().trim().max(50).default('general').optional(),
  isPrivate: z.boolean().default(false).optional(),
});

export const updateStudentNoteSchema = z.object({
  title: z.string().trim().max(150).nullable().optional(),
  content: z.string().trim().min(3).optional(),
  category: z.string().trim().max(50).optional(),
  isPrivate: z.boolean().optional(),
});

/* ─── 2. Student Core Schemas ────────────────────────────── */
export const createStudentSchema = z.object({
  firstName: z.string().trim().min(2, 'First name must be at least 2 characters').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  email: z.string().trim().email('Invalid email address').max(150).nullable().optional(),
  phone: z.string().trim().min(7, 'Phone number must be at least 7 characters').max(20),
  alternatePhone: z.string().trim().max(20).nullable().optional(),
  dateOfBirth: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid Date of Birth' })
    .nullable()
    .optional(),
  gender: z.enum(genders).nullable().optional(),
  bloodGroup: z.enum(bloodGroups).nullable().optional(),
  category: z.string().trim().max(50).nullable().optional(),
  photoUrl: z.string().trim().url('Invalid photo URL').max(500).nullable().optional(),
  admissionDate: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid admission date' })
    .nullable()
    .optional(),
  branchId: z.string().min(1, 'Branch ID is required').optional(),
  admissionBranchId: z.string().min(1).optional(),
  universityId: z.string().min(1).nullable().optional(),
  collegeId: z.string().min(1).nullable().optional(),
  courseId: z.string().min(1).nullable().optional(),
  academicSessionId: z.string().min(1).nullable().optional(),
  intakeId: z.string().min(1).nullable().optional(),
  addresses: z.array(createStudentAddressSchema).optional(),
  guardians: z.array(createStudentGuardianSchema).optional(),
  academicHistory: z.array(createStudentAcademicHistorySchema).optional(),
});

export const updateStudentSchema = z.object({
  firstName: z.string().trim().min(2).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  email: z.string().trim().email('Invalid email address').max(150).nullable().optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  alternatePhone: z.string().trim().max(20).nullable().optional(),
  dateOfBirth: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid Date of Birth' })
    .nullable()
    .optional(),
  gender: z.enum(genders).nullable().optional(),
  bloodGroup: z.enum(bloodGroups).nullable().optional(),
  category: z.string().trim().max(50).nullable().optional(),
  photoUrl: z.string().trim().url('Invalid photo URL').max(500).nullable().optional(),
  admissionDate: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid admission date' })
    .nullable()
    .optional(),
  universityId: z.string().min(1).nullable().optional(),
  collegeId: z.string().min(1).nullable().optional(),
  courseId: z.string().min(1).nullable().optional(),
  academicSessionId: z.string().min(1).nullable().optional(),
  intakeId: z.string().min(1).nullable().optional(),
});

export const studentStatusSchema = z.object({
  status: z.enum(STUDENT_STATUSES as [string, ...string[]], {
    required_error: 'Status is required',
  }),
  reason: z.string().trim().max(500).optional(),
});

export const transferStudentSchema = z.object({
  toBranchId: z.string({ required_error: 'Destination branch ID is required' }).min(1),
  reason: z.string({ required_error: 'Transfer reason is required' }).trim().min(3).max(500),
});

export const linkStudentUserSchema = z.object({
  userId: z.string({ required_error: 'User ID is required' }).nullable(),
});

/* ─── 3. Query & Params Schemas ──────────────────────────── */
export const studentIdParamSchema = z.object({
  id: z.string().min(1, 'Student ID is required'),
});

export const studentAddressParamSchema = z.object({
  id: z.string().min(1, 'Student ID is required'),
  addressId: z.string().min(1, 'Address ID is required'),
});

export const studentGuardianParamSchema = z.object({
  id: z.string().min(1, 'Student ID is required'),
  guardianId: z.string().min(1, 'Guardian ID is required'),
});

export const studentAcademicHistoryParamSchema = z.object({
  id: z.string().min(1, 'Student ID is required'),
  historyId: z.string().min(1, 'History ID is required'),
});

export const studentDocumentParamSchema = z.object({
  id: z.string().min(1, 'Student ID is required'),
  docId: z.string().min(1, 'Document ID is required'),
});

export const studentNoteParamSchema = z.object({
  id: z.string().min(1, 'Student ID is required'),
  noteId: z.string().min(1, 'Note ID is required'),
});

export const studentsFilterSchema = z.object({
  search: z.string().optional(),
  branchId: z.string().optional(),
  universityId: z.string().optional(),
  collegeId: z.string().optional(),
  courseId: z.string().optional(),
  academicSessionId: z.string().optional(),
  intakeId: z.string().optional(),
  status: z.string().optional(),
  gender: z.string().optional(),
  category: z.string().optional(),
  isActive: z
    .enum(['true', 'false'])
    .transform((val) => val === 'true')
    .optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});
