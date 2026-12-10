// ============================================================
//  src/modules/receipts/receipts.service.ts
//  Business logic for the Receipts module.
// ============================================================

import { prisma } from '../../config/database';
import { receiptsRepository } from './receipts.repository';
import { CancelReceiptDto, ReceiptFilter } from './receipts.types';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLogInTx } from '../../utils/audit';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class ReceiptsService {
  async getById(id: string, authorizedBranches?: string[] | null) {
    const receipt = await receiptsRepository.findById(id);
    if (!receipt) {
      throw ApiError.notFound('Receipt not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(receipt.branchId)) {
      throw ApiError.forbidden('You do not have permission to view this receipt');
    }

    return receipt;
  }

  async getAll(query: ReceiptFilter, authorizedBranches?: string[] | null) {
    const pagination = parsePagination(query);
    const { total, receipts } = await receiptsRepository.findAll(
      {
        ...query,
        page: pagination.page,
        limit: pagination.limit,
      },
      authorizedBranches,
    );

    return {
      receipts,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async cancel(
    id: string,
    dto: CancelReceiptDto,
    userId?: string,
    authorizedBranches?: string[] | null,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const receipt = await this.getById(id, authorizedBranches);

    if (receipt.cancelledAt) {
      throw ApiError.badRequest('Receipt is already cancelled');
    }

    const cancelled = await prisma.$transaction(async (tx) => {
      const res = await receiptsRepository.cancel(id, dto.reason, tx);

      if (userId) {
        await recordAuditLogInTx(tx, {
          userId,
          action: 'edit',
          module: 'receipts',
          targetId: id,
          oldData: receipt as unknown as Record<string, unknown>,
          newData: res as unknown as Record<string, unknown>,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }

      return res;
    });

    return cancelled;
  }
}

export const receiptsService = new ReceiptsService();
