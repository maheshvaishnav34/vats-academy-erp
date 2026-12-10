// ============================================================
//  src/modules/colleges/colleges.repository.ts
//  Database access layer for the College module.
// ============================================================

import { Prisma, College } from '@prisma/client';
import { prisma } from '../../config/database';
import { CreateCollegeDto, UpdateCollegeDto, CollegeFilterQuery } from './colleges.types';
import { toPrismaSkipTake } from '../../utils/pagination';

export class CollegesRepository {
  async create(data: CreateCollegeDto): Promise<College> {
    return prisma.college.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        universityId: data.universityId,
        collegeType: data.collegeType ?? 'affiliated',
        email: data.email ?? null,
        phone: data.phone ?? null,
        website: data.website ?? null,
        address: data.address ?? null,
        city: data.city ?? null,
        state: data.state ?? null,
        country: data.country ?? 'India',
        pincode: data.pincode ?? null,
        isActive: data.isActive ?? true,
      },
    });
  }

  async findById(id: string, includeDeleted = false) {
    return prisma.college.findFirst({
      where: {
        id,
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
      include: {
        university: {
          select: {
            id: true,
            name: true,
            code: true,
            type: true,
            country: true,
          },
        },
        _count: {
          select: {
            collegeCourses: { where: { deletedAt: null } },
          },
        },
      },
    });
  }

  async findByCode(code: string) {
    return prisma.college.findUnique({
      where: { code: code.toUpperCase() },
    });
  }

  async findAll(filters: CollegeFilterQuery) {
    const where: Prisma.CollegeWhereInput = {};

    if (!filters.includeDeleted) {
      where.deletedAt = null;
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters.universityId) {
      where.universityId = filters.universityId;
    }

    if (filters.collegeType) {
      where.collegeType = filters.collegeType;
    }

    if (filters.state) {
      where.state = { contains: filters.state };
    }

    if (filters.city) {
      where.city = { contains: filters.city };
    }

    if (filters.country) {
      where.country = { contains: filters.country };
    }

    if (filters.search) {
      const s = filters.search.trim();
      where.OR = [
        { name: { contains: s } },
        { code: { contains: s } },
        { city: { contains: s } },
        { state: { contains: s } },
      ];
    }

    const { skip, take } = toPrismaSkipTake({
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
    });

    const [total, colleges] = await Promise.all([
      prisma.college.count({ where }),
      prisma.college.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          university: {
            select: {
              id: true,
              name: true,
              code: true,
              type: true,
            },
          },
          _count: {
            select: {
              collegeCourses: { where: { deletedAt: null } },
            },
          },
        },
      }),
    ]);

    return { total, colleges };
  }

  async update(id: string, data: UpdateCollegeDto): Promise<College> {
    const updateData: Prisma.CollegeUpdateInput = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.code !== undefined) updateData.code = data.code.toUpperCase();
    if (data.universityId !== undefined) {
      updateData.university = { connect: { id: data.universityId } };
    }
    if (data.collegeType !== undefined) updateData.collegeType = data.collegeType;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.website !== undefined) updateData.website = data.website;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.city !== undefined) updateData.city = data.city;
    if (data.state !== undefined) updateData.state = data.state;
    if (data.country !== undefined) updateData.country = data.country;
    if (data.pincode !== undefined) updateData.pincode = data.pincode;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    return prisma.college.update({
      where: { id },
      data: updateData,
    });
  }

  async softDelete(id: string): Promise<College> {
    return prisma.college.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async restore(id: string): Promise<College> {
    return prisma.college.update({
      where: { id },
      data: { deletedAt: null, isActive: true },
    });
  }

  async findCoursesByCollegeId(collegeId: string) {
    return prisma.collegeCourse.findMany({
      where: {
        collegeId,
        deletedAt: null,
        course: { deletedAt: null },
      },
      include: {
        course: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

export const collegesRepository = new CollegesRepository();
