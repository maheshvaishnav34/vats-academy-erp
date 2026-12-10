// ============================================================
//  src/modules/users/users.repository.ts
//  Database operations for User RBAC assignments using Prisma.
// ============================================================

import { prisma } from '../../config/database';
import { RoleAssignmentItem, PermissionOverrideItem } from './users.types';

export class UsersRepository {
  /**
   * Find user by ID with roles and branches.
   */
  async findUserWithRoles(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            permissions: { include: { permission: true } },
          },
        },
        branch: true,
        userRoles: {
          include: {
            role: {
              include: {
                permissions: { include: { permission: true } },
              },
            },
            branch: true,
          },
        },
        userBranches: {
          include: { branch: true },
        },
        userPermissions: {
          include: { permission: true },
        },
      },
    });
  }

  /**
   * Set primary role and multi-roles for user in a database transaction.
   */
  async setUserRoles(
    userId: string,
    primaryRoleId?: string,
    secondaryRoles?: RoleAssignmentItem[],
  ) {
    return prisma.$transaction(async (tx) => {
      // 1. Update primary role if provided
      if (primaryRoleId !== undefined) {
        await tx.user.update({
          where: { id: userId },
          data: { roleId: primaryRoleId || null },
        });
      }

      // 2. Replace secondary userRoles if provided
      if (secondaryRoles !== undefined) {
        await tx.userRole.deleteMany({
          where: { userId },
        });

        if (secondaryRoles.length > 0) {
          await tx.userRole.createMany({
            data: secondaryRoles.map((r) => ({
              userId,
              roleId: r.roleId,
              branchId: r.branchId || null,
            })),
          });
        }
      }

      // 3. Return updated user
      return tx.user.findUnique({
        where: { id: userId },
        include: {
          role: true,
          userRoles: { include: { role: true, branch: true } },
        },
      });
    });
  }

  /**
   * Assign multiple branches to a user in a database transaction.
   */
  async setUserBranches(
    userId: string,
    branchIds: string[],
    primaryBranchId?: string,
  ) {
    return prisma.$transaction(async (tx) => {
      if (primaryBranchId) {
        await tx.user.update({
          where: { id: userId },
          data: { branchId: primaryBranchId },
        });
      }

      await tx.userBranch.deleteMany({
        where: { userId },
      });

      if (branchIds.length > 0) {
        await tx.userBranch.createMany({
          data: branchIds.map((bId) => ({
            userId,
            branchId: bId,
            isPrimary: bId === primaryBranchId,
          })),
        });
      }

      return tx.user.findUnique({
        where: { id: userId },
        include: {
          branch: true,
          userBranches: { include: { branch: true } },
        },
      });
    });
  }

  /**
   * Set direct user permission overrides in a transaction.
   */
  async setUserPermissionOverrides(
    userId: string,
    overrides: PermissionOverrideItem[],
  ) {
    return prisma.$transaction(async (tx) => {
      await tx.userPermission.deleteMany({
        where: { userId },
      });

      if (overrides.length > 0) {
        await tx.userPermission.createMany({
          data: overrides.map((o) => ({
            userId,
            permissionId: o.permissionId,
            isGranted: o.isGranted,
          })),
        });
      }

      return tx.userPermission.findMany({
        where: { userId },
        include: { permission: true },
      });
    });
  }
}

export const usersRepository = new UsersRepository();
