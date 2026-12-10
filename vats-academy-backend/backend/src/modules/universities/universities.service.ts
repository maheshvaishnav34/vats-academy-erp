// ============================================================
//  src/modules/universities/universities.service.ts
//  Business logic layer for the University module.
// ============================================================

import { universitiesRepository } from './universities.repository';
import { CreateUniversityDto, UpdateUniversityDto, UniversityFilterQuery } from './universities.types';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLog } from '../../utils/audit';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination';

export class UniversitiesService {
  async create(dto: CreateUniversityDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await universitiesRepository.findByCode(dto.code);
    if (existing) {
      throw ApiError.conflict(`University with code '${dto.code.toUpperCase()}' already exists`);
    }

    const university = await universitiesRepository.create(dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'create',
        module: 'universities',
        targetId: university.id,
        newData: university as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return university;
  }

  async getById(id: string) {
    const university = await universitiesRepository.findById(id);
    if (!university) {
      throw ApiError.notFound('University not found');
    }
    return university;
  }

  async getAll(query: UniversityFilterQuery) {
    const pagination = parsePagination(query);
    const { total, universities } = await universitiesRepository.findAll({
      ...query,
      page: pagination.page,
      limit: pagination.limit,
    });

    return {
      universities,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async update(
    id: string,
    dto: UpdateUniversityDto,
    userId?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const existing = await universitiesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('University not found');
    }

    if (dto.code && dto.code.toUpperCase() !== existing.code) {
      const codeConflict = await universitiesRepository.findByCode(dto.code);
      if (codeConflict) {
        throw ApiError.conflict(`University with code '${dto.code.toUpperCase()}' already exists`);
      }
    }

    const updated = await universitiesRepository.update(id, dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'universities',
        targetId: updated.id,
        oldData: existing as unknown as Record<string, unknown>,
        newData: updated as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return updated;
  }

  async delete(id: string, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await universitiesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('University not found');
    }

    const deleted = await universitiesRepository.softDelete(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'delete',
        module: 'universities',
        targetId: id,
        oldData: existing as unknown as Record<string, unknown>,
        newData: deleted as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return deleted;
  }

  async restore(id: string, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await universitiesRepository.findById(id, true);
    if (!existing) {
      throw ApiError.notFound('University not found');
    }

    if (!existing.deletedAt) {
      throw ApiError.badRequest('University is not deleted');
    }

    const restored = await universitiesRepository.restore(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'universities',
        targetId: id,
        oldData: existing as unknown as Record<string, unknown>,
        newData: restored as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return restored;
  }

  async getColleges(universityId: string, page = 1, limit = 20) {
    const existing = await universitiesRepository.findById(universityId);
    if (!existing) {
      throw ApiError.notFound('University not found');
    }

    const pagination = parsePagination({ page, limit });
    const { total, colleges } = await universitiesRepository.findCollegesByUniversityId(
      universityId,
      pagination.page,
      pagination.limit,
    );

    return {
      colleges,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async getCourses(universityId: string) {
    const existing = await universitiesRepository.findById(universityId);
    if (!existing) {
      throw ApiError.notFound('University not found');
    }

    return universitiesRepository.findCoursesByUniversityId(universityId);
  }
}

export const universitiesService = new UniversitiesService();
