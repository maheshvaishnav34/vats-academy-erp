// ============================================================
//  src/middlewares/branch.middleware.ts
//  Multi-branch data isolation guard and security checks.
//  Prevents IDOR and cross-branch data access.
// ============================================================

import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { prisma } from '../config/database';
import { DEFAULT_ROLES } from '../utils/constants';

/**
 * Returns all branch IDs accessible to a user.
 * - Super Admin: null (represents ALL branches)
 * - Other users: array of authorized branch IDs (primary branch + user_branches)
 */
export async function getUserAuthorizedBranches(userId: string): Promise<string[] | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      role: true,
      userRoles: { include: { role: true } },
      userBranches: true,
    },
  });

  if (!user || !user.isActive || user.deletedAt) {
    throw ApiError.unauthorized('User not found or account is deactivated.');
  }

  const isSuperAdmin =
    user.role?.slug === DEFAULT_ROLES.SUPER_ADMIN ||
    user.role?.slug === DEFAULT_ROLES.ADMIN ||
    user.userRoles.some(
      (ur) => ur.role.slug === DEFAULT_ROLES.SUPER_ADMIN || ur.role.slug === DEFAULT_ROLES.ADMIN
    );

  if (isSuperAdmin) {
    return null; // Null means unrestricted access to all branches
  }

  const authorized = new Set<string>();
  if (user.branchId) {
    authorized.add(user.branchId);
  }
  user.userBranches.forEach((ub) => authorized.add(ub.branchId));
  user.userRoles.forEach((ur) => {
    if (ur.branchId) authorized.add(ur.branchId);
  });

  return Array.from(authorized);
}

/**
 * Resolves active branch for requests.
 * Super Admin can switch branch via X-Branch-Id header.
 * Other users are locked to their authorized branch(es).
 */
export const resolveBranch = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) throw ApiError.unauthorized();

    const authorizedBranches = await getUserAuthorizedBranches(req.user.sub);
    const headerBranchId = req.headers['x-branch-id'] as string | undefined;

    if (authorizedBranches === null) {
      // Super admin can specify any branch or leave undefined for all
      req.branchId = headerBranchId ?? undefined;
    } else {
      if (authorizedBranches.length === 0) {
        throw ApiError.forbidden('User is not assigned to any branch.');
      }

      if (headerBranchId) {
        if (!authorizedBranches.includes(headerBranchId)) {
          throw ApiError.forbidden('Access denied: You do not have permission for this branch.');
        }
        req.branchId = headerBranchId;
      } else {
        // Default to first authorized branch
        req.branchId = authorizedBranches[0];
      }
    }

    next();
  },
);

/**
 * Guard that verifies the user has access to a specific branch
 * (either from route param, query param, or request body).
 *
 * @example
 * router.get('/branches/:branchId/leads', requireAuth, requireBranchAccess('param', 'branchId'), controller)
 */
export const requireBranchAccess = (
  source: 'param' | 'query' | 'body' = 'param',
  fieldName = 'branchId',
) =>
  asyncHandler(async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) throw ApiError.unauthorized();

    let targetBranchId: string | undefined;
    if (source === 'param') {
      targetBranchId = req.params[fieldName];
    } else if (source === 'query') {
      targetBranchId = req.query[fieldName] as string;
    } else {
      targetBranchId = req.body?.[fieldName];
    }

    if (!targetBranchId) {
      return next(); // Nothing to enforce if no target branch specified
    }

    const authorizedBranches = await getUserAuthorizedBranches(req.user.sub);

    // Super Admin has access to all branches
    if (authorizedBranches === null) {
      return next();
    }

    if (!authorizedBranches.includes(targetBranchId)) {
      throw ApiError.forbidden(
        `Cross-branch violation: You do not have permission to access data in branch ${targetBranchId}.`,
      );
    }

    next();
  });
