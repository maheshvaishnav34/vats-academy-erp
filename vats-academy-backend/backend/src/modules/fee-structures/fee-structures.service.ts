// ============================================================
//  src/modules/fee-structures/fee-structures.service.ts
//  Business logic for Fee Categories and Fee Structures.
// ============================================================

import { feeStructuresRepository } from './fee-structures.repository';
import {
  CreateFeeCategoryDto,
  UpdateFeeCategoryDto,
  FeeCategoryFilter,
  CreateFeeStructureDto,
  UpdateFeeStructureDto,
  FeeStructureFilter,
} from './fee-structures.types';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLog } from '../../utils/audit';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class FeeStructuresService {
  // ─── Categories ───────────────────────────────────────────
  async createCategory(dto: CreateFeeCategoryDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await feeStructuresRepository.findCategoryByCode(dto.code);
    if (existing) {
      throw ApiError.conflict(`Fee category with code '${dto.code.toUpperCase()}' already exists`);
    }

    const category = await feeStructuresRepository.createCategory(dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'create',
        module: 'fee-structures',
        targetId: category.id,
        newData: category as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return category;
  }

  async getCategoryById(id: string) {
    const category = await feeStructuresRepository.findCategoryById(id);
    if (!category) {
      throw ApiError.notFound('Fee category not found');
    }
    return category;
  }

  async getAllCategories(query: FeeCategoryFilter) {
    const pagination = parsePagination(query);
    const { total, categories } = await feeStructuresRepository.findCategories({
      ...query,
      page: pagination.page,
      limit: pagination.limit,
    });

    return {
      categories,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async updateCategory(id: string, dto: UpdateFeeCategoryDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    await this.getCategoryById(id);
    const updated = await feeStructuresRepository.updateCategory(id, dto);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'fee-structures',
        targetId: id,
        newData: updated as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return updated;
  }

  // ─── Fee Structures ───────────────────────────────────────
  async create(dto: CreateFeeStructureDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await feeStructuresRepository.findByCode(dto.code);
    if (existing) {
      throw ApiError.conflict(`Fee structure with code '${dto.code.toUpperCase()}' already exists`);
    }

    // Verify all feeCategoryIds exist
    for (const item of dto.items) {
      const category = await feeStructuresRepository.findCategoryById(item.feeCategoryId);
      if (!category) {
        throw ApiError.badRequest(`Fee category with id '${item.feeCategoryId}' does not exist`);
      }
    }

    // Calculate sum of items
    const totalAmount = dto.items.reduce((sum, item) => sum + Number(item.amount), 0);

    const feeStructure = await feeStructuresRepository.create(dto, totalAmount);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'create',
        module: 'fee-structures',
        targetId: feeStructure.id,
        newData: feeStructure as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return feeStructure;
  }

  async getById(id: string) {
    const feeStructure = await feeStructuresRepository.findById(id);
    if (!feeStructure) {
      throw ApiError.notFound('Fee structure not found');
    }
    return feeStructure;
  }

  async getAll(query: FeeStructureFilter) {
    const pagination = parsePagination(query);
    const { total, feeStructures } = await feeStructuresRepository.findAll({
      ...query,
      page: pagination.page,
      limit: pagination.limit,
    });

    return {
      feeStructures,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async update(id: string, dto: UpdateFeeStructureDto, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await this.getById(id);

    let newTotal: number | undefined;
    if (dto.items) {
      for (const item of dto.items) {
        const category = await feeStructuresRepository.findCategoryById(item.feeCategoryId);
        if (!category) {
          throw ApiError.badRequest(`Fee category with id '${item.feeCategoryId}' does not exist`);
        }
      }
      newTotal = dto.items.reduce((sum, item) => sum + Number(item.amount), 0);
    }

    const allocationCount = await feeStructuresRepository.countAllocations(id);
    const incrementVersion = allocationCount > 0;

    const updated = await feeStructuresRepository.update(id, dto, newTotal, incrementVersion);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'edit',
        module: 'fee-structures',
        targetId: id,
        oldData: existing as unknown as Record<string, unknown>,
        newData: updated as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return updated;
  }

  async delete(id: string, userId?: string, meta?: { ip?: string; userAgent?: string }) {
    const existing = await this.getById(id);
    const deleted = await feeStructuresRepository.softDelete(id);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'delete',
        module: 'fee-structures',
        targetId: id,
        oldData: existing as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return deleted;
  }

  async cloneStructure(
    id: string,
    dto: { targetSessionId: string; name?: string },
    userId?: string,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const source = await this.getById(id);
    const existingForTarget = await feeStructuresRepository.findAll({
      courseId: source.courseId || undefined,
      academicSessionId: dto.targetSessionId,
      limit: 100,
    });

    const nextVersion =
      existingForTarget.feeStructures.length > 0
        ? Math.max(...existingForTarget.feeStructures.map((s: { version: number }) => s.version)) + 1
        : 1;

    const sourceTotal = source.items.reduce((sum: number, item: any) => sum + Number(item.amount), 0);
    const code = `${source.code}_V${nextVersion}_${Date.now().toString().slice(-4)}`;

    const cloned = await feeStructuresRepository.create({
      code,
      name: dto.name || `${source.name} (v${nextVersion})`,
      courseId: source.courseId || undefined,
      academicSessionId: dto.targetSessionId,
      branchId: source.branchId || undefined,
      currency: source.currency,
      items: source.items.map((item: any, idx: number) => ({
        label: item.label,
        amount: Number(item.amount),
        feeCategoryId: item.feeCategoryId,
        isMandatory: item.isMandatory ?? true,
        sortOrder: item.sortOrder ?? idx + 1,
      })),
    }, sourceTotal);

    if (userId) {
      await recordAuditLog({
        userId,
        action: 'create',
        module: 'fee-structures',
        targetId: cloned.id,
        newData: { clonedFromId: id, ...cloned } as unknown as Record<string, unknown>,
        ipAddress: meta?.ip,
        userAgent: meta?.userAgent,
      });
    }

    return cloned;
  }
}

export const feeStructuresService = new FeeStructuresService();
