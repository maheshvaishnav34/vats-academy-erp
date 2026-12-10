// ============================================================
//  src/modules/courses/courses.service.ts
//  Business logic layer for the Course module.
// ============================================================

import { coursesRepository } from './courses.repository';
import {
  CreateCourseDto,
  UpdateCourseDto,
  CourseFilterQuery,
  MapUniversityCourseDto,
  MapCollegeCourseDto,
} from './courses.types';
import { universitiesRepository } from '../universities/universities.repository';
import { collegesRepository } from '../colleges/colleges.repository';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLog } from '../../utils/audit';
import { buildPaginationMeta, parsePagination } from '../../utils/pagination';

export class CoursesService {
  async create(dto: CreateCourseDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await coursesRepository.findByCode(dto.code);
    if (existing) {
      throw ApiError.conflict(`Course with code '${dto.code.toUpperCase()}' already exists`);
    }

    if (dto.collegeId) {
      const college = await collegesRepository.findById(dto.collegeId);
      if (!college) {
        throw ApiError.notFound('Associated college not found');
      }
    }

    const course = await coursesRepository.create(dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'create',
        module: 'courses',
        targetId: course.id,
        newData: course as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return course;
  }

  async getById(id: string) {
    const course = await coursesRepository.findById(id);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }
    return course;
  }

  async getAll(query: CourseFilterQuery) {
    const pagination = parsePagination(query);
    const { total, courses } = await coursesRepository.findAll({
      ...query,
      page: pagination.page,
      limit: pagination.limit,
    });

    return {
      courses,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async update(
    id: string,
    dto: UpdateCourseDto,
    userId?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const existing = await coursesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('Course not found');
    }

    if (dto.code && dto.code.toUpperCase() !== existing.code) {
      const codeConflict = await coursesRepository.findByCode(dto.code);
      if (codeConflict) {
        throw ApiError.conflict(`Course with code '${dto.code.toUpperCase()}' already exists`);
      }
    }

    if (dto.collegeId && dto.collegeId !== existing.collegeId) {
      const college = await collegesRepository.findById(dto.collegeId);
      if (!college) {
        throw ApiError.notFound('Associated college not found');
      }
    }

    const updated = await coursesRepository.update(id, dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'courses',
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
    const existing = await coursesRepository.findById(id);
    if (!existing) {
      throw ApiError.notFound('Course not found');
    }

    const deleted = await coursesRepository.softDelete(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'delete',
        module: 'courses',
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
    const existing = await coursesRepository.findById(id, true);
    if (!existing) {
      throw ApiError.notFound('Course not found');
    }

    if (!existing.deletedAt) {
      throw ApiError.badRequest('Course is not deleted');
    }

    const restored = await coursesRepository.restore(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'courses',
        targetId: id,
        oldData: existing as unknown as Record<string, unknown>,
        newData: restored as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return restored;
  }

  async mapToUniversity(
    courseId: string,
    dto: MapUniversityCourseDto,
    userId?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const course = await coursesRepository.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const university = await universitiesRepository.findById(dto.universityId);
    if (!university) {
      throw ApiError.notFound('University not found');
    }

    const mapping = await coursesRepository.mapToUniversity(courseId, dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'courses',
        targetId: mapping.id,
        newData: mapping as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return mapping;
  }

  async mapToCollege(
    courseId: string,
    dto: MapCollegeCourseDto,
    userId?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const course = await coursesRepository.findById(courseId);
    if (!course) {
      throw ApiError.notFound('Course not found');
    }

    const college = await collegesRepository.findById(dto.collegeId);
    if (!college) {
      throw ApiError.notFound('College not found');
    }

    const mapping = await coursesRepository.mapToCollege(courseId, dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'courses',
        targetId: mapping.id,
        newData: mapping as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return mapping;
  }

  async removeOffering(offeringId: string, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    // Check universityCourse first
    const uniOffering = await coursesRepository.findUniversityCourseById(offeringId);
    if (uniOffering) {
      await coursesRepository.deleteUniversityCourse(offeringId);
      if (userId) {
        await recordAuditLog({
          userId,
          action: 'delete',
          module: 'courses',
          targetId: offeringId,
          oldData: uniOffering as unknown as Record<string, unknown>,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }
      return { message: 'University course offering removed successfully' };
    }

    // Check collegeCourse next
    const colOffering = await coursesRepository.findCollegeCourseById(offeringId);
    if (colOffering) {
      await coursesRepository.deleteCollegeCourse(offeringId);
      if (userId) {
        await recordAuditLog({
          userId,
          action: 'delete',
          module: 'courses',
          targetId: offeringId,
          oldData: colOffering as unknown as Record<string, unknown>,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }
      return { message: 'College course offering removed successfully' };
    }

    throw ApiError.notFound('Course offering not found');
  }
}

export const coursesService = new CoursesService();
