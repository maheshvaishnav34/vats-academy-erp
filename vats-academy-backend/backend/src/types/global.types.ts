// ============================================================
//  src/types/global.types.ts
//  Shared interfaces, enums and utility types used
//  across multiple modules. Keep this file lean.
// ============================================================

/* ─── Generic ID type ────────────────────────────────── */
export type ID = string; // UUIDs or CUID2

/* ─── Timestamps added by Prisma ─────────────────────── */
export interface Timestamps {
  createdAt: Date;
  updatedAt: Date;
}

/* ─── Soft-delete mixin ───────────────────────────────── */
export interface SoftDelete {
  deletedAt: Date | null;
}

/* ─── Generic paginated list ─────────────────────────── */
export interface PaginatedResult<T> {
  data: T[];
  total: number;
}

/* ─── Sort direction ─────────────────────────────────── */
export type SortOrder = 'asc' | 'desc';

/* ─── Generic filter query ───────────────────────────── */
export interface BaseFilter {
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: SortOrder;
  branchId?: string;
}

/* ─── Gender enum ────────────────────────────────────── */
export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
  PREFER_NOT_TO_SAY = 'prefer_not_to_say',
}

/* ─── Status enum (generic) ──────────────────────────── */
export enum ActiveStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  SUSPENDED = 'suspended',
}

/* ─── Notification channels ──────────────────────────── */
export enum NotificationChannel {
  EMAIL = 'email',
  SMS = 'sms',
  IN_APP = 'in_app',
  WHATSAPP = 'whatsapp',
}

/* ─── Environment shortcut ───────────────────────────── */
export type NodeEnv = 'development' | 'production' | 'test';
