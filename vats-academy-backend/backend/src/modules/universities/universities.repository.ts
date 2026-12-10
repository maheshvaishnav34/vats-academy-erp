// ============================================================
//  src/modules/universities/universities.repository.ts
//  Database access layer for the University module.
// ============================================================

import { Prisma, University } from '@prisma/client';
import { prisma } from '../../config/database';
import { CreateUniversityDto, UpdateUniversityDto, UniversityFilterQuery } from './universities.types';
import { toPrismaSkipTake } from '../../utils/pagination';

export class UniversitiesRepository {
  async create(data: CreateUniversityDto): Promise<University> {
    return prisma.university.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        type: data.type ?? 'private',
        email: data.email ?? null,
        phone: data.phone ?? null,
        website: data.website ?? null,
        logo: data.logo ?? null,
        image: data.image ?? null,
        address: data.address ?? null,
        city: data.city ?? null,
        state: data.state ?? null,
        country: data.country ?? 'India',
        pincode: data.pincode ?? null,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        accreditation: data.accreditation ? (data.accreditation as Prisma.InputJsonValue) : Prisma.JsonNull,
        affiliationDetails: data.affiliationDetails ?? null,
        about: data.about ?? null,
        isActive: data.isActive ?? true,
      },
    });
  }

  async findById(id: string, includeDeleted = false) {
    return prisma.university.findFirst({
      where: {
        id,
        ...(includeDeleted ? {} : { deletedAt: null }),
      },
      include: {
        _count: {
          select: {
            colleges: { where: { deletedAt: null } },
            universityCourses: { where: { deletedAt: null } },
          },
        },
      },
    });
  }

  async findByCode(code: string) {
    return prisma.university.findUnique({
      where: { code: code.toUpperCase() },
    });
  }

  async findAll(filters: UniversityFilterQuery) {
    const where: Prisma.UniversityWhereInput = {};

    if (!filters.includeDeleted) {
      where.deletedAt = null;
    }

    if (filters.isActive !== undefined) {
      where.isActive = filters.isActive;
    }

    if (filters.type) {
      where.type = filters.type;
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

    const [total, universities] = await Promise.all([
      prisma.university.count({ where }),
      prisma.university.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: {
              colleges: { where: { deletedAt: null } },
              universityCourses: { where: { deletedAt: null } },
            },
          },
        },
      }),
    ]);

    return { total, universities };
  }

  async update(id: string, data: UpdateUniversityDto): Promise<University> {
    const updateData: Prisma.UniversityUpdateInput = {};

    if (data.name !== undefined) updateData.name = data.name;
    if (data.code !== undefined) updateData.code = data.code.toUpperCase();
    if (data.type !== undefined) updateData.type = data.type;
    if (data.email !== undefined) updateData.email = data.email;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.website !== undefined) updateData.website = data.website;
    if (data.logo !== undefined) updateData.logo = data.logo;
    if (data.image !== undefined) updateData.image = data.image;
    if (data.address !== undefined) updateData.address = data.address;
    if (data.city !== undefined) updateData.city = data.city;
    if (data.state !== undefined) updateData.state = data.state;
    if (data.country !== undefined) updateData.country = data.country;
    if (data.pincode !== undefined) updateData.pincode = data.pincode;
    if (data.latitude !== undefined) updateData.latitude = data.latitude;
    if (data.longitude !== undefined) updateData.longitude = data.longitude;
    if (data.about !== undefined) updateData.about = data.about;
    if (data.accreditation !== undefined) {
      updateData.accreditation = data.accreditation
        ? (data.accreditation as Prisma.InputJsonValue)
        : Prisma.JsonNull;
    }
    if (data.affiliationDetails !== undefined) {
      updateData.affiliationDetails = data.affiliationDetails;
    }
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    return prisma.university.update({
      where: { id },
      data: updateData,
    });
  }

  async softDelete(id: string): Promise<University> {
    return prisma.university.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async restore(id: string): Promise<University> {
    return prisma.university.update({
      where: { id },
      data: { deletedAt: null, isActive: true },
    });
  }

  async findCollegesByUniversityId(universityId: string, page = 1, limit = 20) {
    const { skip, take } = toPrismaSkipTake({ page, limit });
    const where: Prisma.CollegeWhereInput = {
      universityId,
      deletedAt: null,
    };

    const [total, colleges] = await Promise.all([
      prisma.college.count({ where }),
      prisma.college.findMany({
        where,
        skip,
        take,
        orderBy: { name: 'asc' },
      }),
    ]);

    return { total, colleges };
  }

  async findCoursesByUniversityId(universityId: string) {
    return prisma.universityCourse.findMany({
      where: {
        universityId,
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

export const universitiesRepository = new UniversitiesRepository();
