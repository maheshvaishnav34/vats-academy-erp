// ============================================================
//  src/modules/branches/branches.service.ts
//  Business logic and authorization orchestration for Branches.
// ============================================================

import { branchesRepository } from './branches.repository';
import {
  CreateBranchDto,
  UpdateBranchDto,
  BranchesFilter,
  BranchUserFilter,
} from './branches.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta, toPrismaSkipTake } from '../../utils/pagination';
import { getUserAuthorizedBranches } from '../../middlewares/branch.middleware';
import { prisma } from '../../config/database';
import { recordAuditLog } from '../../utils/audit';

export class BranchesService {
  /**
   * Retrieve all branches with search, filters, pagination and multi-branch data isolation.
   */
  async getAll(filter: BranchesFilter, userId: string) {
    const authorizedBranches = await getUserAuthorizedBranches(userId);

    // If user is restricted to specific branches (non-super-admin)
    if (authorizedBranches !== null) {
      if (authorizedBranches.length === 0) {
        const pagination = parsePagination(filter);
        return { data: [], meta: buildPaginationMeta(0, pagination) };
      }
      filter.accessibleBranchIds = authorizedBranches;
    } else {
      filter.accessibleBranchIds = null;
    }

    const pagination = parsePagination(filter);
    const prismaPagination = toPrismaSkipTake(pagination);

    const [data, total] = await Promise.all([
      branchesRepository.findAll({ ...filter, ...prismaPagination }),
      branchesRepository.count(filter),
    ]);

    return { data, meta: buildPaginationMeta(total, pagination) };
  }

  /**
   * Retrieve a single branch by ID with ownership/access validation.
   */
  async getById(id: string, userId: string) {
    const authorizedBranches = await getUserAuthorizedBranches(userId);

    if (authorizedBranches !== null && !authorizedBranches.includes(id)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to access data in this branch.',
      );
    }

    const branch = await branchesRepository.findById(id);
    if (!branch) {
      throw ApiError.notFound('Branch not found.');
    }

    return branch;
  }

  /**
   * Create a new branch.
   */
  async create(
    dto: CreateBranchDto,
    creatorUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    // Prevent duplicate branch code among active branches; free up code if previously soft-deleted
    const existing = await prisma.branch.findUnique({
      where: { code: dto.code },
    });
    if (existing) {
      if (!existing.deletedAt) {
        throw ApiError.conflict(`Branch with code '${dto.code}' already exists. Please use a different Branch Code.`);
      }
      await prisma.branch.update({
        where: { id: existing.id },
        data: { code: `${existing.code}_DEL_${Date.now()}`.slice(0, 20) },
      });
    }

    // Validate branch manager user if provided
    if (dto.managerId) {
      const managerUser = await prisma.user.findFirst({
        where: { id: dto.managerId, deletedAt: null },
      });
      if (!managerUser) {
        throw ApiError.badRequest('Assigned branch manager user does not exist.');
      }
      if (!managerUser.isActive) {
        throw ApiError.badRequest('Cannot assign an inactive user as branch manager.');
      }
    }

    const {
      whatsappNumber: _w,
      adminWhatsappNumber: _aw,
      receiptPrefix: _rp,
      gstEnabled: _gst,
      fallbackMobile: _fm,
      defaultIntakeName: _din,
      timezone: _tz,
      currency: _cur,
      latitude: _lat,
      longitude: _lng,
      ...branchPayload
    } = dto as any;

    const branch = await branchesRepository.create(branchPayload);

    // Write audit log
    await recordAuditLog({
      userId: creatorUserId,
      action: 'BRANCH_CREATE',
      module: 'branches',
      targetId: branch.id,
      newData: branch as unknown as Record<string, unknown>,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return branch;
  }

  /**
   * Update an existing branch.
   */
  async update(
    id: string,
    dto: UpdateBranchDto,
    updaterUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const authorizedBranches = await getUserAuthorizedBranches(updaterUserId);
    if (authorizedBranches !== null && !authorizedBranches.includes(id)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to modify this branch.',
      );
    }

    const existing = await branchesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('Branch not found.');
    }

    // Check code uniqueness if code is being updated
    if (dto.code && dto.code !== existing.code) {
      const codeClash = await branchesRepository.findByCode(dto.code);
      if (codeClash && codeClash.id !== id) {
        throw ApiError.conflict(`Branch code '${dto.code}' is already in use by another branch.`);
      }
    }

    // Validate manager if updated
    if (dto.managerId) {
      const managerUser = await prisma.user.findFirst({
        where: { id: dto.managerId, deletedAt: null },
      });
      if (!managerUser) {
        throw ApiError.badRequest('Assigned branch manager user does not exist.');
      }
      if (!managerUser.isActive) {
        throw ApiError.badRequest('Cannot assign an inactive user as branch manager.');
      }
    }

    const {
      whatsappNumber: _w,
      adminWhatsappNumber: _aw,
      receiptPrefix: _rp,
      gstEnabled: _gst,
      fallbackMobile: _fm,
      defaultIntakeName: _din,
      timezone: _tz,
      currency: _cur,
      latitude: _lat,
      longitude: _lng,
      ...branchPayload
    } = dto as any;

    const updated = await branchesRepository.update(id, branchPayload);

    await recordAuditLog({
      userId: updaterUserId,
      action: 'BRANCH_UPDATE',
      module: 'branches',
      targetId: id,
      oldData: existing as unknown as Record<string, unknown>,
      newData: updated as unknown as Record<string, unknown>,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return updated;
  }

  /**
   * Toggle branch status (active / inactive).
   */
  async updateStatus(
    id: string,
    isActive: boolean,
    updaterUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const authorizedBranches = await getUserAuthorizedBranches(updaterUserId);
    if (authorizedBranches !== null && !authorizedBranches.includes(id)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to modify this branch status.',
      );
    }

    const existing = await branchesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('Branch not found.');
    }

    // Protect Head Office (HQ) from deactivation
    if (!isActive && existing.code === 'HQ') {
      throw ApiError.badRequest('Head Office (HQ) branch cannot be deactivated.');
    }

    const updated = await branchesRepository.updateStatus(id, isActive);

    await recordAuditLog({
      userId: updaterUserId,
      action: 'BRANCH_STATUS_UPDATE',
      module: 'branches',
      targetId: id,
      oldData: { isActive: existing.isActive },
      newData: { isActive },
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return updated;
  }

  /**
   * Soft-delete a branch.
   */
  async delete(id: string, deleterUserId: string, meta?: { ip?: string; userAgent?: string }) {
    const authorizedBranches = await getUserAuthorizedBranches(deleterUserId);
    if (authorizedBranches !== null && !authorizedBranches.includes(id)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to delete this branch.',
      );
    }

    const existing = await branchesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('Branch not found.');
    }

    // Protect Head Office (HQ) from deletion
    if (existing.code === 'HQ') {
      throw ApiError.badRequest('Head Office (HQ) branch cannot be deleted.');
    }

    // Check active dependencies: verify if active students are enrolled in this branch
    const activeStudentCount = await prisma.student.count({
      where: { branchId: id, deletedAt: null },
    });

    if (activeStudentCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete branch: ${activeStudentCount} active student(s) are associated with this branch. Reassign students first.`,
      );
    }

    const deleted = await branchesRepository.softDelete(id);
    await prisma.branch.update({
      where: { id },
      data: { code: `${deleted.code}_DEL_${Date.now()}`.slice(0, 20) },
    });

    await recordAuditLog({
      userId: deleterUserId,
      action: 'BRANCH_DELETE',
      module: 'branches',
      targetId: id,
      oldData: existing as unknown as Record<string, unknown>,
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return deleted;
  }

  /**
   * Assign a user to a branch.
   */
  async assignUser(
    branchId: string,
    dto: { userId: string; isPrimary?: boolean },
    assignerUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const authorizedBranches = await getUserAuthorizedBranches(assignerUserId);
    if (authorizedBranches !== null && !authorizedBranches.includes(branchId)) {
      throw ApiError.forbidden(
        'Access denied: You do not have permission to assign users to this branch.',
      );
    }

    const branch = await branchesRepository.findById(branchId);
    if (!branch) {
      throw ApiError.notFound('Branch not found.');
    }
    if (!branch.isActive) {
      throw ApiError.badRequest('Cannot assign users to an inactive branch.');
    }

    const user = await prisma.user.findFirst({
      where: { id: dto.userId, deletedAt: null },
    });
    if (!user) {
      throw ApiError.notFound('User not found.');
    }
    if (!user.isActive) {
      throw ApiError.badRequest('Cannot assign an inactive user to a branch.');
    }

    // Prevent duplicate assignment
    const existing = await branchesRepository.findBranchUser(branchId, dto.userId);
    if (existing) {
      throw ApiError.conflict('User is already assigned to this branch.');
    }

    const assignment = await branchesRepository.assignUser(
      branchId,
      dto.userId,
      dto.isPrimary ?? false,
    );

    await recordAuditLog({
      userId: assignerUserId,
      action: 'BRANCH_USER_ASSIGN',
      module: 'branches',
      targetId: branchId,
      newData: { userId: dto.userId, isPrimary: dto.isPrimary ?? false },
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return assignment;
  }

  /**
   * Remove a user from a branch.
   */
  async removeUser(
    branchId: string,
    userId: string,
    removerUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const authorizedBranches = await getUserAuthorizedBranches(removerUserId);
    if (authorizedBranches !== null && !authorizedBranches.includes(branchId)) {
      throw ApiError.forbidden(
        'Access denied: You do not have permission to remove users from this branch.',
      );
    }

    const existing = await branchesRepository.findBranchUser(branchId, userId);
    if (!existing) {
      throw ApiError.notFound('User is not assigned to this branch.');
    }

    await branchesRepository.removeUser(branchId, userId);

    await recordAuditLog({
      userId: removerUserId,
      action: 'BRANCH_USER_REMOVE',
      module: 'branches',
      targetId: branchId,
      oldData: { removedUserId: userId },
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return { success: true };
  }

  /**
   * Set a branch as the user's primary/default branch.
   */
  async setDefaultBranch(
    branchId: string,
    userId: string,
    operatorUserId: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const authorizedBranches = await getUserAuthorizedBranches(operatorUserId);
    if (authorizedBranches !== null && !authorizedBranches.includes(branchId)) {
      throw ApiError.forbidden(
        'Access denied: You do not have permission to configure this branch.',
      );
    }

    const existing = await branchesRepository.findBranchUser(branchId, userId);
    if (!existing) {
      throw ApiError.badRequest('User must be assigned to the branch before designating it as primary.');
    }

    await branchesRepository.setDefaultBranch(branchId, userId);

    await recordAuditLog({
      userId: operatorUserId,
      action: 'BRANCH_USER_SET_DEFAULT',
      module: 'branches',
      targetId: branchId,
      newData: { targetUserId: userId, isPrimary: true },
      ipAddress: meta?.ip,
      userAgent: meta?.userAgent,
    });

    return { success: true };
  }

  /**
   * List users assigned to a branch with pagination.
   */
  async getBranchUsers(branchId: string, filter: BranchUserFilter, userId: string) {
    const authorizedBranches = await getUserAuthorizedBranches(userId);
    if (authorizedBranches !== null && !authorizedBranches.includes(branchId)) {
      throw ApiError.forbidden(
        'Cross-branch violation: You do not have permission to view users in this branch.',
      );
    }

    const branch = await branchesRepository.findById(branchId);
    if (!branch) {
      throw ApiError.notFound('Branch not found.');
    }

    const pagination = parsePagination(filter);
    const prismaPagination = toPrismaSkipTake(pagination);

    const { items, total } = await branchesRepository.getBranchUsers(branchId, {
      ...filter,
      ...prismaPagination,
    });

    return { data: items, meta: buildPaginationMeta(total, pagination) };
  }

  /**
   * List all branches assigned to a user.
   */
  async getUserBranches(targetUserId: string, requesterUserId: string) {
    // If not super-admin and requesting another user's branches, verify target user exists
    const user = await prisma.user.findFirst({
      where: { id: targetUserId, deletedAt: null },
      select: { id: true, firstName: true, lastName: true, email: true },
    });

    if (!user) {
      throw ApiError.notFound('User not found.');
    }

    const assignments = await branchesRepository.getUserBranches(targetUserId);
    return {
      user,
      branches: assignments.map((ub) => ({
        ...ub.branch,
        isPrimary: ub.isPrimary,
        assignedAt: ub.assignedAt,
      })),
    };
  }
}

export const branchesService = new BranchesService();
