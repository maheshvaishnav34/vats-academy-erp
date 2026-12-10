// ============================================================
//  src/modules/academic-sessions/academic-sessions.service.ts
//  Business logic layer for the Academic Session module.
// ============================================================

import { academicSessionsRepository } from './academic-sessions.repository';
import {
  CreateAcademicSessionDto,
  UpdateAcademicSessionDto,
  AcademicSessionFilterQuery,
} from './academic-sessions.types';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLog } from '../../utils/audit';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination';

export class AcademicSessionsService {
  async create(dto: CreateAcademicSessionDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await academicSessionsRepository.findByCode(dto.code);
    if (existing) {
      throw ApiError.conflict(`Academic session with code '${dto.code.toUpperCase()}' already exists`);
    }

    const session = await academicSessionsRepository.create(dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'create',
        module: 'academic-sessions',
        targetId: session.id,
        newData: session as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return session;
  }

  async getById(id: string) {
    const session = await academicSessionsRepository.findById(id);
    if (!session) {
      throw ApiError.notFound('Academic session not found');
    }
    return session;
  }

  async getAll(query: AcademicSessionFilterQuery) {
    const pagination = parsePagination(query);
    const { total, sessions } = await academicSessionsRepository.findAll({
      ...query,
      page: pagination.page,
      limit: pagination.limit,
    });

    return {
      sessions,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async update(
    id: string,
    dto: UpdateAcademicSessionDto,
    userId?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const existing = await academicSessionsRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('Academic session not found');
    }

    if (dto.code && dto.code.toUpperCase() !== existing.code) {
      const codeConflict = await academicSessionsRepository.findByCode(dto.code);
      if (codeConflict) {
        throw ApiError.conflict(`Academic session with code '${dto.code.toUpperCase()}' already exists`);
      }
    }

    const updated = await academicSessionsRepository.update(id, dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'academic-sessions',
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
    const existing = await academicSessionsRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('Academic session not found');
    }

    const deleted = await academicSessionsRepository.softDelete(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'delete',
        module: 'academic-sessions',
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
    const existing = await academicSessionsRepository.findById(id, true);
    if (!existing) {
      throw ApiError.notFound('Academic session not found');
    }

    if (!existing.deletedAt) {
      throw ApiError.badRequest('Academic session is not deleted');
    }

    const restored = await academicSessionsRepository.restore(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'academic-sessions',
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

export const academicSessionsService = new AcademicSessionsService();
