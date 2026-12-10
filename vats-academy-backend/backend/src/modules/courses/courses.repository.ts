// ============================================================
//  src/modules/courses/courses.repository.ts
//  Database access layer for the Course module.
// ============================================================

import { Prisma, Course } from '@prisma/client';
import { prisma } from '../../config/database';
import {
  CreateCourseDto,
  UpdateCourseDto,
  CourseFilterQuery,
  MapUniversityCourseDto,
  MapCollegeCourseDto,
} from './courses.types';
import { toPrismaSkipTake } from '../../utils/pagination';

export class CoursesRepository {
  async create(data: CreateCourseDto): Promise<Course> {
    return prisma.course.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        level: data.level ?? 'undergraduate',
        category: data.category ?? null,
        collegeId: data.collegeId ?? null,
        duration: data.duration ?? 3,
        durationUnit: data.durationUnit ?? 'years',
        totalSemesters: data.totalSemesters ?? null,
        eligibilityCriteria: data.eligibilityCriteria ?? null,
        description: data.description ?? null,
        fees: data.fees !== undefined && data.fees !== null ? new Prisma.Decimal(data.fees) : null,
        isActive: data.isActive ?? true,
      },
    });
  }

  async findById(id: string, includeDeleted = false) {
    return prisma.course.findFirst({
      where: {
        id,
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
      include: {
        college: {
          select: {
            id: true,
            name: true,
            code: true,
            universityId: true,
          },
        },
        universityCourses: {
          where: { deletedAt: null },
          include: {
            university: {
              select: {
                id: true,
                name: true,
                code: true,
                type: true,
              },
            },
          },
        },
        collegeCourses: {
          where: { deletedAt: null },
          include: {
            college: {
              select: {
                id: true,
                name: true,
                code: true,
                university: {
                  select: { id: true, name: true, code: true },
                },
              },
            },
          },
        },
      },
    });
  }

  async findByCode(code: string) {
    return prisma.course.findUnique({
      where: { code: code.toUpperCase() },
    });
  }

  async findAll(filters: CourseFilterQuery) {
    const where: Prisma.CourseWhereInput = {};

    if (!filters.includeDeleted) {
      where.deletedAt = null;
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters.level) {
      where.level = filters.level;
    }

    if (filters.category) {
      where.category = { contains: filters.category };
    }

    if (filters.collegeId) {
      where.OR = [
        { collegeId: filters.collegeId },
        { collegeCourses: { some: { collegeId: filters.collegeId, deletedAt: null } } },
      ];
    }

    if (filters.universityId) {
      where.universityCourses = {
        some: { universityId: filters.universityId, deletedAt: null },
      };
    }

    if (filters.search) {
      const s = filters.search.trim();
      where.OR = [
        { name: { contains: s } },
        { code: { contains: s } },
        { category: { contains: s } },
      ];
    }

    const { skip, take } = toPrismaSkipTake({
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
    });

    const [total, courses] = await Promise.all([
      prisma.course.count({ where }),
      prisma.course.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          college: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          _count: {
            select: {
              universityCourses: { where: { deletedAt: null } },
              collegeCourses: { where: { deletedAt: null } },
            },
          },
        },
      }),
    ]);

    return { total, courses };
  }

  async update(id: string, data: UpdateCourseDto): Promise<Course> {
    const updateData: Prisma.CourseUpdateInput = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.code !== undefined) updateData.code = data.code.toUpperCase();
    if (data.level !== undefined) updateData.level = data.level;
    if (data.category !== undefined) updateData.category = data.category;
    if (data.collegeId !== undefined) {
      updateData.college = data.collegeId ? { connect: { id: data.collegeId } } : { disconnect: true };
    }
    if (data.duration !== undefined) updateData.duration = data.duration;
    if (data.durationUnit !== undefined) updateData.durationUnit = data.durationUnit;
    if (data.totalSemesters !== undefined) updateData.totalSemesters = data.totalSemesters;
    if (data.eligibilityCriteria !== undefined) updateData.eligibilityCriteria = data.eligibilityCriteria;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.fees !== undefined) {
      updateData.fees = data.fees !== null ? new Prisma.Decimal(data.fees) : null;
    }
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    return prisma.course.update({
      where: { id },
      data: updateData,
    });
  }

  async softDelete(id: string): Promise<Course> {
    return prisma.course.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async restore(id: string): Promise<Course> {
    return prisma.course.update({
      where: { id },
      data: { deletedAt: null, isActive: true },
    });
  }

  async mapToUniversity(courseId: string, data: MapUniversityCourseDto) {
    return prisma.universityCourse.upsert({
      where: {
        universityId_courseId: {
          universityId: data.universityId,
          courseId,
        },
      },
      update: {
        fees: new Prisma.Decimal(data.fees),
        duration: data.duration ?? null,
        durationUnit: data.durationUnit ?? null,
        eligibilityCriteria: data.eligibilityCriteria ?? null,
        isActive: data.isActive ?? true,
        deletedAt: null,
      },
      create: {
        universityId: data.universityId,
        courseId,
        fees: new Prisma.Decimal(data.fees),
        duration: data.duration ?? null,
        durationUnit: data.durationUnit ?? null,
        eligibilityCriteria: data.eligibilityCriteria ?? null,
        isActive: data.isActive ?? true,
      },
      include: {
        university: true,
        course: true,
      },
    });
  }

  async mapToCollege(courseId: string, data: MapCollegeCourseDto) {
    return prisma.collegeCourse.upsert({
      where: {
        collegeId_courseId: {
          collegeId: data.collegeId,
          courseId,
        },
      },
      update: {
        fees: new Prisma.Decimal(data.fees),
        duration: data.duration ?? null,
        durationUnit: data.durationUnit ?? null,
        eligibilityCriteria: data.eligibilityCriteria ?? null,
        isActive: data.isActive ?? true,
        deletedAt: null,
      },
      create: {
        collegeId: data.collegeId,
        courseId,
        fees: new Prisma.Decimal(data.fees),
        duration: data.duration ?? null,
        durationUnit: data.durationUnit ?? null,
        eligibilityCriteria: data.eligibilityCriteria ?? null,
        isActive: data.isActive ?? true,
      },
      include: {
        college: true,
        course: true,
      },
    });
  }

  async findUniversityCourseById(id: string) {
    return prisma.universityCourse.findUnique({
      where: { id },
      include: { university: true, course: true },
    });
  }

  async findCollegeCourseById(id: string) {
    return prisma.collegeCourse.findUnique({
      where: { id },
      include: { college: true, course: true },
    });
  }

  async deleteUniversityCourse(id: string) {
    return prisma.universityCourse.delete({
      where: { id },
    });
  }

  async deleteCollegeCourse(id: string) {
    return prisma.collegeCourse.delete({
      where: { id },
    });
  }
}

export const coursesRepository = new CoursesRepository();
