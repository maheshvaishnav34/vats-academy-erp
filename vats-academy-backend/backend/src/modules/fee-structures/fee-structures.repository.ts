// ============================================================
//  src/modules/fee-structures/fee-structures.repository.ts
//  Database access for Fee Categories and Fee Structures.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import {
  CreateFeeCategoryDto,
  UpdateFeeCategoryDto,
  FeeCategoryFilter,
  CreateFeeStructureDto,
  UpdateFeeStructureDto,
  FeeStructureFilter,
} from './fee-structures.types';

export class FeeStructuresRepository {
  // ─── Categories ───────────────────────────────────────────
  async createCategory(data: CreateFeeCategoryDto) {
    return prisma.feeCategory.create({
      data: {
        name: data.name,
        code: data.code.toUpperCase(),
        description: data.description,
        isActive: data.isActive ?? true,
      },
    });
  }

  async findCategoryByCode(code: string) {
    return prisma.feeCategory.findUnique({
      where: { code: code.toUpperCase() },
    });
  }

  async findCategoryById(id: string) {
    return prisma.feeCategory.findUnique({
      where: { id },
    });
  }

  async findCategories(filter: FeeCategoryFilter) {
    const where: Prisma.FeeCategoryWhereInput = {};

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search } },
        { code: { contains: filter.search } },
      ];
    }

    if (filter.isActive !== undefined) {
      where.isActive = filter.isActive;
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, categories] = await Promise.all([
      prisma.feeCategory.count({ where }),
      prisma.feeCategory.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
      }),
    ]);

    return { total, categories };
  }

  async updateCategory(id: string, data: UpdateFeeCategoryDto) {
    return prisma.feeCategory.update({
      where: { id },
      data,
    });
  }

  // ─── Fee Structures ───────────────────────────────────────
  async create(data: CreateFeeStructureDto, totalAmount: number) {
    return prisma.feeStructure.create({
      data: {
        code: data.code.toUpperCase(),
        name: data.name,
        description: data.description,
        courseId: data.courseId,
        academicSessionId: data.academicSessionId,
        branchId: data.branchId,
        currency: data.currency ?? 'INR',
        totalAmount: new Prisma.Decimal(totalAmount),
        version: 1,
        items: {
          create: data.items.map((item, idx) => ({
            feeCategoryId: item.feeCategoryId,
            label: item.label,
            amount: new Prisma.Decimal(item.amount),
            isMandatory: item.isMandatory ?? true,
            sortOrder: item.sortOrder ?? idx,
          })),
        },
      },
      include: {
        items: {
          include: { feeCategory: true },
          orderBy: { sortOrder: 'asc' },
        },
        course: true,
        academicSession: true,
        branch: true,
      },
    });
  }

  async findByCode(code: string) {
    return prisma.feeStructure.findUnique({
      where: { code: code.toUpperCase() },
      include: {
        items: {
          include: { feeCategory: true },
          orderBy: { sortOrder: 'asc' },
        },
        course: true,
        academicSession: true,
        branch: true,
      },
    });
  }

  async findById(id: string) {
    return prisma.feeStructure.findFirst({
      where: { id, deletedAt: null },
      include: {
        items: {
          include: { feeCategory: true },
          orderBy: { sortOrder: 'asc' },
        },
        course: true,
        academicSession: true,
        branch: true,
      },
    });
  }

  async countAllocations(feeStructureId: string) {
    return prisma.studentFeeAllocation.count({
      where: { feeStructureId },
    });
  }

  async findAll(filter: FeeStructureFilter) {
    const where: Prisma.FeeStructureWhereInput = {
      deletedAt: null,
    };

    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search } },
        { code: { contains: filter.search } },
      ];
    }

    if (filter.courseId) where.courseId = filter.courseId;
    if (filter.academicSessionId) where.academicSessionId = filter.academicSessionId;
    if (filter.branchId) where.branchId = filter.branchId;
    if (filter.isActive !== undefined) where.isActive = filter.isActive;

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, feeStructures] = await Promise.all([
      prisma.feeStructure.count({ where }),
      prisma.feeStructure.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            include: { feeCategory: true },
            orderBy: { sortOrder: 'asc' },
          },
          course: true,
          academicSession: true,
          branch: true,
        },
      }),
    ]);

    return { total, feeStructures };
  }

  async update(id: string, data: UpdateFeeStructureDto, newTotal?: number, incrementVersion = false) {
    return prisma.$transaction(async (tx) => {
      if (data.items) {
        await tx.feeStructureItem.deleteMany({
          where: { feeStructureId: id },
        });

        await tx.feeStructureItem.createMany({
          data: data.items.map((item, idx) => ({
            feeStructureId: id,
            feeCategoryId: item.feeCategoryId,
            label: item.label,
            amount: new Prisma.Decimal(item.amount),
            isMandatory: item.isMandatory ?? true,
            sortOrder: item.sortOrder ?? idx,
          })),
        });
      }

      const updateData: Prisma.FeeStructureUpdateInput = {};
      if (data.name !== undefined) updateData.name = data.name;
      if (data.description !== undefined) updateData.description = data.description;
      if (data.courseId !== undefined) {
        updateData.course = data.courseId ? { connect: { id: data.courseId } } : { disconnect: true };
      }
      if (data.academicSessionId !== undefined) {
        updateData.academicSession = data.academicSessionId ? { connect: { id: data.academicSessionId } } : { disconnect: true };
      }
      if (data.branchId !== undefined) {
        updateData.branch = data.branchId ? { connect: { id: data.branchId } } : { disconnect: true };
      }
      if (data.currency !== undefined) updateData.currency = data.currency;
      if (data.isActive !== undefined) updateData.isActive = data.isActive;
      if (newTotal !== undefined) updateData.totalAmount = new Prisma.Decimal(newTotal);
      if (incrementVersion) updateData.version = { increment: 1 };

      return tx.feeStructure.update({
        where: { id },
        data: updateData,
        include: {
          items: {
            include: { feeCategory: true },
            orderBy: { sortOrder: 'asc' },
          },
          course: true,
          academicSession: true,
          branch: true,
        },
      });
    });
  }

  async softDelete(id: string) {
    return prisma.feeStructure.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    });
  }
}

export const feeStructuresRepository = new FeeStructuresRepository();
