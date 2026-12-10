// ============================================================
//  src/modules/roles/roles.service.ts
//  Business logic and security rules for Role Management.
// ============================================================

import { rolesRepository } from './roles.repository';
import {
  CreateRoleDto,
  UpdateRoleDto,
  AssignRolePermissionsDto,
  RolesFilter,
} from './roles.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta, toPrismaSkipTake } from '../../utils/pagination';
import { DEFAULT_ROLES } from '../../utils/constants';
import { prisma } from '../../config/database';
import { logger } from '../../utils/logger';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export class RolesService {
  /**
   * List all roles with pagination and optional search filter.
   */
  async getAll(filter: RolesFilter) {
    const pagination = parsePagination(filter);
    const [roles, total] = await Promise.all([
      rolesRepository.findAll({ ...filter, ...toPrismaSkipTake(pagination) }),
      rolesRepository.count(filter),
    ]);
    return {
      roles,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  /**
   * Get role details by ID.
   */
  async getById(id: string) {
    const role = await rolesRepository.findById(id);
    if (!role) {
      throw ApiError.notFound('Role not found.');
    }
    return role;
  }

  /**
   * Create a new custom role.
   */
  async create(data: CreateRoleDto) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);

    const existing = await rolesRepository.findBySlug(slug);
    if (existing) {
      throw ApiError.conflict(`A role with slug "${slug}" already exists.`);
    }

    // If permissionIds provided, verify they all exist
    if (data.permissionIds?.length) {
      const existingPerms = await prisma.permission.findMany({
        where: { id: { in: data.permissionIds } },
        select: { id: true },
      });
      if (existingPerms.length !== data.permissionIds.length) {
        throw ApiError.badRequest('One or more permission IDs provided are invalid.');
      }
    }

    const created = await rolesRepository.create({
      name: data.name,
      slug,
      description: data.description,
      permissionIds: data.permissionIds,
    });

    logger.info(`Role created: ${created.name} (${created.slug})`);
    return created;
  }

  /**
   * Update role metadata and activation status.
   */
  async update(id: string, data: UpdateRoleDto) {
    const role = await this.getById(id);

    // Protect Super Admin role from deactivation or alteration
    if (role.slug === DEFAULT_ROLES.SUPER_ADMIN) {
      if (data.isActive === false) {
        throw ApiError.forbidden('The Super Admin role cannot be deactivated.');
      }
    }

    const updated = await rolesRepository.update(id, {
      name: data.name,
      description: data.description,
      isActive: data.isActive,
    });

    logger.info(`Role updated: ${role.name} (${role.id})`);
    return updated;
  }

  /**
   * Delete a role.
   * Enforces security: prevents deleting system roles and roles assigned to users.
   */
  async delete(id: string) {
    const role = await this.getById(id);

    if (role.slug === DEFAULT_ROLES.SUPER_ADMIN) {
      throw ApiError.forbidden(
        `System role "${role.name}" is protected and cannot be deleted.`,
      );
    }

    const assignedCount = await rolesRepository.countAssignedUsers(id);
    if (assignedCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete role "${role.name}" because it is currently assigned to ${assignedCount} user(s).`,
      );
    }

    await rolesRepository.delete(id);
    logger.info(`Role deleted: ${role.name} (${role.id})`);
  }

  /**
   * Get all permissions assigned to a role.
   */
  async getPermissions(id: string) {
    await this.getById(id); // ensure exists
    return rolesRepository.getPermissions(id);
  }

  /**
   * Replace all permissions assigned to a role.
   */
  async assignPermissions(id: string, dto: AssignRolePermissionsDto) {
    const role = await this.getById(id);

    // Verify all permission IDs exist in database
    if (dto.permissionIds.length > 0) {
      const existing = await prisma.permission.findMany({
        where: { id: { in: dto.permissionIds } },
        select: { id: true },
      });
      if (existing.length !== dto.permissionIds.length) {
        throw ApiError.badRequest('One or more permission IDs provided are invalid.');
      }
    }

    const updatedRole = await rolesRepository.setPermissions(id, dto.permissionIds);
    logger.info(
      `Updated permissions for role ${role.name}: ${dto.permissionIds.length} permissions assigned.`,
    );

    return updatedRole;
  }

  /**
   * Get all users assigned to a role.
   */
  async getUsers(id: string) {
    await this.getById(id);
    return rolesRepository.getUsers(id);
  }
}

export const rolesService = new RolesService();
