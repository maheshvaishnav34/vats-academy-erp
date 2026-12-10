// ============================================================
//  src/modules/courses/courses.types.ts
//  TypeScript interface definitions for the Course module.
// ============================================================

export type CourseLevel =
  | 'undergraduate'
  | 'postgraduate'
  | 'diploma'
  | 'certificate'
  | 'doctorate';

export const COURSE_LEVELS: CourseLevel[] = [
  'undergraduate',
  'postgraduate',
  'diploma',
  'certificate',
  'doctorate',
];

export interface CreateCourseDto {
  name: string;
  code: string;
  level?: CourseLevel;
  category?: string | null;
  collegeId?: string | null;
  duration?: number;
  durationUnit?: string;
  totalSemesters?: number | null;
  eligibilityCriteria?: string | null;
  description?: string | null;
  fees?: number | null;
  isActive?: boolean;
}

export interface UpdateCourseDto {
  name?: string;
  code?: string;
  level?: CourseLevel;
  category?: string | null;
  collegeId?: string | null;
  duration?: number;
  durationUnit?: string;
  totalSemesters?: number | null;
  eligibilityCriteria?: string | null;
  description?: string | null;
  fees?: number | null;
  isActive?: boolean;
}

export interface CourseFilterQuery {
  search?: string;
  level?: CourseLevel;
  category?: string;
  collegeId?: string;
  universityId?: string;
  isActive?: boolean;
  includeDeleted?: boolean;
  page?: number;
  limit?: number;
}

export interface MapUniversityCourseDto {
  universityId: string;
  fees: number;
  duration?: number | null;
  durationUnit?: string | null;
  eligibilityCriteria?: string | null;
  isActive?: boolean;
}

export interface MapCollegeCourseDto {
  collegeId: string;
  fees: number;
  duration?: number | null;
  durationUnit?: string | null;
  eligibilityCriteria?: string | null;
  isActive?: boolean;
}
