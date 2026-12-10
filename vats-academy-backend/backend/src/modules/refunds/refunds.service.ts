// ============================================================
//  src/modules/refunds/refunds.service.ts
//  Business logic for the Refunds module.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { refundsRepository } from './refunds.repository';
import {
  CreateRefundDto,
  ReviewRefundDto,
  ProcessRefundDto,
  RefundFilter,
} from './refunds.types';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLogInTx } from '../../utils/audit';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class RefundsService {
  async requestRefund(
    dto: CreateRefundDto,
    userId?: string,
    authorizedBranches?: string[] | null,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const payment = await prisma.payment.findUnique({
      where: { id: dto.paymentId },
    });
    if (!payment) {
      throw ApiError.notFound('Payment not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(payment.branchId)) {
      throw ApiError.forbidden('You do not have permission to request a refund for this branch');
    }

    if (payment.status !== 'successful' && payment.status !== 'partially_refunded') {
      throw ApiError.badRequest(`Refund can only be requested for successful payments. Current status: '${payment.status}'`);
    }

    const alreadyRefunded = await refundsRepository.sumProcessedRefundsForPayment(payment.id);
    const maxRefundable = Number(payment.amount) - alreadyRefunded;

    if (dto.amount > maxRefundable) {
      throw ApiError.badRequest(`Refund amount (${dto.amount}) exceeds maximum refundable balance (${maxRefundable})`);
    }

    const refund = await prisma.$transaction(async (tx) => {
      const created = await refundsRepository.create(
        {
          paymentId: payment.id,
          studentId: payment.studentId,
          branchId: payment.branchId,
          amount: dto.amount,
          reason: dto.reason,
          notes: dto.notes,
          requestedById: userId,
        },
        tx,
      );

      if (userId) {
        await recordAuditLogInTx(tx, {
          userId,
          action: 'create',
          module: 'refunds',
          targetId: created.id,
          newData: created as unknown as Record<string, unknown>,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }

      return created;
    });

    return refund;
  }

  async reviewRefund(
    id: string,
    dto: ReviewRefundDto,
    userId?: string,
    authorizedBranches?: string[] | null,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const refund = await refundsRepository.findById(id);
    if (!refund) {
      throw ApiError.notFound('Refund request not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(refund.branchId)) {
      throw ApiError.forbidden('You do not have permission to review this refund');
    }

    if (refund.status !== 'requested') {
      throw ApiError.badRequest(`Refund cannot be reviewed because its status is '${refund.status}'`);
    }

    const newStatus = dto.action === 'approve' ? 'approved' : 'rejected';

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.refund.update({
        where: { id },
        data: {
          status: newStatus,
          approvedById: dto.action === 'approve' ? userId : null,
          approvedAt: dto.action === 'approve' ? new Date() : null,
          rejectionReason: dto.action === 'reject' ? dto.rejectionReason : null,
          notes: dto.notes ? `${refund.notes ?? ''}\n[Review]: ${dto.notes}` : refund.notes,
        },
        include: {
          payment: true,
          student: true,
          approvedBy: true,
        },
      });

      if (userId) {
        await recordAuditLogInTx(tx, {
          userId,
          action: 'edit',
          module: 'refunds',
          targetId: id,
          oldData: refund as unknown as Record<string, unknown>,
          newData: res as unknown as Record<string, unknown>,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }

      return res;
    });

    return updated;
  }

  async processRefund(
    id: string,
    dto: ProcessRefundDto,
    userId?: string,
    authorizedBranches?: string[] | null,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const refund = await refundsRepository.findById(id);
    if (!refund) {
      throw ApiError.notFound('Refund request not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(refund.branchId)) {
      throw ApiError.forbidden('You do not have permission to process this refund');
    }

    if (refund.status !== 'approved') {
      throw ApiError.badRequest(`Only approved refunds can be processed. Current status is '${refund.status}'`);
    }

    const processed = await prisma.$transaction(async (tx) => {
      const refundAmount = Number(refund.amount);

      // 1. Mark refund as processed
      const updatedRefund = await tx.refund.update({
        where: { id },
        data: {
          status: 'processed',
          processedById: userId,
          processedAt: new Date(),
          refundedAt: new Date(),
          refundMethod: dto.refundMethod,
          transactionRef: dto.transactionRef,
          notes: dto.notes ? `${refund.notes ?? ''}\n[Process]: ${dto.notes}` : refund.notes,
        },
      });

      // 2. Check total refunded on payment to update payment status
      const totalRefundedOnPayment = (await tx.refund.findMany({
        where: { paymentId: refund.paymentId, status: { in: ['processed', 'refunded'] } },
        select: { amount: true },
      })).reduce((sum, r) => sum + Number(r.amount), 0);

      const payment = await tx.payment.findUnique({
        where: { id: refund.paymentId },
      });

      if (payment) {
        const paymentAmount = Number(payment.amount);
        const newPaymentStatus = totalRefundedOnPayment >= paymentAmount ? 'refunded' : 'partially_refunded';

        await tx.payment.update({
          where: { id: payment.id },
          data: { status: newPaymentStatus },
        });
      }

      // 3. Reverse installment balances: restore outstanding amount and reduce paid amount
      let remainingRefund = refundAmount;
      const allocations = await tx.paymentAllocation.findMany({
        where: { paymentId: refund.paymentId, installmentId: { not: null } },
        include: { installment: true },
      });

      for (const alloc of allocations) {
        if (remainingRefund <= 0 || !alloc.installment) break;

        const allocAmount = Number(alloc.amount);
        const reversal = Math.min(remainingRefund, allocAmount);
        const newPaid = Math.max(0, Number(alloc.installment.paidAmount) - reversal);
        const newOutstanding = Number(alloc.installment.outstandingAmount) + reversal;
        const newStatus = newPaid === 0 ? 'pending' : 'partially_paid';

        await tx.feeInstallment.update({
          where: { id: alloc.installment.id },
          data: {
            paidAmount: new Prisma.Decimal(newPaid),
            outstandingAmount: new Prisma.Decimal(newOutstanding),
            status: newStatus,
          },
        });

        // Update parent fee allocation
        await tx.studentFeeAllocation.update({
          where: { id: alloc.installment.allocationId },
          data: {
            paidAmount: { decrement: new Prisma.Decimal(reversal) },
            outstandingAmount: { increment: new Prisma.Decimal(reversal) },
            status: 'active',
          },
        });

        remainingRefund -= reversal;
      }

      if (userId) {
        await recordAuditLogInTx(tx, {
          userId,
          action: 'edit',
          module: 'refunds',
          targetId: id,
          oldData: refund as unknown as Record<string, unknown>,
          newData: updatedRefund as unknown as Record<string, unknown>,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }

      return updatedRefund;
    });

    return refundsRepository.findById(processed.id);
  }

  async getById(id: string, authorizedBranches?: string[] | null) {
    const refund = await refundsRepository.findById(id);
    if (!refund) {
      throw ApiError.notFound('Refund not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(refund.branchId)) {
      throw ApiError.forbidden('You do not have permission to view this refund');
    }

    return refund;
  }

  async getAll(query: RefundFilter, authorizedBranches?: string[] | null) {
    const pagination = parsePagination(query);
    const { total, refunds } = await refundsRepository.findAll(
      {
        ...query,
        page: pagination.page,
        limit: pagination.limit,
      },
      authorizedBranches,
    );

    return {
      refunds,
      meta: buildPaginationMeta(total, pagination),
    };
  }
}

export const refundsService = new RefundsService();
