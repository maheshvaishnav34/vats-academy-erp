// ============================================================
//  src/modules/auth/auth.service.ts
//  Business logic and security rules for Authentication.
// ============================================================

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { authRepository } from './auth.repository';
import { prisma } from '../../config/database';
import {
  RegisterInput,
  LoginInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  ChangePasswordInput,
  UpdateProfileInput,
  AuthResponseData,
  AuthTokens,
  SanitizedUser,
  ClientMetadata,
} from './auth.types';
import { TokenService } from '../../services/token.service';
import { emailService } from '../../services/email.service';
import { ApiError } from '../../utils/ApiError';
import { APP_CONFIG } from '../../config/app.config';
import { logger } from '../../utils/logger';

export class AuthService {
  /**
   * Cryptographically hash a token with SHA-256 for secure DB storage.
   */
  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  /**
   * Remove sensitive fields (passwordHash, etc.) before returning user data.
   */
  private sanitizeUser(user: any): SanitizedUser {
    return {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone ?? null,
      roleId: user.roleId ?? null,
      branchId: user.branchId ?? null,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      lastLoginAt: user.lastLoginAt ?? null,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      role: user.role
        ? {
            id: user.role.id,
            name: user.role.name,
            slug: user.role.slug,
          }
        : null,
      branch: user.branch
        ? {
            id: user.branch.id,
            name: user.branch.name,
            code: user.branch.code,
          }
        : null,
    };
  }

  /**
   * Generate an Access Token (JWT) and a cryptographically secure Refresh Token.
   */
  private async issueTokens(
    user: any,
    metadata?: ClientMetadata,
  ): Promise<AuthTokens> {
    // 1. Issue short-lived JWT access token
    const accessToken = TokenService.signAccessToken({
      sub: user.id,
      email: user.email,
      roleId: user.roleId ?? 'unassigned',
      branchId: user.branchId ?? undefined,
    });

    // 2. Issue cryptographically secure random refresh token (opaque string)
    const rawRefreshToken = crypto.randomBytes(40).toString('hex');
    const tokenHash = this.hashToken(rawRefreshToken);

    // 3. Calculate expiration date (default 7 days)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // 4. Store hashed refresh token in database
    await authRepository.createRefreshToken({
      tokenHash,
      userId: user.id,
      expiresAt,
      userAgent: metadata?.userAgent,
      ipAddress: metadata?.ipAddress,
    });

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      tokenType: 'Bearer',
      expiresIn: APP_CONFIG.JWT.ACCESS_EXPIRES_IN,
    };
  }

  /**
   * 1. Register a new user account.
   */
  async register(
    input: RegisterInput,
    metadata?: ClientMetadata,
  ): Promise<AuthResponseData> {
    // Check if email already exists
    const existingEmail = await authRepository.findUserByEmail(input.email);
    if (existingEmail) {
      throw ApiError.conflict('An account with this email address already exists');
    }

    // Check if phone already exists (if provided)
    if (input.phone) {
      const existingPhone = await authRepository.findUserByPhone(input.phone);
      if (existingPhone) {
        throw ApiError.conflict('An account with this phone number already exists');
      }
    }

    // Hash password with bcrypt
    const passwordHash = await bcrypt.hash(input.password, APP_CONFIG.BCRYPT_ROUNDS);

    // Assign default role (e.g. 'student') if available
    const defaultRole = await authRepository.findDefaultRole();

    // Create user in DB
    const user = await authRepository.createUser({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email.toLowerCase(),
      phone: input.phone || null,
      passwordHash,
      role: defaultRole ? { connect: { id: defaultRole.id } } : undefined,
    });

    // Issue initial tokens
    const tokens = await this.issueTokens(user, metadata);

    logger.info(`User registered successfully: ${user.email} (ID: ${user.id})`);

    const rolePerms = user.roleId
      ? await prisma.rolePermission.findMany({
          where: { roleId: user.roleId },
          include: { permission: true },
        })
      : [];
    const permissions = rolePerms.map((rp) => rp.permission.slug);

    return {
      user: this.sanitizeUser(user),
      tokens,
      permissions,
    };
  }

  /**
   * 2. Authenticate user using email or mobile and password.
   */
  async login(
    input: LoginInput,
    metadata?: ClientMetadata,
  ): Promise<AuthResponseData> {
    // Find user by email or mobile number
    const user = await authRepository.findUserByIdentifier(input.identifier);

    // Constant-time check / generic message to prevent user enumeration
    if (!user || user.deletedAt) {
      throw ApiError.unauthorized('Invalid email/mobile or password');
    }

    // Verify account active status
    if (!user.isActive) {
      throw ApiError.forbidden(
        'Your account has been deactivated. Please contact the administrator.',
      );
    }

    // Compare password with stored hash
    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw ApiError.unauthorized('Invalid email/mobile or password');
    }

    // Update last login timestamp asynchronously
    await authRepository.updateLastLogin(user.id);

    // Issue tokens
    const tokens = await this.issueTokens(user, metadata);

    logger.info(`User logged in: ${user.email} (ID: ${user.id})`);

    const rolePerms = user.roleId
      ? await prisma.rolePermission.findMany({
          where: { roleId: user.roleId },
          include: { permission: true },
        })
      : [];
    const permissions = rolePerms.map((rp) => rp.permission.slug);

    return {
      user: this.sanitizeUser(user),
      tokens,
      permissions,
    };
  }

  /**
   * 3. Refresh access token with Refresh Token Rotation and Reuse Detection.
   */
  async refreshToken(
    rawRefreshToken: string,
    metadata?: ClientMetadata,
  ): Promise<AuthTokens> {
    const tokenHash = this.hashToken(rawRefreshToken);
    const tokenRecord = await authRepository.findRefreshTokenByHash(tokenHash);

    if (!tokenRecord) {
      throw ApiError.unauthorized('Invalid refresh token');
    }

    const { user } = tokenRecord;

    // Detect refresh token reuse (Replay attack detection)
    if (tokenRecord.isRevoked) {
      logger.warn(
        `🚨 Security Alert: Revoked refresh token reused for user ${user.id}! Revoking all sessions.`,
      );
      // Invalidate all sessions for this user to protect the account
      await authRepository.revokeAllUserRefreshTokens(user.id);
      throw ApiError.unauthorized(
        'Refresh token has been revoked. Re-authentication required on all devices.',
      );
    }

    // Check expiration
    if (new Date() > tokenRecord.expiresAt) {
      await authRepository.revokeRefreshToken(tokenHash);
      throw ApiError.unauthorized('Refresh token has expired. Please log in again.');
    }

    // Check user active status
    if (!user.isActive || user.deletedAt) {
      throw ApiError.forbidden('User account is inactive or disabled');
    }

    // ─── ROTATION ──────────────────────────────────────────
    // 1. Generate new refresh token
    const newRawRefreshToken = crypto.randomBytes(40).toString('hex');
    const newTokenHash = this.hashToken(newRawRefreshToken);

    const newExpiresAt = new Date();
    newExpiresAt.setDate(newExpiresAt.getDate() + 7);

    // 2. Revoke current token and link it to the new token
    await authRepository.revokeRefreshToken(tokenHash, newTokenHash);

    // 3. Store new refresh token
    await authRepository.createRefreshToken({
      tokenHash: newTokenHash,
      userId: user.id,
      expiresAt: newExpiresAt,
      userAgent: metadata?.userAgent,
      ipAddress: metadata?.ipAddress,
    });

    // 4. Generate new JWT access token
    const accessToken = TokenService.signAccessToken({
      sub: user.id,
      email: user.email,
      roleId: user.roleId ?? 'unassigned',
      branchId: user.branchId ?? undefined,
    });

    return {
      accessToken,
      refreshToken: newRawRefreshToken,
      tokenType: 'Bearer',
      expiresIn: APP_CONFIG.JWT.ACCESS_EXPIRES_IN,
    };
  }

  /**
   * 4. Secure Logout — revokes refresh token session.
   */
  async logout(rawRefreshToken?: string, userId?: string): Promise<void> {
    if (rawRefreshToken) {
      const tokenHash = this.hashToken(rawRefreshToken);
      await authRepository.revokeRefreshToken(tokenHash);
    } else if (userId) {
      await authRepository.revokeAllUserRefreshTokens(userId);
    }
  }

  /**
   * 5. Initiate Forgot Password flow — sends reset token/email.
   */
  async forgotPassword(input: ForgotPasswordInput): Promise<{ message: string; devResetToken?: string }> {
    const user = await authRepository.findUserByEmail(input.email);

    // Return generic message even if user does not exist (prevents enumeration)
    if (!user || !user.isActive || user.deletedAt) {
      return {
        message: 'If this email is registered, instructions to reset your password have been sent.',
      };
    }

    // Invalidate existing active reset tokens for this user
    await authRepository.invalidateUserResetTokens(user.id);

    // Generate random 32-byte hex token
    const rawResetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(rawResetToken);

    // 1 hour expiry
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    // Save token hash to database
    await authRepository.createPasswordResetToken({
      tokenHash,
      userId: user.id,
      expiresAt,
    });

    // Send reset email (or log in dev)
    const resetUrl = `${APP_CONFIG.ALLOWED_ORIGINS[0]}/reset-password?token=${rawResetToken}`;
    try {
      await emailService.send({
        to: user.email,
        subject: 'Password Reset Request – Vats Academy',
        html: `
          <h2>Password Reset Request</h2>
          <p>Hello ${user.firstName},</p>
          <p>You requested to reset your password. Click the link below or use the token to reset your password. This link expires in 1 hour.</p>
          <p><a href="${resetUrl}">Reset Password</a></p>
          <p>Or use this token: <strong>${rawResetToken}</strong></p>
          <p>If you did not request this, please ignore this email.</p>
        `,
      });
    } catch (err) {
      logger.warn(`Could not send reset email to ${user.email}: ${(err as Error).message}`);
    }

    const response: { message: string; devResetToken?: string } = {
      message: 'If this email is registered, instructions to reset your password have been sent.',
    };

    // Include token in dev environment for automated API test workflows
    if (APP_CONFIG.IS_DEVELOPMENT || APP_CONFIG.IS_TEST) {
      response.devResetToken = rawResetToken;
    }

    return response;
  }

  /**
   * 6. Reset Password using token.
   */
  async resetPassword(input: ResetPasswordInput): Promise<{ message: string }> {
    const tokenHash = this.hashToken(input.token);
    const tokenRecord = await authRepository.findPasswordResetTokenByHash(tokenHash);

    if (!tokenRecord || tokenRecord.isUsed) {
      throw ApiError.badRequest('Invalid or expired password reset token');
    }

    if (new Date() > tokenRecord.expiresAt) {
      throw ApiError.badRequest('Password reset token has expired');
    }

    const newPasswordHash = await bcrypt.hash(input.newPassword, APP_CONFIG.BCRYPT_ROUNDS);

    // Update password, mark token used, and revoke all sessions in a transaction
    await authRepository.updatePasswordInTransaction(
      tokenRecord.userId,
      newPasswordHash,
      tokenRecord.id,
    );

    logger.info(`Password successfully reset for user ${tokenRecord.userId}`);

    return {
      message: 'Password has been reset successfully. Please log in with your new password.',
    };
  }

  /**
   * 7. Change Password for authenticated user.
   */
  async changePassword(
    userId: string,
    input: ChangePasswordInput,
  ): Promise<{ message: string }> {
    const user = await authRepository.findUserById(userId);
    if (!user) {
      throw ApiError.notFound('User not found');
    }

    // Verify current password
    const isCurrentValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!isCurrentValid) {
      throw ApiError.badRequest('Current password is incorrect');
    }

    // Prevent re-using the exact same password
    const isSamePassword = await bcrypt.compare(input.newPassword, user.passwordHash);
    if (isSamePassword) {
      throw ApiError.badRequest('New password cannot be the same as your current password');
    }

    const newPasswordHash = await bcrypt.hash(input.newPassword, APP_CONFIG.BCRYPT_ROUNDS);

    // Update password and revoke other sessions in transaction
    await authRepository.updatePasswordInTransaction(userId, newPasswordHash);

    logger.info(`Password changed for user ${userId}`);

    return {
      message: 'Password changed successfully. Please log in again with your new credentials.',
    };
  }

  /**
   * 8. Get current authenticated user profile.
   */
  async getProfile(userId: string): Promise<SanitizedUser> {
    const user = await authRepository.findUserById(userId);
    if (!user || user.deletedAt) {
      throw ApiError.notFound('User profile not found');
    }

    if (!user.isActive) {
      throw ApiError.forbidden('User account is deactivated');
    }

    return this.sanitizeUser(user);
  }

  /**
   * 9. Update user profile.
   */
  async updateProfile(
    userId: string,
    input: UpdateProfileInput,
  ): Promise<SanitizedUser> {
    const user = await authRepository.findUserById(userId);
    if (!user || user.deletedAt) {
      throw ApiError.notFound('User profile not found');
    }

    // If phone number is being changed, ensure it's not already in use by another user
    if (input.phone && input.phone !== user.phone) {
      const existing = await authRepository.findUserByPhone(input.phone);
      if (existing && existing.id !== userId) {
        throw ApiError.conflict('Phone number is already in use by another account');
      }
    }

    const updated = await authRepository.updateUser(userId, {
      firstName: input.firstName ?? undefined,
      lastName: input.lastName ?? undefined,
      phone: input.phone !== undefined ? input.phone : undefined,
    });

    return this.sanitizeUser(updated);
  }
}

export const authService = new AuthService();
