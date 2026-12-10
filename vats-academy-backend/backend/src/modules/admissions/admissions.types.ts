// ============================================================
//  src/modules/admissions/admissions.types.ts
//  TypeScript types and DTOs for the Admission CRM & Application module.
// ============================================================

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'documents_pending'
  | 'approved'
  | 'rejected'
  | 'confirmed'
  | 'converted'
  | 'cancelled';

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'draft',
  'submitted',
  'under_review',
  'documents_pending',
  'approved',
  'rejected',
  'confirmed',
  'converted',
  'cancelled',
];

export interface CreateApplicationDto {
  leadId?: string | null;
  branchId: string;
  universityId?: string | null;
  collegeId?: string | null;
  courseId: string;
  academicSessionId?: string | null;
  intakeId?: string | null;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone: string;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  notes?: string | null;
}

export interface UpdateApplicationDto {
  leadId?: string | null;
  branchId?: string;
  universityId?: string | null;
  collegeId?: string | null;
  courseId?: string;
  academicSessionId?: string | null;
  intakeId?: string | null;
  firstName?: string;
  lastName?: string;
  email?: string | null;
  phone?: string;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  status?: ApplicationStatus;
  notes?: string | null;
}

export interface ReviewApplicationDto {
  status: 'approved' | 'rejected' | 'documents_pending' | 'under_review';
  rejectionReason?: string | null;
  notes?: string | null;
}

export interface ConfirmAdmissionDto {
  notes?: string | null;
}

export interface ConvertToStudentDto {
  bloodGroup?: string | null;
  category?: string | null;
  addressLine1?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  notes?: string | null;
}

export interface CreateApplicationDocumentDto {
  name: string;
  type: string;
  filePath: string;
  mimeType: string;
  size: number;
}

export interface VerifyApplicationDocumentDto {
  status: 'verified' | 'rejected';
  rejectionReason?: string | null;
}

export interface AdmissionsFilter {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  branchId?: string;
  courseId?: string;
  universityId?: string;
  collegeId?: string;
  academicSessionId?: string;
  intakeId?: string;
  leadId?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  accessibleBranchIds?: string[] | null;
}

export interface AdmissionDashboardMetrics {
  totalLeads: number;
  newLeads: number;
  counselledLeads: number;
  totalApplications: number;
  pendingReviewApplications: number;
  approvedApplications: number;
  confirmedAdmissions: number;
  convertedStudents: number;
  conversionRate: number; // percentage
}
