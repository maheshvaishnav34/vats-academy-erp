// ============================================================
//  src/modules/students/students.types.ts
//  TypeScript interface definitions for the Student Management module.
// ============================================================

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
  | 'alumni';

export const STUDENT_STATUSES: StudentStatus[] = [
  'registered',
  'active',
  'inactive',
  'suspended',
  'completed',
  'transferred',
  'withdrawn',
  'admitted',
  'enrolled',
  'alumni',
];

export interface CreateStudentAddressDto {
  type: 'permanent' | 'correspondence' | 'local';
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  country?: string;
  pincode: string;
  isPrimary?: boolean;
}

export interface UpdateStudentAddressDto {
  type?: 'permanent' | 'correspondence' | 'local';
  addressLine1?: string;
  addressLine2?: string | null;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  isPrimary?: boolean;
}

export interface CreateStudentGuardianDto {
  name: string;
  relationship: string; // father, mother, legal_guardian, local_guardian, other
  phone: string;
  alternatePhone?: string | null;
  email?: string | null;
  occupation?: string | null;
  annualIncome?: string | null;
  address?: string | null;
  isPrimary?: boolean;
  isEmergencyContact?: boolean;
}

export interface UpdateStudentGuardianDto {
  name?: string;
  relationship?: string;
  phone?: string;
  alternatePhone?: string | null;
  email?: string | null;
  occupation?: string | null;
  annualIncome?: string | null;
  address?: string | null;
  isPrimary?: boolean;
  isEmergencyContact?: boolean;
}

export interface CreateStudentAcademicHistoryDto {
  level: string; // 10th, 12th, diploma, graduation, post_graduation
  institution: string;
  boardOrUniversity: string;
  streamOrMajor?: string | null;
  subjects?: string | null;
  yearOfPassing: number;
  percentageOrCgpa: string;
  rollNumber?: string | null;
}

export interface UpdateStudentAcademicHistoryDto {
  level?: string;
  institution?: string;
  boardOrUniversity?: string;
  streamOrMajor?: string | null;
  subjects?: string | null;
  yearOfPassing?: number;
  percentageOrCgpa?: string;
  rollNumber?: string | null;
}

export interface CreateStudentDocumentDto {
  name: string;
  type: string;
  filePath: string;
  mimeType: string;
  size: number;
}

export interface VerifyStudentDocumentDto {
  status: 'verified' | 'rejected';
  rejectionReason?: string;
}

export interface CreateStudentNoteDto {
  title?: string | null;
  content: string;
  category?: string;
  isPrivate?: boolean;
}

export interface UpdateStudentNoteDto {
  title?: string | null;
  content?: string;
  category?: string;
  isPrivate?: boolean;
}

export interface TransferStudentDto {
  toBranchId: string;
  reason: string;
}

export interface CreateStudentDto {
  firstName: string;
  lastName: string;
  email?: string | null;
  phone: string;
  alternatePhone?: string | null;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  bloodGroup?: string | null;
  category?: string | null;
  photoUrl?: string | null;
  registrationDate?: string | Date;
  admissionDate?: string | Date | null;
  branchId?: string;
  admissionBranchId?: string;
  universityId?: string | null;
  collegeId?: string | null;
  courseId?: string | null;
  academicSessionId?: string | null;
  intakeId?: string | null;
  addresses?: CreateStudentAddressDto[];
  guardians?: CreateStudentGuardianDto[];
  academicHistory?: CreateStudentAcademicHistoryDto[];
}

export interface UpdateStudentDto {
  firstName?: string;
  lastName?: string;
  email?: string | null;
  phone?: string;
  alternatePhone?: string | null;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  bloodGroup?: string | null;
  category?: string | null;
  photoUrl?: string | null;
  admissionDate?: string | Date | null;
  universityId?: string | null;
  collegeId?: string | null;
  courseId?: string | null;
  academicSessionId?: string | null;
  intakeId?: string | null;
}

export interface StudentStatusDto {
  status: StudentStatus;
  reason?: string;
}

export interface LinkStudentUserDto {
  userId: string | null;
}

export interface StudentsFilter {
  search?: string;
  branchId?: string;
  universityId?: string;
  collegeId?: string;
  courseId?: string;
  academicSessionId?: string;
  intakeId?: string;
  status?: string;
  gender?: string;
  category?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
  skip?: number;
  take?: number;
  accessibleBranchIds?: string[] | null;
}

export interface StudentDashboardMetrics {
  total: number;
  active: number;
  inactive: number;
  suspended: number;
  completed: number;
  branchDistribution: { branchId: string; branchName: string; count: number }[];
  courseDistribution: { courseId: string; courseName: string; count: number }[];
  sessionDistribution: { sessionId: string; sessionName: string; count: number }[];
  recentStudents: any[];
}
