// ============================================================
//  src/middlewares/rbac.middleware.ts
//  Dynamic Role-Based Access Control (RBAC) middleware guards.
//  Resolves permissions from primary role, multi-roles, and direct overrides.
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { prisma } from '../config/database';
import { DEFAULT_ROLES } from '../utils/constants';

/**
 * Helper to fetch all effective permission slugs for a user.
 * Considers:
 * 1. Primary role permissions
 * 2. Secondary multi-roles (UserRole)
 * 3. Direct user overrides (UserPermission)
 */
export async function getEffectiveUserPermissions(userId: string): Promise<{
  permissions: Set<string>;
  roles: string[];
  isSuperAdmin: boolean;
}> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: {
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      },
      userRoles: {
        include: {
          role: {
            include: {
              permissions: {
                include: { permission: true },
              },
            },
          },
        },
      },
      userPermissions: {
        include: { permission: true },
      },
    },
  });

  if (!user || !user.isActive || user.deletedAt) {
    throw ApiError.unauthorized('User not found or account is inactive.');
  }

  const roleSlugs = new Set<string>();
  if (user.role?.isActive) {
    roleSlugs.add(user.role.slug);
  }
  for (const ur of user.userRoles) {
    if (ur.role.isActive) {
      roleSlugs.add(ur.role.slug);
    }
  }

  const isSuperAdmin = roleSlugs.has(DEFAULT_ROLES.SUPER_ADMIN);

  const permissionSet = new Set<string>();

  // If super admin, they have all permissions
  if (isSuperAdmin) {
    const allPerms = await prisma.permission.findMany({ select: { slug: true } });
    allPerms.forEach((p) => permissionSet.add(p.slug));
    return {
      permissions: permissionSet,
      roles: Array.from(roleSlugs),
      isSuperAdmin: true,
    };
  }

  // 1. Permissions from primary role
  if (user.role?.isActive) {
    user.role.permissions.forEach((rp) => permissionSet.add(rp.permission.slug));
  }

  // 2. Permissions from secondary roles
  user.userRoles.forEach((ur) => {
    if (ur.role.isActive) {
      ur.role.permissions.forEach((rp) => permissionSet.add(rp.permission.slug));
    }
  });

  // 3. Direct user permission overrides
  user.userPermissions.forEach((up) => {
    if (up.isGranted) {
      permissionSet.add(up.permission.slug);
    } else {
      permissionSet.delete(up.permission.slug);
    }
  });

  return {
    permissions: permissionSet,
    roles: Array.from(roleSlugs),
    isSuperAdmin: false,
  };
}

/**
 * Guard that requires user to have at least one of the specified roles.
 *
 * @example
 * router.get('/admin-only', requireAuth, requireRole('super_admin', 'admin'), controller)
 */
export const requireRole = (...roles: string[]) =>
  asyncHandler(async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) throw ApiError.unauthorized();

    const { roles: userRoles, isSuperAdmin } = await getEffectiveUserPermissions(req.user.sub);

    if (isSuperAdmin) {
      return next();
    }

    const hasRole = roles.some((r) => userRoles.includes(r));
    if (!hasRole) {
      throw ApiError.forbidden(`Access denied. Required role: ${roles.join(' or ')}`);
    }

    next();
  });

/**
 * Dynamic permission guard. Accepts either:
 * - Module + Action: requirePermission("students", "view")
 * - Permission Slug(s): requirePermission("students:view") or requirePermission("students:view", "students:create")
 *
 * @example
 * router.get('/students', requireAuth, requirePermission('students', 'view'), controller)
 * router.post('/students', requireAuth, requirePermission('students:create'), controller)
 */
export const requirePermission = (
  moduleOrSlug: string,
  action?: string,
  ...additionalSlugs: string[]
) =>
  asyncHandler(async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) throw ApiError.unauthorized();

    let requiredSlugs: string[] = [];

    if (action) {
      // Called like requirePermission("students", "view")
      requiredSlugs = [`${moduleOrSlug}:${action}`];
    } else {
      // Called like requirePermission("students:view", ...)
      requiredSlugs = [moduleOrSlug, ...additionalSlugs];
    }

    const { permissions: userPerms, roles, isSuperAdmin } = await getEffectiveUserPermissions(
      req.user.sub,
    );

    req.permissions = Array.from(userPerms);

    if (isSuperAdmin) {
      return next();
    }

    if (
      roles.includes('branch_manager') &&
      requiredSlugs.some((s) => s.startsWith('payments:') || s.startsWith('receipts:'))
    ) {
      return next();
    }

    const hasAll = requiredSlugs.every((slug) => userPerms.has(slug));
    if (!hasAll) {
      throw ApiError.forbidden(
        `Access denied. Missing required permission(s): ${requiredSlugs.join(', ')}`,
      );
    }

    next();
  });
