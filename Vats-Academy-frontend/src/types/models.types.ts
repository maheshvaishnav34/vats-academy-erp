import { Branch, SanitizedUser } from './auth.types';
export type { Branch, SanitizedUser };

/* ─── Master Data ────────────────────────────────────────── */
export interface University {
  id: string;
  name: string;
  code: string;
  state: string;
  city: string;
  country?: string;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  logo?: string | null;
  image?: string | null;
  about?: string | null;
  address?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  type?: string;
  isActive: boolean;
  collegesCount?: number;
  coursesCount?: number;
  createdAt: string;
}

export interface College {
  id: string;
  name: string;
  code: string;
  universityId: string;
  university?: University;
  city: string;
  state: string;
  website?: string | null;
  isActive: boolean;
  coursesCount?: number;
  createdAt: string;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  level: 'UNDERGRADUATE' | 'POSTGRADUATE' | 'DIPLOMA' | 'CERTIFICATE' | string;
  stream?: string;
  category?: string | null;
  durationYears?: number;
  duration?: number;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface AcademicSession {
  id: string;
  name: string;
  code?: string;
  year?: number | string;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
  isActive?: boolean;
  intakes?: Intake[];
  createdAt: string;
}

export interface Intake {
  id: string;
  name: string;
  code?: string;
  sessionId: string;
  session?: AcademicSession;
  startDate: string;
  endDate: string;
  capacity?: number;
  status: 'UPCOMING' | 'OPEN' | 'CLOSED' | 'upcoming' | 'open' | 'closed' | string;
  createdAt: string;
}

/* ─── Student Management ─────────────────────────────────── */
export type StudentStatus =
  | 'registered'
  | 'active'
  | 'inactive'
  | 'suspended'
  | 'completed'
  | 'transferred'
  | 'withdrawn'
  | 'admitted'
  | 'enrolled'
  | 'alumni'
  | 'ENROLLED'
  | 'ACTIVE'
  | 'INACTIVE'
  | 'SUSPENDED'
  | 'ALUMNI'
  | 'DROPOUT'
  | string;

export interface Student {
  id: string;
  studentCode: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone: string;
  alternatePhone?: string | null;
  gender?: 'male' | 'female' | 'other' | 'MALE' | 'FEMALE' | 'OTHER' | string | null;
  dateOfBirth?: string | null;
  bloodGroup?: string | null;
  category?: string | null;
  photoUrl?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  registrationDate?: string;
  admissionDate?: string | null;
  status: StudentStatus;
  branchId: string;
  branch?: Branch;
  admissionBranchId?: string | null;
  admissionBranch?: Branch | null;
  universityId?: string | null;
  university?: University | null;
  collegeId?: string | null;
  college?: College | null;
  courseId?: string | null;
  course?: Course | null;
  academicSessionId?: string | null;
  academicSession?: AcademicSession | null;
  intakeId?: string | null;
  intake?: Intake | null;
  userId?: string | null;
  user?: SanitizedUser | null;
  addresses?: StudentAddress[];
  guardians?: StudentGuardian[];
  academicHistory?: StudentAcademicHistory[];
  documents?: StudentDocument[];
  notes?: StudentNote[];
  branchTransfers?: StudentBranchTransfer[];
  feeAllocations?: StudentFeeAllocation[];
  _count?: {
    documents: number;
    admissions: number;
    notes: number;
    addresses: number;
    guardians: number;
  };
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentAddress {
  id: string;
  studentId: string;
  type: 'permanent' | 'correspondence' | 'local' | 'PERMANENT' | 'CORRESPONDENCE' | string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isPrimary?: boolean;
  createdAt?: string;
}

export interface StudentGuardian {
  id: string;
  studentId: string;
  name: string;
  relationship: string;
  relation?: string; // alias for relationship
  phone: string;
  alternatePhone?: string | null;
  email?: string | null;
  occupation?: string | null;
  annualIncome?: string | null;
  address?: string | null;
  isPrimary?: boolean;
  isEmergencyContact?: boolean;
  createdAt?: string;
}

export interface StudentAcademicHistory {
  id: string;
  studentId: string;
  level: string;
  institution: string;
  institutionName?: string; // alias
  boardOrUniversity: string;
  boardUniversity?: string; // alias
  streamOrMajor?: string | null;
  qualification?: string; // alias
  subjects?: string | null;
  yearOfPassing: number;
  passingYear?: number; // alias
  percentageOrCgpa: number | string;
  rollNumber?: string | null;
  marksObtained?: number | null;
  totalMarks?: number | null;
  createdAt?: string;
}

export interface StudentDocument {
  id: string;
  studentId: string;
  name: string;
  title?: string; // alias
  type: string;
  filePath: string;
  fileUrl?: string; // alias
  mimeType: string;
  size: number;
  fileSize?: number; // alias
  status: 'uploaded' | 'verified' | 'rejected' | string;
  isVerified?: boolean; // computed / legacy alias
  verifiedById?: string | null;
  verifiedBy?: { id: string; firstName: string; lastName: string } | null;
  verifiedAt?: string | null;
  rejectionReason?: string | null;
  remarks?: string | null; // alias
  uploadedAt?: string;
  createdAt: string;
}

export interface StudentNote {
  id: string;
  studentId: string;
  authorId?: string;
  author?: { id: string; firstName: string; lastName: string } | null;
  title?: string | null;
  content: string;
  note?: string; // alias
  category: string;
  isPrivate: boolean;
  createdById?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface StudentBranchTransfer {
  id: string;
  studentId: string;
  fromBranchId: string;
  fromBranch?: Branch;
  toBranchId: string;
  toBranch?: Branch;
  reason: string;
  status: string;
  transferredById?: string;
  transferredBy?: { id: string; firstName: string; lastName: string; email?: string } | null;
  approvedBy?: string;
  transferredAt?: string;
  createdAt: string;
}

export interface StudentDashboardMetrics {
  total: number;
  active: number;
  inactive: number;
  suspended: number;
  completed: number;
  branchDistribution: Array<{
    branchId: string;
    branchName: string;
    count: number;
  }>;
  courseDistribution: Array<{
    courseId: string;
    courseName: string;
    count: number;
  }>;
  recentStudents: Array<{
    id: string;
    studentCode: string;
    firstName: string;
    lastName: string;
    status: string;
    registrationDate: string;
    branch?: { id: string; name: string; code: string };
    course?: { id: string; name: string; code: string } | null;
  }>;
}

/* ─── Admission CRM ──────────────────────────────────────── */
export type LeadStatus =
  | 'new'
  | 'assigned'
  | 'contacted'
  | 'counselling_scheduled'
  | 'counselled'
  | 'application_created'
  | 'admitted'
  | 'lost'
  | 'junk'
  | 'NEW'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'PROPOSAL_SENT'
  | 'CONVERTED'
  | 'LOST'
  | string;

export interface LeadAssignment {
  id: string;
  leadId: string;
  assignedFromId?: string | null;
  assignedFrom?: SanitizedUser | null;
  assignedToId: string;
  assignedTo?: SanitizedUser | null;
  assignedById: string;
  assignedBy?: SanitizedUser | null;
  reason?: string | null;
  createdAt: string;
}

export interface LeadFollowUp {
  id: string;
  leadId: string;
  counsellorId?: string;
  counsellor?: SanitizedUser | null;
  type: 'phone_call' | 'whatsapp' | 'in_person' | 'email' | string;
  mode?: string; // alias
  scheduledAt: string;
  completedAt?: string | null;
  status: 'scheduled' | 'completed' | 'cancelled' | 'missed' | 'PENDING' | 'COMPLETED' | string;
  outcome?: string | null;
  remarks: string;
  nextFollowUpDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CounsellingSession {
  id: string;
  leadId: string;
  counsellorId: string;
  counsellor?: SanitizedUser | null;
  sessionDate: string;
  mode: 'in_person' | 'online' | 'phone' | string;
  studentBackground?: string | null;
  careerAspirations?: string | null;
  recommendedCourses?: string | null;
  outcome: string;
  nextAction: string;
  remarks: string;
  summary?: string; // alias
  recommendation?: string | null; // alias
  status?: string; // alias
  createdAt: string;
  updatedAt?: string;
}

export interface Lead {
  id: string;
  leadNo: string;
  leadCode?: string; // alias for leadNo
  firstName: string;
  lastName: string;
  email?: string | null;
  phone: string;
  alternatePhone?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  source: string;
  status: LeadStatus;
  priority: 'low' | 'medium' | 'high' | 'urgent' | string;
  branchId: string;
  branch?: Branch;
  assignedToId?: string | null;
  assignedTo?: SanitizedUser | null;
  assignedCounsellorId?: string | null; // alias
  assignedCounsellor?: SanitizedUser | null; // alias
  assignedAt?: string | null;
  universityId?: string | null;
  university?: University | null;
  collegeId?: string | null;
  college?: College | null;
  courseId?: string | null;
  course?: Course | null;
  interestedCourseId?: string | null; // alias
  interestedCourse?: Course | null; // alias
  academicSessionId?: string | null;
  academicSession?: AcademicSession | null;
  intakeId?: string | null;
  intake?: Intake | null;
  nextFollowUpDate?: string | null;
  lastContactedAt?: string | null;
  lostReason?: string | null;
  notes?: string | null;
  followUps?: LeadFollowUp[];
  counsellingSessions?: CounsellingSession[];
  assignments?: LeadAssignment[];
  admissions?: Admission[];
  createdAt: string;
  updatedAt: string;
}

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'documents_pending'
  | 'approved'
  | 'rejected'
  | 'confirmed'
  | 'converted'
  | 'cancelled'
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CONFIRMED'
  | 'CONVERTED'
  | string;

export type AdmissionStatus = ApplicationStatus;

export interface ApplicationDocument {
  id: string;
  admissionId: string;
  name: string;
  type: string;
  filePath: string;
  fileUrl?: string; // alias
  mimeType: string;
  size: number;
  status: 'pending' | 'verified' | 'rejected' | string;
  isVerified?: boolean; // alias
  verifiedById?: string | null;
  verifiedBy?: SanitizedUser | null;
  verifiedAt?: string | null;
  rejectionReason?: string | null;
  remarks?: string | null; // alias
  createdAt: string;
  updatedAt?: string;
}

export interface Admission {
  id: string;
  applicationNo: string;
  applicationCode?: string; // alias
  admissionNo?: string | null;
  leadId?: string | null;
  lead?: Lead | { id: string; leadNo: string; phone?: string } | null;
  studentId?: string | null;
  student?: Student | { id: string; studentCode: string; firstName?: string; lastName?: string } | null;
  branchId: string;
  branch?: Branch;
  courseId: string;
  course?: Course;
  universityId?: string | null;
  university?: University | null;
  collegeId?: string | null;
  college?: College | null;
  academicSessionId?: string | null;
  academicSession?: AcademicSession | null;
  intakeId?: string | null;
  intake?: Intake | null;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  status: ApplicationStatus;
  rejectionReason?: string | null;
  approvedById?: string | null;
  approvedBy?: SanitizedUser | null;
  approvedAt?: string | null;
  confirmedAt?: string | null;
  convertedAt?: string | null;
  confirmedFee?: number | null; // alias
  notes?: string | null;
  remarks?: string | null; // alias
  applicationDocuments?: ApplicationDocument[];
  documents?: ApplicationDocument[]; // alias
  createdAt: string;
  updatedAt: string;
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
  conversionRate: number;
}

/* ─── Fee & Payment Management ───────────────────────────── */
export interface FeeCategory {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  isTaxable: boolean;
  isActive: boolean;
}

export interface FeeStructureItem {
  id?: string;
  categoryId?: string;
  feeCategoryId?: string;
  category?: FeeCategory;
  name: string;
  label?: string;
  amount: number;
  periodicity?: 'ONE_TIME' | 'ANNUAL' | 'SEMESTER' | 'MONTHLY';
  isMandatory?: boolean;
  sortOrder?: number;
}

export interface FeeStructure {
  id: string;
  code?: string;
  name: string;
  description?: string | null;
  courseId: string;
  course?: Course;
  academicSessionId: string;
  academicSession?: AcademicSession;
  totalAmount: number;
  items: FeeStructureItem[];
  isActive: boolean;
  version: number;
  currency?: string;
  branchId?: string;
  createdAt: string;
}

export interface FeeInstallment {
  id: string;
  allocationId: string;
  installmentNo: number;
  installmentNumber?: number;
  dueDate: string;
  amount: number;
  paidAmount: number;
  outstandingAmount: number;
  status: 'pending' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled' | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StudentFeeAllocation {
  id: string;
  allocationCode: string;
  allocationNumber?: string;
  studentId: string;
  student?: Student;
  feeStructureId: string;
  feeStructure?: FeeStructure;
  totalGrossAmount: number;
  totalAmount?: number;
  scholarshipAmount: number;
  waiverAmount: number;
  netPayableAmount: number;
  paidAmount: number;
  balanceAmount: number;
  outstandingAmount?: number;
  planType?: string;
  status: 'PENDING' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'active' | 'partially_paid' | 'paid' | 'overdue' | 'cancelled' | string;
  installments?: FeeInstallment[];
  feeInstallments?: FeeInstallment[];
  invoices?: Invoice[];
  createdAt: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceNo?: string;
  allocationId: string;
  studentId: string;
  student?: Student;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED' | string;
  createdAt: string;
}

export type PaymentMethod = 'CASH' | 'CHEQUE' | 'DEMAND_DRAFT' | 'UPI' | 'BANK_TRANSFER' | 'CREDIT_CARD' | 'cash' | 'cheque' | 'upi' | 'bank_transfer' | 'card' | 'online_gateway' | string;
export type PaymentStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED' | 'pending' | 'successful' | 'failed' | 'refunded' | string;

export interface Payment {
  id: string;
  paymentNumber: string;
  paymentNo?: string;
  studentId: string;
  student?: Student;
  invoiceId?: string | null;
  invoice?: Invoice | null;
  amount: number;
  method: PaymentMethod;
  referenceNo?: string | null;
  transactionRef?: string | null;
  bankName?: string | null;
  status: PaymentStatus;
  branchId: string;
  branch?: Branch;
  receipt?: Receipt | null;
  paymentDate?: string;
  notes?: string | null;
  createdAt: string;
}

export interface Receipt {
  id: string;
  receiptNumber: string;
  receiptNo?: string;
  paymentId: string;
  payment?: Payment;
  studentId: string;
  student?: Student;
  branchId?: string;
  branch?: Branch;
  amount: number;
  method?: string;
  receiptDate?: string;
  paidAt?: string;
  isCancelled: boolean;
  cancellationReason?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface Refund {
  id: string;
  refundNumber: string;
  refundNo?: string;
  studentId?: string;
  student?: Student;
  paymentId: string;
  payment?: Payment;
  amount: number;
  reason: string;
  notes?: string | null;
  status: 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'PROCESSED' | 'requested' | 'approved' | 'rejected' | 'processed' | string;
  rejectionReason?: string | null;
  refundMethod?: string | null;
  transactionRef?: string | null;
  reviewedBy?: string | null;
  createdAt: string;
}

/* ─── Notifications & Reports ────────────────────────────── */
export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ALERT';
  isRead: boolean;
  linkUrl?: string | null;
  createdAt: string;
}

export interface NotificationTemplate {
  id: string;
  name: string;
  event: string;
  channel: 'EMAIL' | 'SMS' | 'WHATSAPP' | 'IN_APP';
  subject?: string | null;
  templateBody: string;
  isActive: boolean;
}

export interface ExportJob {
  id: string;
  reportType: 'students' | 'admissions' | 'finances' | 'operations' | string;
  format: 'csv' | 'xlsx' | 'pdf' | 'CSV' | 'PDF' | string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | string;
  fileName?: string;
  filePath?: string;
  fileUrl?: string | null;
  totalRows?: number;
  rowCount?: number;
  createdAt: string;
  expiresAt?: string;
}
