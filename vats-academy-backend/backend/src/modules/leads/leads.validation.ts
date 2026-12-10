// ============================================================
//  src/modules/leads/leads.validation.ts
//  Zod validation schemas for Lead Management requests.
// ============================================================

import { z } from 'zod';
import { LEAD_STATUSES, LEAD_PRIORITIES, LEAD_SOURCES } from './leads.types';

export const createLeadSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  email: z.string().email('Invalid email address').max(150).optional().nullable(),
  phone: z.string().trim().min(7, 'Phone number is too short').max(20, 'Phone number is too long'),
  alternatePhone: z.string().trim().max(20).optional().nullable(),
  dateOfBirth: z.coerce.date().optional().nullable(),
  gender: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  pincode: z.string().trim().max(20).optional().nullable(),
  source: z.string().trim().max(50).default('other'),
  priority: z.enum(['low', 'medium', 'high', 'urgent'] as [string, ...string[]]).default('medium'),
  branchId: z.string().min(1, 'Branch ID is required'),
  assignedToId: z.string().optional().nullable(),
  universityId: z.string().optional().nullable(),
  collegeId: z.string().optional().nullable(),
  courseId: z.string().optional().nullable(),
  academicSessionId: z.string().optional().nullable(),
  intakeId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const updateLeadSchema = z.object({
  firstName: z.string().trim().min(1).max(100).optional(),
  lastName: z.string().trim().min(1).max(100).optional(),
  email: z.string().email('Invalid email address').max(150).optional().nullable(),
  phone: z.string().trim().min(7).max(20).optional(),
  alternatePhone: z.string().trim().max(20).optional().nullable(),
  dateOfBirth: z.coerce.date().optional().nullable(),
  gender: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  pincode: z.string().trim().max(20).optional().nullable(),
  source: z.string().trim().max(50).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent'] as [string, ...string[]]).optional(),
  status: z.enum(LEAD_STATUSES as unknown as [string, ...string[]]).optional(),
  branchId: z.string().min(1).optional(),
  assignedToId: z.string().optional().nullable(),
  universityId: z.string().optional().nullable(),
  collegeId: z.string().optional().nullable(),
  courseId: z.string().optional().nullable(),
  academicSessionId: z.string().optional().nullable(),
  intakeId: z.string().optional().nullable(),
  lostReason: z.string().max(255).optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const assignLeadSchema = z.object({
  assignedToId: z.string().min(1, 'Assigned user ID is required'),
  reason: z.string().max(255).optional().nullable(),
});

export const createFollowUpSchema = z.object({
  type: z.string().trim().max(50).default('phone_call'),
  scheduledAt: z.coerce.date({ required_error: 'Scheduled date/time is required' }),
  remarks: z.string().trim().min(1, 'Remarks are required'),
  nextFollowUpDate: z.coerce.date().optional().nullable(),
});

export const completeFollowUpSchema = z.object({
  completedAt: z.coerce.date().optional(),
  outcome: z.string().trim().min(1, 'Outcome is required').max(100),
  remarks: z.string().trim().min(1, 'Remarks are required'),
  nextFollowUpDate: z.coerce.date().optional().nullable(),
  updateLeadStatus: z.enum(LEAD_STATUSES as unknown as [string, ...string[]]).optional(),
});

export const createCounsellingSessionSchema = z.object({
  sessionDate: z.coerce.date().optional(),
  mode: z.string().trim().max(50).default('in_person'),
  studentBackground: z.string().optional().nullable(),
  careerAspirations: z.string().optional().nullable(),
  recommendedCourses: z.string().optional().nullable(),
  outcome: z.string().trim().min(1, 'Outcome is required').max(100),
  nextAction: z.string().trim().min(1, 'Next action is required').max(255),
  remarks: z.string().trim().min(1, 'Remarks are required'),
});

export const leadIdParamSchema = z.object({
  id: z.string().min(1, 'Lead ID is required'),
});

export const leadFollowUpParamSchema = z.object({
  id: z.string().min(1, 'Lead ID is required'),
  followUpId: z.string().min(1, 'Follow-up ID is required'),
});

export const leadsFilterSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.string().trim().optional(),
  source: z.string().trim().optional(),
  priority: z.string().trim().optional(),
  branchId: z.string().trim().optional(),
  assignedToId: z.string().trim().optional(),
  counsellorId: z.string().trim().optional(),
  courseId: z.string().trim().optional(),
  universityId: z.string().trim().optional(),
  collegeId: z.string().trim().optional(),
  academicSessionId: z.string().trim().optional(),
  intakeId: z.string().trim().optional(),
  followUpPending: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  overdueFollowUp: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'firstName', 'nextFollowUpDate', 'priority', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});
