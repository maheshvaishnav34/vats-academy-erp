// ============================================================
//  src/modules/auth/auth.types.ts
//  TypeScript interfaces and DTOs for the Auth module.
// ============================================================

export interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
}

export interface LoginInput {
  identifier: string; // email or mobile number
  password: string;
}

export interface RefreshTokenInput {
  refreshToken: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  newPassword: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: string;
}

export interface SanitizedUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  roleId: string | null;
  branchId: string | null;
  isActive: boolean;
  isEmailVerified: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  role?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  branch?: {
    id: string;
    name: string;
    code: string;
  } | null;
}

export interface AuthResponseData {
  user: SanitizedUser;
  tokens: AuthTokens;
  permissions?: string[];
}

export interface ClientMetadata {
  userAgent?: string;
  ipAddress?: string;
}

export interface SessionInfo {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: Date;
  expiresAt: Date;
  isRevoked: boolean;
}
