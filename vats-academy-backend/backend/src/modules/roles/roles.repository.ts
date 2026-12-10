// ============================================================
//  src/modules/roles/roles.repository.ts
//  Database operations for the Roles module using Prisma.
// ============================================================

import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { RolesFilter } from './roles.types';
import { PrismaSkipTake } from '../../utils/pagination';

export class RolesRepository {
  /**
   * List all roles matching filter.
   */
  async findAll(filter: RolesFilter & PrismaSkipTake) {
    const where: Prisma.RoleWhereInput = {};

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search } },
        { slug: { contains: filter.search } },
        { description: { contains: filter.search } },
      ];
    }

    if (filter.isActive !== undefined) {
      where.isActive = filter.isActive;
    }

    return prisma.role.findMany({
      where,
      skip: filter.skip,
      take: filter.take,
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: {
            users: true,
            userRoles: true,
            permissions: true,
          },
        },
      },
    });
  }

  /**
   * Count roles matching filter.
   */
  async count(filter: RolesFilter): Promise<number> {
    const where: Prisma.RoleWhereInput = {};

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search } },
        { slug: { contains: filter.search } },
        { description: { contains: filter.search } },
      ];
    }

    if (filter.isActive !== undefined) {
      where.isActive = filter.isActive;
    }

    return prisma.role.count({ where });
  }

  /**
   * Find role by ID with permissions.
   */
  async findById(id: string) {
    return prisma.role.findUnique({
      where: { id },
      include: {
        permissions: {
          include: { permission: true },
        },
        _count: {
          select: {
            users: true,
            userRoles: true,
          },
        },
      },
    });
  }

  /**
   * Find role by slug.
   */
  async findBySlug(slug: string) {
    return prisma.role.findUnique({
      where: { slug },
    });
  }

  /**
   * Create a new role.
   */
  async create(data: {
    name: string;
    slug: string;
    description?: string;
    permissionIds?: string[];
  }) {
    return prisma.role.create({
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description,
        permissions: data.permissionIds?.length
          ? {
            create: data.permissionIds.map((pId) => ({
              permission: { connect: { id: pId } },
            })),
          }
          : undefined,
      },
      include: {
        permissions: { include: { permission: true } },
      },
    });
  }

  /**
   * Update a role.
   */
  async update(id: string, data: Prisma.RoleUpdateInput) {
    return prisma.role.update({
      where: { id },
      data,
      include: {
        permissions: { include: { permission: true } },
      },
    });
  }

  /**
   * Count users currently assigned to this role.
   */
  async countAssignedUsers(roleId: string): Promise<number> {
    const [primaryCount, multiCount] = await Promise.all([
      prisma.user.count({ where: { roleId, deletedAt: null } }),
      prisma.userRole.count({ where: { roleId } }),
    ]);
    return primaryCount + multiCount;
  }

  /**
   * Delete a role.
   */
  async delete(id: string) {
    return prisma.role.delete({
      where: { id },
    });
  }

  /**
   * Get permissions for a role.
   */
  async getPermissions(roleId: string) {
    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          include: { permission: true },
        },
      },
    });
    return role?.permissions.map((rp) => rp.permission) ?? [];
  }

  /**
   * Replace all permissions for a role in a transaction.
   */
  async setPermissions(roleId: string, permissionIds: string[]) {
    return prisma.$transaction(async (tx) => {
      // 1. Remove existing role permissions
      await tx.rolePermission.deleteMany({
        where: { roleId },
      });

      // 2. Insert new permissions
      if (permissionIds.length > 0) {
        await tx.rolePermission.createMany({
          data: permissionIds.map((permissionId) => ({
            roleId,
            permissionId,
          })),
        });
      }

      // 3. Return updated role with permissions
      return tx.role.findUnique({
        where: { id: roleId },
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      });
    });
  }

  /**
   * Get all users assigned to this role.
   */
  async getUsers(roleId: string) {
    return prisma.user.findMany({
      where: {
        OR: [{ roleId }, { userRoles: { some: { roleId } } }],
        deletedAt: null,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        isActive: true,
        branchId: true,
      },
    });
  }
}

export const rolesRepository = new RolesRepository();
