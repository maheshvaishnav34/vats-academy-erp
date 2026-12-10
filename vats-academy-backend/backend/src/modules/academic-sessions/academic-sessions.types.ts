// ============================================================
//  src/modules/academic-sessions/academic-sessions.types.ts
//  TypeScript interface definitions for the Academic Session module.
// ============================================================

export interface CreateAcademicSessionDto {
  name: string;
  code: string;
  year: number;
  startDate: string | Date;
  endDate: string | Date;
  isActive?: boolean;
}

export interface UpdateAcademicSessionDto {
  name?: string;
  code?: string;
  year?: number;
  startDate?: string | Date;
  endDate?: string | Date;
  isActive?: boolean;
}

export interface AcademicSessionFilterQuery {
  search?: string;
  year?: number;
  isActive?: boolean;
  includeDeleted?: boolean;
  page?: number;
  limit?: number;
}
