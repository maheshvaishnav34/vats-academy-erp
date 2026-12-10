// ============================================================
//  src/modules/intakes/intakes.service.ts
//  Business logic layer for the Intake module.
// ============================================================

import { intakesRepository } from './intakes.repository';
import { CreateIntakeDto, UpdateIntakeDto, IntakeFilterQuery, IntakeStatus } from './intakes.types';
import { academicSessionsRepository } from '../academic-sessions/academic-sessions.repository';
import { coursesRepository } from '../courses/courses.repository';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLog } from '../../utils/audit';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination';

export class IntakesService {
  async create(dto: CreateIntakeDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const session = await academicSessionsRepository.findById(dto.academicSessionId);
    if (!session) {
      throw ApiError.notFound('Academic session not found');
    }

    if (dto.courseId) {
      const course = await coursesRepository.findById(dto.courseId);
      if (!course) {
        throw ApiError.notFound('Course not found');
      }
    }

    const intake = await intakesRepository.create(dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'create',
        module: 'intakes',
        targetId: intake.id,
        newData: intake as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return intake;
  }

  async getById(id: string) {
    const intake = await intakesRepository.findById(id);
    if (!intake) {
      throw ApiError.notFound('Intake not found');
    }
    return intake;
  }

  async getAll(query: IntakeFilterQuery) {
    const pagination = parsePagination(query);
    const { total, intakes } = await intakesRepository.findAll({
      ...query,
      page: pagination.page,
      limit: pagination.limit,
    });

    return {
      intakes,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async update(
    id: string,
    dto: UpdateIntakeDto,
    userId?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const existing = await intakesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('Intake not found');
    }

    if (dto.academicSessionId && dto.academicSessionId !== existing.academicSessionId) {
      const session = await academicSessionsRepository.findById(dto.academicSessionId);
      if (!session) {
        throw ApiError.notFound('Academic session not found');
      }
    }

    if (dto.courseId && dto.courseId !== existing.courseId) {
      const course = await coursesRepository.findById(dto.courseId);
      if (!course) {
        throw ApiError.notFound('Course not found');
      }
    }

    const updated = await intakesRepository.update(id, dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'intakes',
        targetId: updated.id,
        oldData: existing as unknown as Record<string, unknown>,
        newData: updated as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return updated;
  }

  async updateStatus(
    id: string,
    status: IntakeStatus,
    userId?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const existing = await intakesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('Intake not found');
    }

    const updated = await intakesRepository.updateStatus(id, status);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'intakes',
        targetId: updated.id,
        oldData: { status: existing.status },
        newData: { status: updated.status },
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return updated;
  }

  async delete(id: string, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await intakesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('Intake not found');
    }

    const deleted = await intakesRepository.softDelete(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'delete',
        module: 'intakes',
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
    const existing = await intakesRepository.findById(id, true);
    if (!existing) {
      throw ApiError.notFound('Intake not found');
    }

    if (!existing.deletedAt) {
      throw ApiError.badRequest('Intake is not deleted');
    }

    const restored = await intakesRepository.restore(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'intakes',
        targetId: id,
        oldData: existing as unknown as Record<string, unknown>,
        newData: restored as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return restored;
  }
}

export const intakesService = new IntakesService();
