// ============================================================
//  src/modules/leads/leads.types.ts
//  TypeScript types and DTOs for the Lead Management module.
// ============================================================

export type LeadStatus =
  | 'new'
  | 'assigned'
  | 'contacted'
  | 'counselling_scheduled'
  | 'counselled'
  | 'application_created'
  | 'admitted'
  | 'lost'
  | 'junk';

export const LEAD_STATUSES: LeadStatus[] = [
  'new',
  'assigned',
  'contacted',
  'counselling_scheduled',
  'counselled',
  'application_created',
  'admitted',
  'lost',
  'junk',
];

export type LeadPriority = 'low' | 'medium' | 'high' | 'urgent';
export const LEAD_PRIORITIES: LeadPriority[] = ['low', 'medium', 'high', 'urgent'];

export type LeadSource =
  | 'website'
  | 'walk_in'
  | 'referral'
  | 'social_media'
  | 'campaign'
  | 'call'
  | 'email'
  | 'education_fair'
  | 'other';

export const LEAD_SOURCES: LeadSource[] = [
  'website',
  'walk_in',
  'referral',
  'social_media',
  'campaign',
  'call',
  'email',
  'education_fair',
  'other',
];

export interface CreateLeadDto {
  firstName: string;
  lastName: string;
  email?: string | null;
  phone: string;
  alternatePhone?: string | null;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  source?: string;
  priority?: string;
  branchId: string;
  assignedToId?: string | null;
  universityId?: string | null;
  collegeId?: string | null;
  courseId?: string | null;
  academicSessionId?: string | null;
  intakeId?: string | null;
  notes?: string | null;
}

export interface UpdateLeadDto {
  firstName?: string;
  lastName?: string;
  email?: string | null;
  phone?: string;
  alternatePhone?: string | null;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  source?: string;
  priority?: string;
  status?: LeadStatus;
  branchId?: string;
  assignedToId?: string | null;
  universityId?: string | null;
  collegeId?: string | null;
  courseId?: string | null;
  academicSessionId?: string | null;
  intakeId?: string | null;
  lostReason?: string | null;
  notes?: string | null;
}

export interface AssignLeadDto {
  assignedToId: string;
  reason?: string | null;
}

export interface CreateFollowUpDto {
  type?: string; // phone_call, in_person, email, whatsapp, meeting
  scheduledAt: string | Date;
  remarks: string;
  nextFollowUpDate?: string | Date | null;
}

export interface CompleteFollowUpDto {
  completedAt?: string | Date;
  outcome: string; // interested, not_interested, call_back, visited, applied, etc.
  remarks: string;
  nextFollowUpDate?: string | Date | null;
  updateLeadStatus?: LeadStatus;
}

export interface CreateCounsellingSessionDto {
  sessionDate?: string | Date;
  mode?: string; // in_person, online_video, phone
  studentBackground?: string | null;
  careerAspirations?: string | null;
  recommendedCourses?: string | null;
  outcome: string; // positive, highly_interested, neutral, skeptical, negative
  nextAction: string;
  remarks: string;
}

export interface LeadsFilter {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  source?: string;
  priority?: string;
  branchId?: string;
  assignedToId?: string;
  counsellorId?: string;
  courseId?: string;
  universityId?: string;
  collegeId?: string;
  academicSessionId?: string;
  intakeId?: string;
  followUpPending?: boolean;
  overdueFollowUp?: boolean;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  accessibleBranchIds?: string[] | null;
}
