// ============================================================
//  src/modules/colleges/colleges.types.ts
//  TypeScript interface definitions for the College module.
// ============================================================

export type CollegeType = 'affiliated' | 'autonomous' | 'constituent';

export const COLLEGE_TYPES: CollegeType[] = ['affiliated', 'autonomous', 'constituent'];

export interface CreateCollegeDto {
  name: string;
  code: string;
  universityId: string;
  collegeType?: CollegeType;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string;
  pincode?: string | null;
  isActive?: boolean;
}

export interface UpdateCollegeDto {
  name?: string;
  code?: string;
  universityId?: string;
  collegeType?: CollegeType;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string;
  pincode?: string | null;
  isActive?: boolean;
}

export interface CollegeFilterQuery {
  search?: string;
  universityId?: string;
  collegeType?: CollegeType;
  state?: string;
  city?: string;
  country?: string;
  isActive?: boolean;
  includeDeleted?: boolean;
  page?: number;
  limit?: number;
}
