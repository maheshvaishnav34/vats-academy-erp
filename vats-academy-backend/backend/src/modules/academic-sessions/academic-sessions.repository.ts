// ============================================================
//  src/modules/academic-sessions/academic-sessions.repository.ts
//  Database access layer for the Academic Session module.
// ============================================================

import { Prisma, AcademicSession } from '@prisma/client';
import { prisma } from '../../config/database';
import {
  CreateAcademicSessionDto,
  UpdateAcademicSessionDto,
  AcademicSessionFilterQuery,
} from './academic-sessions.types';
import { toPrismaSkipTake } from '../../utils/pagination';

export class AcademicSessionsRepository {
  async create(data: CreateAcademicSessionDto): Promise<AcademicSession> {
    return prisma.academicSession.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        year: data.year,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        isActive: data.isActive ?? true,
      },
    });
  }

  async findById(id: string, includeDeleted = false) {
    return prisma.academicSession.findFirst({
      where: {
        id,
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
      include: {
        intakes: {
          where: { deletedAt: null },
          orderBy: { startDate: 'asc' },
        },
      },
    });
  }

  async findByCode(code: string) {
    return prisma.academicSession.findUnique({
      where: { code: code.toUpperCase() },
    });
  }

  async findAll(filters: AcademicSessionFilterQuery) {
    const where: Prisma.AcademicSessionWhereInput = {};

    if (!filters.includeDeleted) {
      where.deletedAt = null;
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters.year) {
      where.year = filters.year;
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

    const [total, sessions] = await Promise.all([
      prisma.academicSession.count({ where }),
      prisma.academicSession.findMany({
        where,
        skip,
        take,
        orderBy: { startDate: 'desc' },
        include: {
          _count: {
            select: {
              intakes: { where: { deletedAt: null } },
            },
          },
        },
      }),
    ]);

    return { total, sessions };
  }

  async update(id: string, data: UpdateAcademicSessionDto): Promise<AcademicSession> {
    const updateData: Prisma.AcademicSessionUpdateInput = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.code !== undefined) updateData.code = data.code.toUpperCase();
    if (data.year !== undefined) updateData.year = data.year;
    if (data.startDate !== undefined) updateData.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) updateData.endDate = new Date(data.endDate);
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    return prisma.academicSession.update({
      where: { id },
      data: updateData,
    });
  }

  async softDelete(id: string): Promise<AcademicSession> {
    return prisma.academicSession.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async restore(id: string): Promise<AcademicSession> {
    return prisma.academicSession.update({
      where: { id },
      data: { deletedAt: null, isActive: true },
    });
  }
}

export const academicSessionsRepository = new AcademicSessionsRepository();
