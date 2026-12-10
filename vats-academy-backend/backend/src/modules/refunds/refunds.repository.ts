// ============================================================
//  src/modules/refunds/refunds.repository.ts
//  Database repository for the Refunds module.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { RefundFilter } from './refunds.types';

export class RefundsRepository {
  async generateRefundNo(branchId: string, tx: Prisma.TransactionClient): Promise<string> {
    const branch = await tx.branch.findUnique({
      where: { id: branchId },
      select: { code: true },
    });
    const branchCode = (branch?.code || 'BR').toUpperCase();
    const year = new Date().getFullYear();

    const sequence = await tx.refundCodeSequence.upsert({
      where: {
        branchId_year: { branchId, year },
      },
      update: {
        lastSequence: { increment: 1 },
      },
      create: {
        branchId,
        year,
        lastSequence: 1,
      },
    });

    const paddedSeq = String(sequence.lastSequence).padStart(4, '0');
    return `REF-${year}-${branchCode}-${paddedSeq}`;
  }

  async create(
    params: {
      paymentId: string;
      studentId: string;
      branchId: string;
      amount: number;
      reason: string;
      notes?: string;
      requestedById?: string;
    },
    tx: Prisma.TransactionClient,
  ) {
    const refundNo = await this.generateRefundNo(params.branchId, tx);

    return tx.refund.create({
      data: {
        refundNo,
        paymentId: params.paymentId,
        studentId: params.studentId,
        branchId: params.branchId,
        amount: new Prisma.Decimal(params.amount),
        reason: params.reason,
        status: 'requested',
        notes: params.notes,
        requestedById: params.requestedById,
      },
      include: {
        payment: true,
        student: true,
        branch: true,
        requestedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }

  async findById(id: string) {
    return prisma.refund.findUnique({
      where: { id },
      include: {
        payment: {
          include: {
            allocations: {
              include: { installment: true },
            },
          },
        },
        student: {
          select: {
            id: true,
            studentCode: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
          },
        },
        branch: { select: { id: true, name: true, code: true } },
        requestedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        approvedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        processedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });
  }

  async sumProcessedRefundsForPayment(paymentId: string): Promise<number> {
    const refunds = await prisma.refund.findMany({
      where: {
        paymentId,
        status: { in: ['approved', 'processed', 'refunded'] },
      },
      select: { amount: true },
    });

    return refunds.reduce((sum, r) => sum + Number(r.amount), 0);
  }

  async findAll(filter: RefundFilter, authorizedBranches?: string[] | null) {
    const where: Prisma.RefundWhereInput = {};

    if (authorizedBranches && authorizedBranches.length > 0) {
      where.branchId = { in: authorizedBranches };
    }

    if (filter.branchId) {
      where.branchId = filter.branchId;
    }

    if (filter.paymentId) where.paymentId = filter.paymentId;
    if (filter.studentId) where.studentId = filter.studentId;
    if (filter.status) where.status = filter.status;

    if (filter.fromDate || filter.toDate) {
      where.createdAt = {};
      if (filter.fromDate) where.createdAt.gte = new Date(filter.fromDate);
      if (filter.toDate) where.createdAt.lte = new Date(filter.toDate);
    }

    if (filter.search) {
      where.OR = [
        { refundNo: { contains: filter.search } },
        { reason: { contains: filter.search } },
        { student: { firstName: { contains: filter.search } } },
        { student: { lastName: { contains: filter.search } } },
        { student: { studentCode: { contains: filter.search } } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, refunds] = await Promise.all([
      prisma.refund.count({ where }),
      prisma.refund.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          student: {
            select: {
              id: true,
              studentCode: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
            },
          },
          branch: { select: { id: true, name: true, code: true } },
          payment: { select: { id: true, paymentNo: true, amount: true } },
        },
      }),
    ]);

    return { total, refunds };
  }
}

export const refundsRepository = new RefundsRepository();
