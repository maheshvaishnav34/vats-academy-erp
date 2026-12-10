// ============================================================
//  src/modules/intakes/intakes.types.ts
//  TypeScript interface definitions for the Intake module.
// ============================================================

export type IntakeStatus = 'upcoming' | 'open' | 'closed' | 'archived';

export const INTAKE_STATUSES: IntakeStatus[] = ['upcoming', 'open', 'closed', 'archived'];

export interface CreateIntakeDto {
  name: string;
  code?: string | null;
  academicSessionId: string;
  courseId?: string | null;
  universityCourseId?: string | null;
  collegeCourseId?: string | null;
  startDate: string | Date;
  admissionStartDate?: string | Date | null;
  admissionEndDate?: string | Date | null;
  capacity?: number | null;
  status?: IntakeStatus;
  isActive?: boolean;
}

export interface UpdateIntakeDto {
  name?: string;
  code?: string | null;
  academicSessionId?: string;
  courseId?: string | null;
  universityCourseId?: string | null;
  collegeCourseId?: string | null;
  startDate?: string | Date;
  admissionStartDate?: string | Date | null;
  admissionEndDate?: string | Date | null;
  capacity?: number | null;
  status?: IntakeStatus;
  isActive?: boolean;
}

export interface IntakeFilterQuery {
  search?: string;
  academicSessionId?: string;
  courseId?: string;
  status?: IntakeStatus;
  isActive?: boolean;
  includeDeleted?: boolean;
  page?: number;
  limit?: number;
}
