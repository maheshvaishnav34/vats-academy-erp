// ============================================================
//  src/modules/universities/universities.types.ts
//  TypeScript interface definitions for the University module.
// ============================================================

export type UniversityType =
  | 'central'
  | 'state'
  | 'deemed'
  | 'private'
  | 'autonomous';

export const UNIVERSITY_TYPES: UniversityType[] = [
  'central',
  'state',
  'deemed',
  'private',
  'autonomous',
];

export interface CreateUniversityDto {
  name: string;
  code: string;
  type?: UniversityType;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  logo?: string | null;
  image?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accreditation?: Record<string, unknown> | null;
  affiliationDetails?: string | null;
  about?: string | null;
  isActive?: boolean;
}

export interface UpdateUniversityDto {
  name?: string;
  code?: string;
  type?: UniversityType;
  email?: string | null;
  phone?: string | null;
  website?: string | null;
  logo?: string | null;
  image?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accreditation?: Record<string, unknown> | null;
  affiliationDetails?: string | null;
  about?: string | null;
  isActive?: boolean;
}

export interface UniversityFilterQuery {
  search?: string;
  type?: UniversityType;
  state?: string;
  city?: string;
  country?: string;
  isActive?: boolean;
  includeDeleted?: boolean;
  page?: number;
  limit?: number;
}
