// ============================================================
//  src/modules/scholarships/scholarships.service.ts
//  Business logic for the Scholarships module.
// ============================================================

import { scholarshipsRepository } from './scholarships.repository';
import {
  CreateScholarshipDto,
  UpdateScholarshipDto,
  ScholarshipFilter,
} from './scholarships.types';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLog } from '../../utils/audit';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class ScholarshipsService {
  async create(dto: CreateScholarshipDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await scholarshipsRepository.findByCode(dto.code);
    if (existing) {
      throw ApiError.conflict(`Scholarship with code '${dto.code.toUpperCase()}' already exists`);
    }

    const scholarship = await scholarshipsRepository.create(dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'create',
        module: 'scholarships',
        targetId: scholarship.id,
        newData: scholarship as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return scholarship;
  }

  async getById(id: string) {
    const scholarship = await scholarshipsRepository.findById(id);
    if (!scholarship) {
      throw ApiError.notFound('Scholarship not found');
    }
    return scholarship;
  }

  async getAll(query: ScholarshipFilter) {
    const pagination = parsePagination(query);
    const { total, scholarships } = await scholarshipsRepository.findAll({
      ...query,
      page: pagination.page,
      limit: pagination.limit,
    });

    return {
      scholarships,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async update(id: string, dto: UpdateScholarshipDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await this.getById(id);
    const updated = await scholarshipsRepository.update(id, dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'scholarships',
        targetId: id,
        oldData: existing as unknown as Record<string, unknown>,
        newData: updated as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return updated;
  }

  async delete(id: string, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await this.getById(id);
    const deleted = await scholarshipsRepository.softDelete(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'delete',
        module: 'scholarships',
        targetId: id,
        oldData: existing as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return deleted;
  }
}

export const scholarshipsService = new ScholarshipsService();
