// ============================================================
//  src/modules/scholarships/scholarships.repository.ts
//  Database access for the Scholarships module.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import {
  CreateScholarshipDto,
  UpdateScholarshipDto,
  ScholarshipFilter,
} from './scholarships.types';

export class ScholarshipsRepository {
  async create(data: CreateScholarshipDto) {
    return prisma.scholarship.create({
      data: {
        code: data.code.toUpperCase(),
        name: data.name,
        type: data.type ?? 'percentage',
        discountPct: data.discountPct !== undefined ? new Prisma.Decimal(data.discountPct) : null,
        discountAmt: data.discountAmt !== undefined ? new Prisma.Decimal(data.discountAmt) : null,
        maxDiscount: data.maxDiscount !== undefined ? new Prisma.Decimal(data.maxDiscount) : null,
        criteria: data.criteria,
        isActive: data.isActive ?? true,
      },
    });
  }

  async findByCode(code: string) {
    return prisma.scholarship.findUnique({
      where: { code: code.toUpperCase() },
    });
  }

  async findById(id: string) {
    return prisma.scholarship.findFirst({
      where: { id, deletedAt: null },
    });
  }

  async findAll(filter: ScholarshipFilter) {
    const where: Prisma.ScholarshipWhereInput = {
      deletedAt: null,
    };

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search } },
        { code: { contains: filter.search } },
      ];
    }

    if (filter.type) where.type = filter.type;
    if (filter.isActive !== undefined) where.isActive = filter.isActive;

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, scholarships] = await Promise.all([
      prisma.scholarship.count({ where }),
      prisma.scholarship.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return { total, scholarships };
  }

  async update(id: string, data: UpdateScholarshipDto) {
    const updateData: Prisma.ScholarshipUpdateInput = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.type !== undefined) updateData.type = data.type;
    if (data.discountPct !== undefined) updateData.discountPct = new Prisma.Decimal(data.discountPct);
    if (data.discountAmt !== undefined) updateData.discountAmt = new Prisma.Decimal(data.discountAmt);
    if (data.maxDiscount !== undefined) {
      updateData.maxDiscount = data.maxDiscount !== null ? new Prisma.Decimal(data.maxDiscount) : null;
    }
    if (data.criteria !== undefined) updateData.criteria = data.criteria;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    return prisma.scholarship.update({
      where: { id },
      data: updateData,
    });
  }

  async softDelete(id: string) {
    return prisma.scholarship.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    });
  }
}

export const scholarshipsRepository = new ScholarshipsRepository();
