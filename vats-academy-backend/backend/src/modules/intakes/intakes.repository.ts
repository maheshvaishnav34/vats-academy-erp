// ============================================================
//  src/modules/intakes/intakes.repository.ts
//  Database access layer for the Intake module.
// ============================================================

import { Prisma, Intake } from '@prisma/client';
import { prisma } from '../../config/database';
import { CreateIntakeDto, UpdateIntakeDto, IntakeFilterQuery, IntakeStatus } from './intakes.types';
import { toPrismaSkipTake } from '../../utils/pagination';

export class IntakesRepository {
  async create(data: CreateIntakeDto): Promise<Intake> {
    return prisma.intake.create({
      data: {
        name: data.name,
        code: data.code ? data.code.toUpperCase() : null,
        academicSessionId: data.academicSessionId,
        courseId: data.courseId ?? null,
        universityCourseId: data.universityCourseId ?? null,
        collegeCourseId: data.collegeCourseId ?? null,
        startDate: new Date(data.startDate),
        admissionStartDate: data.admissionStartDate ? new Date(data.admissionStartDate) : null,
        admissionEndDate: data.admissionEndDate ? new Date(data.admissionEndDate) : null,
        capacity: data.capacity ?? null,
        status: data.status ?? 'upcoming',
        isActive: data.isActive ?? true,
      },
    });
  }

  async findById(id: string, includeDeleted = false) {
    return prisma.intake.findFirst({
      where: {
        id,
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
      include: {
        academicSession: true,
        course: {
          select: {
            id: true,
            name: true,
            code: true,
            level: true,
          },
        },
        universityCourse: {
          include: {
            university: {
              select: { id: true, name: true, code: true },
            },
            course: {
              select: { id: true, name: true, code: true },
            },
          },
        },
        collegeCourse: {
          include: {
            college: {
              select: { id: true, name: true, code: true },
            },
            course: {
              select: { id: true, name: true, code: true },
            },
          },
        },
      },
    });
  }

  async findAll(filters: IntakeFilterQuery) {
    const where: Prisma.IntakeWhereInput = {};

    if (!filters.includeDeleted) {
      where.deletedAt = null;
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.academicSessionId) {
      where.academicSessionId = filters.academicSessionId;
    }

    if (filters.courseId) {
      where.courseId = filters.courseId;
    }

    if (filters.search) {
      const s = filters.search.trim();
      where.OR = [
        { name: { contains: s } },
        { code: { contains: s } },
      ];
    }

    const { skip, take } = toPrismaSkipTake({
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
    });

    const [total, intakes] = await Promise.all([
      prisma.intake.count({ where }),
      prisma.intake.findMany({
        where,
        skip,
        take,
        orderBy: { startDate: 'desc' },
        include: {
          academicSession: {
            select: { id: true, name: true, code: true, year: true },
          },
          course: {
            select: { id: true, name: true, code: true, level: true },
          },
        },
      }),
    ]);

    return { total, intakes };
  }

  async update(id: string, data: UpdateIntakeDto): Promise<Intake> {
    const updateData: Prisma.IntakeUpdateInput = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.code !== undefined) updateData.code = data.code ? data.code.toUpperCase() : null;
    if (data.academicSessionId !== undefined) {
      updateData.academicSession = { connect: { id: data.academicSessionId } };
    }
    if (data.courseId !== undefined) {
      updateData.course = data.courseId ? { connect: { id: data.courseId } } : { disconnect: true };
    }
    if (data.universityCourseId !== undefined) {
      updateData.universityCourse = data.universityCourseId
        ? { connect: { id: data.universityCourseId } }
        : { disconnect: true };
    }
    if (data.collegeCourseId !== undefined) {
      updateData.collegeCourse = data.collegeCourseId
        ? { connect: { id: data.collegeCourseId } }
        : { disconnect: true };
    }
    if (data.startDate !== undefined) updateData.startDate = new Date(data.startDate);
    if (data.admissionStartDate !== undefined) {
      updateData.admissionStartDate = data.admissionStartDate ? new Date(data.admissionStartDate) : null;
    }
    if (data.admissionEndDate !== undefined) {
      updateData.admissionEndDate = data.admissionEndDate ? new Date(data.admissionEndDate) : null;
    }
    if (data.capacity !== undefined) updateData.capacity = data.capacity;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    return prisma.intake.update({
      where: { id },
      data: updateData,
    });
  }

  async updateStatus(id: string, status: IntakeStatus): Promise<Intake> {
    return prisma.intake.update({
      where: { id },
      data: { status },
    });
  }

  async softDelete(id: string): Promise<Intake> {
    return prisma.intake.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async restore(id: string): Promise<Intake> {
    return prisma.intake.update({
      where: { id },
      data: { deletedAt: null, isActive: true },
    });
  }
}

export const intakesRepository = new IntakesRepository();
