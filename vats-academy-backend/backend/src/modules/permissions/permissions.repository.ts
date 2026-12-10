// ============================================================
//  src/modules/permissions/permissions.repository.ts
//  Database operations for Permissions module using Prisma.
// ============================================================

import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { PermissionsFilter } from './permissions.types';
import { PrismaSkipTake } from '../../utils/pagination';

export class PermissionsRepository {
  /**
   * List all permissions with filter and pagination.
   */
  async findAll(filter: PermissionsFilter & PrismaSkipTake) {
    const where: Prisma.PermissionWhereInput = {};

    if (filter.module) {
      where.module = filter.module;
    }

    if (filter.action) {
      where.action = filter.action;
    }

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search } },
        { slug: { contains: filter.search } },
        { module: { contains: filter.search } },
        { description: { contains: filter.search } },
      ];
    }

    return prisma.permission.findMany({
      where,
      skip: filter.skip,
      take: filter.take,
      orderBy: [{ module: 'asc' }, { action: 'asc' }],
      include: {
        _count: {
          select: {
            roles: true,
          },
        },
      },
    });
  }

  /**
   * Count permissions matching filter.
   */
  async count(filter: PermissionsFilter): Promise<number> {
    const where: Prisma.PermissionWhereInput = {};

    if (filter.module) where.module = filter.module;
    if (filter.action) where.action = filter.action;
    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search } },
        { slug: { contains: filter.search } },
        { module: { contains: filter.search } },
        { description: { contains: filter.search } },
      ];
    }

    return prisma.permission.count({ where });
  }

  /**
   * Find permission by ID.
   */
  async findById(id: string) {
    return prisma.permission.findUnique({
      where: { id },
      include: {
        roles: {
          include: { role: true },
        },
      },
    });
  }

  /**
   * Find permission by slug.
   */
  async findBySlug(slug: string) {
    return prisma.permission.findUnique({
      where: { slug },
    });
  }

  /**
   * Create a new permission.
   */
  async create(data: {
    name: string;
    slug: string;
    module: string;
    action: string;
    description?: string;
  }) {
    return prisma.permission.create({
      data,
    });
  }

  /**
   * Update permission metadata.
   */
  async update(id: string, data: Prisma.PermissionUpdateInput) {
    return prisma.permission.update({
      where: { id },
      data,
    });
  }

  /**
   * Count roles that have this permission assigned.
   */
  async countRolesWithPermission(permissionId: string): Promise<number> {
    return prisma.rolePermission.count({
      where: { permissionId },
    });
  }

  /**
   * Delete permission.
   */
  async delete(id: string) {
    return prisma.permission.delete({
      where: { id },
    });
  }

  /**
   * Get all distinct modules.
   */
  async getModules(): Promise<string[]> {
    const records = await prisma.permission.findMany({
      select: { module: true },
      distinct: ['module'],
      orderBy: { module: 'asc' },
    });
    return records.map((r) => r.module);
  }
}

export const permissionsRepository = new PermissionsRepository();
