// ============================================================
//  src/modules/branches/branches.repository.ts
//  Database operations for the Branches module using Prisma.
// ============================================================

import { prisma } from '../../config/database';
import {
  CreateBranchDto,
  UpdateBranchDto,
  BranchesFilter,
  BranchUserFilter,
  BranchEntity,
} from './branches.types';
import { Prisma } from '@prisma/client';

export class BranchesRepository {
  /**
   * Builds Prisma where input from filter conditions.
   */
  private buildWhereClause(filter: BranchesFilter): Prisma.BranchWhereInput {
    const where: Prisma.BranchWhereInput = {
      deletedAt: null,
    };

    // Scoping by accessible branches (null indicates unrestricted super admin access)
    if (filter.accessibleBranchIds !== null && filter.accessibleBranchIds !== undefined) {
      where.id = { in: filter.accessibleBranchIds };
    }

    if (filter.city) {
      where.city = { contains: filter.city };
    }

    if (filter.state) {
      where.state = { contains: filter.state };
    }

    if (filter.isActive !== undefined) {
      where.isActive = filter.isActive;
    }

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search } },
        { code: { contains: filter.search } },
        { city: { contains: filter.search } },
        { email: { contains: filter.search } },
      ];
    }

    return where;
  }

  /**
   * Find branches with filtering and pagination.
   */
  async findAll(filter: BranchesFilter): Promise<BranchEntity[]> {
    const where = this.buildWhereClause(filter);

    return prisma.branch.findMany({
      where,
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        _count: {
          select: {
            users: true,
            students: true,
            leads: true,
            userBranches: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: filter.skip,
      take: filter.take,
    }) as unknown as BranchEntity[];
  }

  /**
   * Count total branches matching filter.
   */
  async count(filter: BranchesFilter): Promise<number> {
    const where = this.buildWhereClause(filter);
    return prisma.branch.count({ where });
  }

  /**
   * Find branch by primary key ID.
   */
  async findById(id: string): Promise<BranchEntity | null> {
    return prisma.branch.findFirst({
      where: { id, deletedAt: null },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        _count: {
          select: {
            users: true,
            students: true,
            leads: true,
            userBranches: true,
          },
        },
      },
    }) as unknown as BranchEntity | null;
  }

  /**
   * Find branch by unique branch code.
   */
  async findByCode(code: string): Promise<BranchEntity | null> {
    return prisma.branch.findFirst({
      where: { code, deletedAt: null },
    }) as unknown as BranchEntity | null;
  }

  /**
   * Create a new branch record.
   */
  async create(data: CreateBranchDto): Promise<BranchEntity> {
    return prisma.branch.create({
      data: {
        name: data.name,
        code: data.code,
        address: data.address,
        city: data.city,
        state: data.state,
        country: data.country ?? 'India',
        pincode: data.pincode,
        phone: data.phone,
        email: data.email,
        managerId: data.managerId,
        isActive: data.isActive ?? true,
      },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        _count: {
          select: {
            users: true,
            students: true,
            leads: true,
            userBranches: true,
          },
        },
      },
    }) as unknown as BranchEntity;
  }

  /**
   * Update an existing branch record.
   */
  async update(id: string, data: UpdateBranchDto): Promise<BranchEntity> {
    return prisma.branch.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.code !== undefined && { code: data.code }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.city !== undefined && { city: data.city }),
        ...(data.state !== undefined && { state: data.state }),
        ...(data.country !== undefined && { country: data.country }),
        ...(data.pincode !== undefined && { pincode: data.pincode }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.managerId !== undefined && { managerId: data.managerId }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        _count: {
          select: {
            users: true,
            students: true,
            leads: true,
            userBranches: true,
          },
        },
      },
    }) as unknown as BranchEntity;
  }

  /**
   * Activate or deactivate branch.
   */
  async updateStatus(id: string, isActive: boolean): Promise<BranchEntity> {
    return prisma.branch.update({
      where: { id },
      data: { isActive },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    }) as unknown as BranchEntity;
  }

  /**
   * Soft-delete branch (sets deletedAt timestamp and deactivates).
   */
  async softDelete(id: string): Promise<BranchEntity> {
    return prisma.branch.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    }) as unknown as BranchEntity;
  }

  /**
   * Check if a specific user is assigned to a branch.
   */
  async findBranchUser(branchId: string, userId: string) {
    return prisma.userBranch.findUnique({
      where: {
        userId_branchId: {
          userId,
          branchId,
        },
      },
    });
  }

  /**
   * Assign a user to a branch inside a database transaction.
   * If isPrimary is true, sets this branch as the user's primary default branch.
   */
  async assignUser(branchId: string, userId: string, isPrimary = false) {
    return prisma.$transaction(async (tx) => {
      if (isPrimary) {
        // Demote previous primary branch flag
        await tx.userBranch.updateMany({
          where: { userId },
          data: { isPrimary: false },
        });

        // Set primary branch on User model
        await tx.user.update({
          where: { id: userId },
          data: { branchId },
        });
      }

      // Create user_branches record
      const assignment = await tx.userBranch.create({
        data: {
          userId,
          branchId,
          isPrimary,
        },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
              role: { select: { id: true, name: true, slug: true } },
            },
          },
          branch: {
            select: {
              id: true,
              name: true,
              code: true,
              city: true,
            },
          },
        },
      });

      return assignment;
    });
  }

  /**
   * Remove a user from a branch inside a database transaction.
   * If this was the user's primary branch, reassigns primary to another branch if available.
   */
  async removeUser(branchId: string, userId: string) {
    return prisma.$transaction(async (tx) => {
      // Delete user_branches record
      await tx.userBranch.delete({
        where: {
          userId_branchId: {
            userId,
            branchId,
          },
        },
      });

      // Check if this was the primary branch on the User model
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { branchId: true },
      });

      if (user?.branchId === branchId) {
        // Find another assigned branch to designate as primary
        const remaining = await tx.userBranch.findFirst({
          where: { userId },
          orderBy: { assignedAt: 'asc' },
        });

        if (remaining) {
          await tx.userBranch.update({
            where: { id: remaining.id },
            data: { isPrimary: true },
          });
          await tx.user.update({
            where: { id: userId },
            data: { branchId: remaining.branchId },
          });
        } else {
          await tx.user.update({
            where: { id: userId },
            data: { branchId: null },
          });
        }
      }

      return { success: true };
    });
  }

  /**
   * Sets a branch as the user's primary/default branch.
   */
  async setDefaultBranch(branchId: string, userId: string) {
    return prisma.$transaction(async (tx) => {
      await tx.userBranch.updateMany({
        where: { userId },
        data: { isPrimary: false },
      });

      await tx.userBranch.update({
        where: {
          userId_branchId: {
            userId,
            branchId,
          },
        },
        data: { isPrimary: true },
      });

      await tx.user.update({
        where: { id: userId },
        data: { branchId },
      });

      return { success: true };
    });
  }

  /**
   * List users assigned to a branch with pagination.
   */
  async getBranchUsers(branchId: string, filter: BranchUserFilter) {
    const where: Prisma.UserBranchWhereInput = {
      branchId,
      user: {
        deletedAt: null,
        ...(filter.search && {
          OR: [
            { firstName: { contains: filter.search } },
            { lastName: { contains: filter.search } },
            { email: { contains: filter.search } },
            { phone: { contains: filter.search } },
          ],
        }),
      },
    };

    const [items, total] = await Promise.all([
      prisma.userBranch.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
              isActive: true,
              notes: true,
              role: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                },
              },
            },
          },
        },
        orderBy: { assignedAt: 'desc' },
        skip: filter.skip,
        take: filter.take,
      }),
      prisma.userBranch.count({ where }),
    ]);

    return { items, total };
  }

  /**
   * List all branches assigned to a user.
   */
  async getUserBranches(userId: string) {
    return prisma.userBranch.findMany({
      where: {
        userId,
        branch: { deletedAt: null },
      },
      include: {
        branch: {
          include: {
            manager: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
      },
      orderBy: { isPrimary: 'desc' },
    });
  }
}

export const branchesRepository = new BranchesRepository();
