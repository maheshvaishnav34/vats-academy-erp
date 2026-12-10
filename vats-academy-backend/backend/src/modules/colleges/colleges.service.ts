// ============================================================
//  src/modules/colleges/colleges.service.ts
//  Business logic layer for the College module.
// ============================================================

import { collegesRepository } from './colleges.repository';
import { CreateCollegeDto, UpdateCollegeDto, CollegeFilterQuery } from './colleges.types';
import { universitiesRepository } from '../universities/universities.repository';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLog } from '../../utils/audit';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination';

export class CollegesService {
  async create(dto: CreateCollegeDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const parentUniversity = await universitiesRepository.findById(dto.universityId);
    if (!parentUniversity) {
      throw ApiError.notFound('Parent university not found');
    }

    const existing = await collegesRepository.findByCode(dto.code);
    if (existing) {
      throw ApiError.conflict(`College with code '${dto.code.toUpperCase()}' already exists`);
    }

    const college = await collegesRepository.create(dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'create',
        module: 'colleges',
        targetId: college.id,
        newData: college as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return college;
  }

  async getById(id: string) {
    const college = await collegesRepository.findById(id);
    if (!college) {
      throw ApiError.notFound('College not found');
    }
    return college;
  }

  async getAll(query: CollegeFilterQuery) {
    const pagination = parsePagination(query);
    const { total, colleges } = await collegesRepository.findAll({
      ...query,
      page: pagination.page,
      limit: pagination.limit,
    });

    return {
      colleges,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async update(
    id: string,
    dto: UpdateCollegeDto,
    userId?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const existing = await collegesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('College not found');
    }

    if (dto.code && dto.code.toUpperCase() !== existing.code) {
      const codeConflict = await collegesRepository.findByCode(dto.code);
      if (codeConflict) {
        throw ApiError.conflict(`College with code '${dto.code.toUpperCase()}' already exists`);
      }
    }

    if (dto.universityId && dto.universityId !== existing.universityId) {
      const parentUniversity = await universitiesRepository.findById(dto.universityId);
      if (!parentUniversity) {
        throw ApiError.notFound('Parent university not found');
      }
    }

    const updated = await collegesRepository.update(id, dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'colleges',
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
    const existing = await collegesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('College not found');
    }

    const deleted = await collegesRepository.softDelete(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'delete',
        module: 'colleges',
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
    const existing = await collegesRepository.findById(id, true);
    if (!existing) {
      throw ApiError.notFound('College not found');
    }

    if (!existing.deletedAt) {
      throw ApiError.badRequest('College is not deleted');
    }

    const restored = await collegesRepository.restore(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'colleges',
        targetId: id,
        oldData: existing as unknown as Record<string, unknown>,
        newData: restored as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return restored;
  }

  async getCourses(collegeId: string) {
    const existing = await collegesRepository.findById(collegeId);
    if (!existing) {
      throw ApiError.notFound('College not found');
    }

    return collegesRepository.findCoursesByCollegeId(collegeId);
  }
}

export const collegesService = new CollegesService();
