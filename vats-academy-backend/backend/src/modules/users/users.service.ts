// ============================================================
//  src/modules/users/users.service.ts
//  Business logic and security enforcement for User Roles & Permissions.
// ============================================================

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
}

export const usersService = new UsersService();
