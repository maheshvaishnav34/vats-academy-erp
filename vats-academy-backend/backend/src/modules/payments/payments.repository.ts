// ============================================================
//  src/modules/payments/payments.repository.ts
//  Database repository for the Payments module.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { PaymentFilter } from './payments.types';

export class PaymentsRepository {
  async generatePaymentNo(branchId: string, tx: Prisma.TransactionClient): Promise<string> {
    const branch = await tx.branch.findUnique({
      where: { id: branchId },
      select: { code: true },
    });
    const branchCode = (branch?.code || 'BR').toUpperCase();
    const year = new Date().getFullYear();

    const sequence = await tx.paymentCodeSequence.upsert({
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
    return `PAY-${year}-${branchCode}-${paddedSeq}`;
  }

  async generateReceiptNo(branchId: string, tx: Prisma.TransactionClient): Promise<string> {
    const branch = await tx.branch.findUnique({
      where: { id: branchId },
      select: { code: true },
    });
    const branchCode = (branch?.code || 'BR').toUpperCase();
    const year = new Date().getFullYear();

    const sequence = await tx.receiptCodeSequence.upsert({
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
    return `REC-${year}-${branchCode}-${paddedSeq}`;
  }

  async findByIdempotencyKey(key: string) {
    return prisma.payment.findUnique({
      where: { idempotencyKey: key },
      include: {
        receipt: true,
        allocations: true,
        student: true,
        branch: true,
      },
    });
  }

  async findById(id: string) {
    return prisma.payment.findUnique({
      where: { id },
      include: {
        receipt: true,
        allocations: {
          include: {
            installment: true,
            invoice: true,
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
        collectedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        verifiedBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        refunds: true,
      },
    });
  }

  async findAll(filter: PaymentFilter, authorizedBranches?: string[] | null) {
    const where: Prisma.PaymentWhereInput = {};

    if (authorizedBranches && authorizedBranches.length > 0) {
      where.branchId = { in: authorizedBranches };
    }

    if (filter.branchId) {
      where.branchId = filter.branchId;
    }

    if (filter.studentId) where.studentId = filter.studentId;
    if (filter.status) where.status = filter.status;
    if (filter.method) where.method = filter.method;

    if (filter.fromDate || filter.toDate) {
      where.paymentDate = {};
      if (filter.fromDate) where.paymentDate.gte = new Date(filter.fromDate);
      if (filter.toDate) where.paymentDate.lte = new Date(filter.toDate);
    }

    if (filter.search) {
      where.OR = [
        { paymentNo: { contains: filter.search } },
        { transactionRef: { contains: filter.search } },
        { student: { firstName: { contains: filter.search } } },
        { student: { lastName: { contains: filter.search } } },
        { student: { studentCode: { contains: filter.search } } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, payments] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          receipt: true,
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
        },
      }),
    ]);

    return { total, payments };
  }
}

export const paymentsRepository = new PaymentsRepository();
