// ============================================================
//  src/utils/constants.ts
//  Global application-level constants (non-env, non-config).
// ============================================================

/* ─── HTTP Status Codes ───────────────────────────────── */
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

/* ─── Token Types ─────────────────────────────────────── */
export const TOKEN_TYPE = {
  ACCESS: 'access',
  REFRESH: 'refresh',
  RESET_PASSWORD: 'reset_password',
  EMAIL_VERIFY: 'email_verify',
} as const;

/* ─── Default Roles ───────────────────────────────────── */
export const DEFAULT_ROLES = {
  SUPER_ADMIN: 'super_admin',
  BRANCH_ADMIN: 'branch_admin',
  COUNSELLOR: 'counsellor',
  RECEPTIONIST: 'receptionist',
  ACCOUNTANT: 'accountant',
  STUDENT: 'student',
} as const;

/* ─── Audit Actions ───────────────────────────────────── */
export const AUDIT_ACTION = {
  CREATE: 'CREATE',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  EXPORT: 'EXPORT',
  IMPORT: 'IMPORT',
} as const;

/* ─── Lead Status ─────────────────────────────────────── */
export const LEAD_STATUS = {
  NEW: 'new',
  CONTACTED: 'contacted',
  INTERESTED: 'interested',
  NOT_INTERESTED: 'not_interested',
  ENROLLED: 'enrolled',
  LOST: 'lost',
} as const;

/* ─── Admission Status ────────────────────────────────── */
export const ADMISSION_STATUS = {
  INQUIRY: 'inquiry',
  DOCUMENT_PENDING: 'document_pending',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  ENROLLED: 'enrolled',
  WITHDRAWN: 'withdrawn',
} as const;

/* ─── Payment Status ──────────────────────────────────── */
export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PARTIAL: 'partial',
  PAID: 'paid',
  OVERDUE: 'overdue',
  REFUNDED: 'refunded',
  CANCELLED: 'cancelled',
} as const;

/* ─── Document Status ─────────────────────────────────── */
export const DOCUMENT_STATUS = {
  PENDING: 'pending',
  UPLOADED: 'uploaded',
  VERIFIED: 'verified',
  REJECTED: 'rejected',
} as const;
