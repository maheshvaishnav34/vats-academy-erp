// ============================================================
//  src/modules/users/users.service.ts
//  Business logic and security enforcement for User Roles & Permissions.
// ============================================================

import bcrypt from 'bcryptjs';
import { usersRepository } from './users.repository';
import {
  AssignUserRolesDto,
  AssignUserBranchesDto,
  AssignUserPermissionsDto,
} from './users.types';
import { ApiError } from '../../utils/ApiError';
import { DEFAULT_ROLES } from '../../utils/constants';
import { prisma } from '../../config/database';
import { logger } from '../../utils/logger';

export class UsersService {
  /**
   * Get all assigned roles for a user.
   */
  async getUserRoles(userId: string) {
    const user = await usersRepository.findUserWithRoles(userId);
    if (!user || user.deletedAt) {
      throw ApiError.notFound('User not found.');
    }

    return {
      primaryRole: user.role,
      secondaryRoles: user.userRoles.map((ur) => ({
        id: ur.id,
        role: ur.role,
        branch: ur.branch,
        assignedAt: ur.assignedAt,
      })),
    };
  }

  /**
   * Assign or replace user roles with privilege escalation prevention.
   */
  async assignUserRoles(
    targetUserId: string,
    dto: AssignUserRolesDto,
    actorUserId: string,
  ) {
    const targetUser = await usersRepository.findUserWithRoles(targetUserId);
    if (!targetUser || targetUser.deletedAt) {
      throw ApiError.notFound('Target user not found.');
    }

    // Fetch actor's role to check permissions
    const actor = await prisma.user.findUnique({
      where: { id: actorUserId },
      include: { role: true },
    });

    const isActorSuperAdmin = actor?.role?.slug === DEFAULT_ROLES.SUPER_ADMIN;

    // Collect all role IDs being assigned
    const roleIdsToAssign = new Set<string>();
    if (dto.primaryRoleId) roleIdsToAssign.add(dto.primaryRoleId);
    dto.roles?.forEach((r) => roleIdsToAssign.add(r.roleId));

    if (roleIdsToAssign.size > 0) {
      const rolesInDb = await prisma.role.findMany({
        where: { id: { in: Array.from(roleIdsToAssign) } },
      });

      if (rolesInDb.length !== roleIdsToAssign.size) {
        throw ApiError.badRequest('One or more role IDs provided are invalid.');
      }

      // ── PRIVILEGE ESCALATION CHECKS ──
      const assigningSuperAdmin = rolesInDb.some((r) => r.slug === DEFAULT_ROLES.SUPER_ADMIN);
      if (assigningSuperAdmin && !isActorSuperAdmin) {
        throw ApiError.forbidden(
          'Privilege escalation denied: Only a Super Admin can grant or revoke the Super Admin role.',
        );
      }
    }

    // Prevent modifying own Super Admin role
    if (targetUserId === actorUserId && !isActorSuperAdmin && roleIdsToAssign.size > 0) {
      throw ApiError.forbidden('Self-privilege escalation denied: You cannot modify your own roles.');
    }

    const updated = await usersRepository.setUserRoles(
      targetUserId,
      dto.primaryRoleId,
      dto.roles,
    );

    logger.info(
      `User ${targetUserId} roles updated by actor ${actorUserId}. Primary role: ${dto.primaryRoleId}`,
    );

    return updated;
  }

  /**
   * Get all effective permissions for a user (Roles + Overrides).
   */
  async getUserPermissions(userId: string) {
    const user = await usersRepository.findUserWithRoles(userId);
    if (!user || user.deletedAt) {
      throw ApiError.notFound('User not found.');
    }

    const isSuperAdmin =
      user.role?.slug === DEFAULT_ROLES.SUPER_ADMIN ||
      user.userRoles.some((ur) => ur.role.slug === DEFAULT_ROLES.SUPER_ADMIN);

    if (isSuperAdmin) {
      const allPerms = await prisma.permission.findMany({
        orderBy: [{ module: 'asc' }, { action: 'asc' }],
      });
      return {
        isSuperAdmin: true,
        totalPermissions: allPerms.length,
        permissions: allPerms,
        grantedSlugs: allPerms.map((p) => p.slug),
      };
    }

    const permissionsMap = new Map<string, any>();

    // 1. Primary role
    if (user.role?.isActive) {
      user.role.permissions.forEach((rp) => {
        permissionsMap.set(rp.permission.slug, rp.permission);
      });
    }

    // 2. Secondary multi-roles
    user.userRoles.forEach((ur) => {
      if (ur.role.isActive) {
        ur.role.permissions.forEach((rp) => {
          permissionsMap.set(rp.permission.slug, rp.permission);
        });
      }
    });

    // 3. User direct overrides
    user.userPermissions.forEach((up) => {
      if (up.isGranted) {
        permissionsMap.set(up.permission.slug, up.permission);
      } else {
        permissionsMap.delete(up.permission.slug);
      }
    });

    const effectiveList = Array.from(permissionsMap.values());

    return {
      isSuperAdmin: false,
      totalPermissions: effectiveList.length,
      permissions: effectiveList,
      grantedSlugs: Array.from(permissionsMap.keys()),
    };
  }

  /**
   * Assign multiple branches to a user.
   */
  async assignUserBranches(
    targetUserId: string,
    dto: AssignUserBranchesDto,
    _actorUserId: string,
  ) {
    const targetUser = await usersRepository.findUserWithRoles(targetUserId);
    if (!targetUser || targetUser.deletedAt) {
      throw ApiError.notFound('User not found.');
    }

    // Verify all branch IDs exist
    if (dto.branchIds.length > 0) {
      const branches = await prisma.branch.findMany({
        where: { id: { in: dto.branchIds } },
      });
      if (branches.length !== dto.branchIds.length) {
        throw ApiError.badRequest('One or more branch IDs provided are invalid.');
      }
    }

    const updated = await usersRepository.setUserBranches(
      targetUserId,
      dto.branchIds,
      dto.primaryBranchId,
    );

    return updated;
  }

  /**
   * Assign direct permission overrides to a user.
   */
  async assignUserPermissions(
    targetUserId: string,
    dto: AssignUserPermissionsDto,
    _actorUserId: string,
  ) {
    const targetUser = await usersRepository.findUserWithRoles(targetUserId);
    if (!targetUser || targetUser.deletedAt) {
      throw ApiError.notFound('User not found.');
    }

    const permIds = dto.permissions.map((p) => p.permissionId);
    if (permIds.length > 0) {
      const perms = await prisma.permission.findMany({
        where: { id: { in: permIds } },
      });
      if (perms.length !== permIds.length) {
        throw ApiError.badRequest('One or more permission IDs are invalid.');
      }
    }

    const result = await usersRepository.setUserPermissionOverrides(
      targetUserId,
      dto.permissions,
    );

    return result;
  }

  /**
   * Get all branches assigned to a user including primary branch.
   */
  async getUserBranches(userId: string) {
    const user = await usersRepository.findUserWithRoles(userId);
    if (!user || user.deletedAt) {
      throw ApiError.notFound('User not found.');
    }
    return {
      userId: user.id,
      primaryBranch: user.branch,
      branches: user.userBranches.map((ub) => ({
        ...ub.branch,
        isPrimary: ub.isPrimary,
        assignedAt: ub.assignedAt,
      })),
    };
  }

  /**
   * List staff users with role and branch details.
   */
  async listUsers(filters: {
    search?: string;
    roleId?: string;
    branchId?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filters.limit) || 20));
    const skip = (page - 1) * limit;

    const where: any = {
      deletedAt: null,
      ...(filters.roleId ? { roleId: filters.roleId } : {}),
      ...(filters.branchId
        ? {
            OR: [
              { branchId: filters.branchId },
              { userBranches: { some: { branchId: filters.branchId } } },
            ],
          }
        : {}),
      ...(filters.isActive !== undefined ? { isActive: filters.isActive } : {}),
      ...(filters.search
        ? {
            OR: [
              { firstName: { contains: filters.search } },
              { lastName: { contains: filters.search } },
              { email: { contains: filters.search } },
              { phone: { contains: filters.search } },
            ],
          }
        : {}),
    };

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          isActive: true,
          roleId: true,
          branchId: true,
          createdAt: true,
          role: { select: { id: true, name: true, slug: true } },
          branch: { select: { id: true, name: true, code: true } },
          userBranches: {
            include: { branch: { select: { id: true, name: true, code: true } } },
          },
        },
      }),
    ]);

    return {
      items: users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
    };
  }

  /**
   * Create a new Staff / Counsellor / Manager user and assign role + branch.
   */
  async createStaffUser(
    dto: {
      firstName: string;
      lastName: string;
      email: string;
      phone?: string | null;
      password: string;
      roleId: string;
      branchId: string;
      isActive?: boolean;
    },
    actorUserId: string,
  ) {
    const emailNormalized = dto.email.trim().toLowerCase();
    const existingEmail = await prisma.user.findUnique({ where: { email: emailNormalized } });
    if (existingEmail) {
      throw ApiError.conflict('A user with this email already exists.');
    }

    const cleanPhone = dto.phone?.trim() || null;
    if (cleanPhone) {
      const existingPhone = await prisma.user.findUnique({ where: { phone: cleanPhone } });
      if (existingPhone) {
        throw ApiError.conflict('A user with this mobile number already exists.');
      }
    }

    const [role, branch, actor] = await Promise.all([
      prisma.role.findUnique({ where: { id: dto.roleId } }),
      prisma.branch.findFirst({ where: { id: dto.branchId, deletedAt: null } }),
      usersRepository.findUserWithRoles(actorUserId),
    ]);

    if (!role) throw ApiError.badRequest('Selected role does not exist.');
    if (!branch) throw ApiError.badRequest('Selected branch does not exist.');
    if (role.slug === DEFAULT_ROLES.SUPER_ADMIN && actor?.role?.slug !== DEFAULT_ROLES.SUPER_ADMIN) {
      throw ApiError.forbidden('Only Super Admin can create a Super Admin user.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          firstName: dto.firstName.trim(),
          lastName: dto.lastName.trim(),
          email: emailNormalized,
          phone: cleanPhone,
          passwordHash,
          roleId: role.id,
          branchId: branch.id,
          isActive: dto.isActive ?? true,
          isEmailVerified: true,
          notes: (dto as any).notes ?? null,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
          isActive: true,
          roleId: true,
          branchId: true,
          createdAt: true,
          role: { select: { id: true, name: true, slug: true } },
          branch: { select: { id: true, name: true, code: true } },
        },
      });

      await tx.userRole.create({
        data: { userId: user.id, roleId: role.id, branchId: branch.id },
      });

      await tx.userBranch.create({
        data: { userId: user.id, branchId: branch.id, isPrimary: true },
      });

      return user;
    });

    return created;
  }

  /**
   * Toggle user active status.
   */
  async updateUserStatus(userId: string, isActive: boolean, actorUserId: string) {
    if (userId === actorUserId && !isActive) {
      throw ApiError.badRequest('You cannot deactivate your own account.');
    }
    const user = await usersRepository.findUserWithRoles(userId);
    if (!user || user.deletedAt) {
      throw ApiError.notFound('User not found.');
    }
    if (user.role?.slug === DEFAULT_ROLES.SUPER_ADMIN && !isActive) {
      throw ApiError.forbidden('Super Admin account cannot be deactivated.');
    }
    return prisma.user.update({
      where: { id: userId },
      data: { isActive },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        isActive: true,
      },
    });
  }
}

export const usersService = new UsersService();
