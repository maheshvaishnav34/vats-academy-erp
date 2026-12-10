// ============================================================
//  src/modules/auth/auth.repository.ts
//  Database operations for the Auth module using Prisma ORM.
// ============================================================

import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';

export class AuthRepository {
  /**
   * Find a user by email address.
   */
  async findUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        role: true,
        branch: true,
      },
    });
  }

  /**
   * Find a user by phone/mobile number.
   */
  async findUserByPhone(phone: string) {
    return prisma.user.findFirst({
      where: { phone },
      include: {
        role: true,
        branch: true,
      },
    });
  }

  /**
   * Find a user by identifier (either email or phone).
   */
  async findUserByIdentifier(identifier: string) {
    const isEmail = identifier.includes('@');
    if (isEmail) {
      return this.findUserByEmail(identifier);
    }
    return this.findUserByPhone(identifier);
  }

  /**
   * Find a user by primary key ID.
   */
  async findUserById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      include: {
        role: true,
        branch: true,
      },
    });
  }

  /**
   * Find the default student or general user role for registration.
   */
  async findDefaultRole() {
    return prisma.role.findFirst({
      where: {
        slug: { in: ['student', 'user'] },
      },
    });
  }

  /**
   * Create a new user record.
   */
  async createUser(data: Prisma.UserCreateInput) {
    return prisma.user.create({
      data,
      include: {
        role: true,
        branch: true,
      },
    });
  }

  /**
   * Update user profile information.
   */
  async updateUser(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({
      where: { id },
      data,
      include: {
        role: true,
        branch: true,
      },
    });
  }

  /**
   * Update user's last login timestamp.
   */
  async updateLastLogin(id: string) {
    return prisma.user.update({
      where: { id },
      data: { lastLoginAt: new Date() },
    });
  }

  /**
   * Store a hashed refresh token.
   */
  async createRefreshToken(data: {
    tokenHash: string;
    userId: string;
    expiresAt: Date;
    userAgent?: string;
    ipAddress?: string;
  }) {
    return prisma.refreshToken.create({
      data: {
        tokenHash: data.tokenHash,
        userId: data.userId,
        expiresAt: data.expiresAt,
        userAgent: data.userAgent ?? null,
        ipAddress: data.ipAddress ?? null,
      },
    });
  }

  /**
   * Find a refresh token by its SHA-256 hash.
   */
  async findRefreshTokenByHash(tokenHash: string) {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            role: true,
            branch: true,
          },
        },
      },
    });
  }

  /**
   * Revoke a single refresh token (and optionally set replacedByTokenHash).
   */
  async revokeRefreshToken(tokenHash: string, replacedByTokenHash?: string) {
    return prisma.refreshToken.update({
      where: { tokenHash },
      data: {
        isRevoked: true,
        replacedByTokenHash: replacedByTokenHash ?? null,
      },
    });
  }

  /**
   * Revoke all refresh tokens for a user (e.g. security reset, password change).
   */
  async revokeAllUserRefreshTokens(userId: string) {
    return prisma.refreshToken.updateMany({
      where: { userId, isRevoked: false },
      data: { isRevoked: true },
    });
  }

  /**
   * Create a password reset token record.
   */
  async createPasswordResetToken(data: {
    tokenHash: string;
    userId: string;
    expiresAt: Date;
  }) {
    return prisma.passwordResetToken.create({
      data,
    });
  }

  /**
   * Find a valid, unused password reset token by its SHA-256 hash.
   */
  async findPasswordResetTokenByHash(tokenHash: string) {
    return prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      include: {
        user: true,
      },
    });
  }

  /**
   * Mark a password reset token as used.
   */
  async markPasswordResetTokenUsed(id: string) {
    return prisma.passwordResetToken.update({
      where: { id },
      data: { isUsed: true },
    });
  }

  /**
   * Invalidate all previous unused password reset tokens for a user.
   */
  async invalidateUserResetTokens(userId: string) {
    return prisma.passwordResetToken.updateMany({
      where: { userId, isUsed: false },
      data: { isUsed: true },
    });
  }

  /**
   * Update user password and invalidate all tokens in a database transaction.
   */
  async updatePasswordInTransaction(
    userId: string,
    passwordHash: string,
    resetTokenId?: string,
  ) {
    return prisma.$transaction(async (tx) => {
      // 1. Update user password
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: { passwordHash },
      });

      // 2. Mark reset token as used if supplied
      if (resetTokenId) {
        await tx.passwordResetToken.update({
          where: { id: resetTokenId },
          data: { isUsed: true },
        });
      }

      // 3. Invalidate all active refresh tokens to force re-login on all devices
      await tx.refreshToken.updateMany({
        where: { userId, isRevoked: false },
        data: { isRevoked: true },
      });

      return updatedUser;
    });
  }
}

export const authRepository = new AuthRepository();
