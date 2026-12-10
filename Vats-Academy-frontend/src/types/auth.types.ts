export type RoleSlug =
  | 'super_admin'
  | 'admin'
  | 'branch_manager'
  | 'counsellor'
  | 'admission_executive'
  | 'accountant'
  | 'faculty'
  | 'student';

export interface Role {
  id: string;
  name: string;
  slug: RoleSlug | string;
  description?: string | null;
  isSystem?: boolean;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  phone?: string | null;
  email?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  mapUrl?: string | null;
  managerId?: string | null;
  manager?: {
    id: string;
    firstName: string;
    lastName?: string | null;
    email: string;
    phone?: string | null;
  } | null;
  isActive?: boolean;
  _count?: {
    users?: number;
    students?: number;
    leads?: number;
    userBranches?: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface SanitizedUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  roleId?: string | null;
  branchId?: string | null;
  isActive: boolean;
  isEmailVerified: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt: string;
  role?: Role | null;
  branch?: Branch | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
}

export interface AuthResponseData {
  user: SanitizedUser;
  tokens: AuthTokens;
}

export type PermissionSlug =
  | 'dashboard:view' | 'dashboard:export'
  | 'users:view' | 'users:create' | 'users:edit' | 'users:delete' | 'users:assign'
  | 'roles:view' | 'roles:create' | 'roles:edit' | 'roles:delete' | 'roles:assign'
  | 'permissions:view' | 'permissions:create' | 'permissions:edit' | 'permissions:delete' | 'permissions:assign'
  | 'branches:view' | 'branches:create' | 'branches:edit' | 'branches:delete' | 'branches:assign' | 'branches:approve'
  | 'students:view' | 'students:create' | 'students:edit' | 'students:delete' | 'students:export' | 'students:assign' | 'students:transfer' | 'students:status' | 'students:restore'
  | 'leads:view' | 'leads:create' | 'leads:edit' | 'leads:delete' | 'leads:assign' | 'leads:export'
  | 'admissions:view' | 'admissions:create' | 'admissions:edit' | 'admissions:delete' | 'admissions:approve' | 'admissions:reject' | 'admissions:export'
  | 'counselling:view' | 'counselling:create' | 'counselling:edit' | 'counselling:delete' | 'counselling:assign'
  | 'universities:view' | 'universities:create' | 'universities:edit' | 'universities:delete'
  | 'colleges:view' | 'colleges:create' | 'colleges:edit' | 'colleges:delete'
  | 'courses:view' | 'courses:create' | 'courses:edit' | 'courses:delete'
  | 'academic-sessions:view' | 'academic-sessions:create' | 'academic-sessions:edit' | 'academic-sessions:delete'
  | 'intakes:view' | 'intakes:create' | 'intakes:edit' | 'intakes:delete'
  | 'fee-structures:view' | 'fee-structures:create' | 'fee-structures:edit' | 'fee-structures:delete'
  | 'scholarships:view' | 'scholarships:create' | 'scholarships:edit' | 'scholarships:delete' | 'scholarships:approve' | 'scholarships:reject'
  | 'payments:view' | 'payments:create' | 'payments:edit' | 'payments:delete' | 'payments:export' | 'payments:refund'
  | 'receipts:view' | 'receipts:create' | 'receipts:export'
  | 'refunds:view' | 'refunds:create' | 'refunds:approve' | 'refunds:reject' | 'refunds:refund'
  | 'reports:view' | 'reports:export'
  | 'notifications:view' | 'notifications:create' | 'notifications:delete'
  | string;
