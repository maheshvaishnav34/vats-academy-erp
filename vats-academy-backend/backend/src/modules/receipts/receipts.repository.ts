// ============================================================
//  src/modules/receipts/receipts.repository.ts
//  Database repository for the Receipts module.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { ReceiptFilter } from './receipts.types';

export class ReceiptsRepository {
  async findById(id: string) {
    return prisma.receipt.findUnique({
      where: { id },
      include: {
        payment: {
          include: {
            allocations: {
              include: {
                installment: true,
                invoice: true,
              },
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
            address: true,
            course: { select: { id: true, name: true, code: true, duration: true, durationUnit: true, totalSemesters: true } },
            academicSession: { select: { id: true, name: true, code: true } },
            university: { select: { id: true, name: true, code: true } },
            college: { select: { id: true, name: true, code: true } },
          },
        },
        branch: {
          select: {
            id: true,
            name: true,
            code: true,
            address: true,
            phone: true,
            email: true,
          },
        },
        issuedBy: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });
  }

  async findByReceiptNo(receiptNo: string) {
    return prisma.receipt.findUnique({
      where: { receiptNo },
      include: {
        payment: true,
        student: true,
        branch: true,
      },
    });
  }

  async findAll(filter: ReceiptFilter, authorizedBranches?: string[] | null) {
    const where: Prisma.ReceiptWhereInput = {};

    if (authorizedBranches && authorizedBranches.length > 0) {
      where.branchId = { in: authorizedBranches };
    }

    if (filter.branchId) {
      where.branchId = filter.branchId;
    }

    if (filter.studentId) where.studentId = filter.studentId;
    if (filter.paymentId) where.paymentId = filter.paymentId;

    if (filter.fromDate || filter.toDate) {
      where.receiptDate = {};
      if (filter.fromDate) where.receiptDate.gte = new Date(filter.fromDate);
      if (filter.toDate) where.receiptDate.lte = new Date(filter.toDate);
    }

    if (filter.search) {
      where.OR = [
        { receiptNo: { contains: filter.search } },
        { student: { firstName: { contains: filter.search } } },
        { student: { lastName: { contains: filter.search } } },
        { student: { studentCode: { contains: filter.search } } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, receipts] = await Promise.all([
      prisma.receipt.count({ where }),
      prisma.receipt.findMany({
        where,
        skip,
        take: limit,
        orderBy: { receiptDate: 'desc' },
        include: {
          student: {
            select: {
              id: true,
              studentCode: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true,
              course: { select: { id: true, name: true, code: true, duration: true, durationUnit: true, totalSemesters: true } },
              academicSession: { select: { id: true, name: true, code: true } },
              university: { select: { id: true, name: true, code: true } },
              college: { select: { id: true, name: true, code: true } },
            },
          },
          branch: { select: { id: true, name: true, code: true, address: true, phone: true } },
          payment: {
            select: {
              id: true,
              paymentNo: true,
              method: true,
              status: true,
              transactionRef: true,
              paymentDate: true,
              amount: true,
            },
          },
        },
      }),
    ]);

    return { total, receipts };
  }

  async cancel(id: string, reason: string, tx: Prisma.TransactionClient) {
    return tx.receipt.update({
      where: { id },
      data: {
        cancelledAt: new Date(),
        cancelledReason: reason,
      },
      include: {
        payment: true,
        student: true,
      },
    });
  }
}

export const receiptsRepository = new ReceiptsRepository();
