// ============================================================
//  src/modules/permissions/permissions.service.ts
//  Business logic for Permissions module.
// ============================================================

import { permissionsRepository } from './permissions.repository';
import {
  CreatePermissionDto,
  UpdatePermissionDto,
  PermissionsFilter,
} from './permissions.types';
import { ApiError } from '../../utils/ApiError';
import { parsePagination, buildPaginationMeta, toPrismaSkipTake } from '../../utils/pagination';
import { logger } from '../../utils/logger';

export class PermissionsService {
  /**
   * List permissions with optional filtering by module, action, or search.
   */
  async getAll(filter: PermissionsFilter) {
    const pagination = parsePagination(filter);
    const [permissions, total] = await Promise.all([
      permissionsRepository.findAll({ ...filter, ...toPrismaSkipTake(pagination) }),
      permissionsRepository.count(filter),
    ]);
    return {
      permissions,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  /**
   * Get single permission by ID.
   */
  async getById(id: string) {
    const permission = await permissionsRepository.findById(id);
    if (!permission) {
      throw ApiError.notFound('Permission not found.');
    }
    return permission;
  }

  /**
   * Create a new granular permission.
   */
  async create(data: CreatePermissionDto) {
    const slug = data.slug || `${data.module.toLowerCase()}:${data.action.toLowerCase()}`;

    const existing = await permissionsRepository.findBySlug(slug);
    if (existing) {
      throw ApiError.conflict(`Permission with slug "${slug}" already exists.`);
    }

    const created = await permissionsRepository.create({
      name: data.name,
      slug,
      module: data.module.toLowerCase(),
      action: data.action.toLowerCase(),
      description: data.description,
    });

    logger.info(`Permission created: ${created.slug} (${created.id})`);
    return created;
  }

  /**
   * Update permission details.
   */
  async update(id: string, data: UpdatePermissionDto) {
    await this.getById(id);

    const updated = await permissionsRepository.update(id, {
      name: data.name,
      description: data.description,
    });

    logger.info(`Permission updated: ${updated.slug} (${updated.id})`);
    return updated;
  }

  /**
   * Delete a permission.
   * Prevents deletion if permission is currently assigned to any role.
   */
  async delete(id: string) {
    const permission = await this.getById(id);

    const assignedCount = await permissionsRepository.countRolesWithPermission(id);
    if (assignedCount > 0) {
      throw ApiError.badRequest(
        `Cannot delete permission "${permission.slug}" because it is currently assigned to ${assignedCount} role(s).`,
      );
    }

    await permissionsRepository.delete(id);
    logger.info(`Permission deleted: ${permission.slug} (${permission.id})`);
  }

  /**
   * List all distinct modules.
   */
  async getModules() {
    return permissionsRepository.getModules();
  }
}

export const permissionsService = new PermissionsService();
