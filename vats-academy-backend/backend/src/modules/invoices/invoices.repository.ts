// ============================================================
//  src/modules/invoices/invoices.repository.ts
//  Database repository for the Invoices module.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { InvoiceFilter } from './invoices.types';

export class InvoicesRepository {
  async generateInvoiceNo(branchId: string, tx: Prisma.TransactionClient): Promise<string> {
    const branch = await tx.branch.findUnique({
      where: { id: branchId },
      select: { code: true },
    });
    const branchCode = (branch?.code || 'BR').toUpperCase();
    const year = new Date().getFullYear();

    const sequence = await tx.invoiceCodeSequence.upsert({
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
    return `INV-${year}-${branchCode}-${paddedSeq}`;
  }

  async create(
    params: {
      studentId: string;
      allocationId: string;
      branchId: string;
      currency?: string;
      subtotal: number;
      totalAmount: number;
      dueDate: Date;
      notes?: string;
      items: Array<{
        installmentId?: string;
        description: string;
        amount: number;
      }>;
    },
    tx: Prisma.TransactionClient,
  ) {
    const invoiceNo = await this.generateInvoiceNo(params.branchId, tx);

    return tx.invoice.create({
      data: {
        invoiceNo,
        studentId: params.studentId,
        allocationId: params.allocationId,
        branchId: params.branchId,
        currency: params.currency ?? 'INR',
        subtotal: new Prisma.Decimal(params.subtotal),
        totalAmount: new Prisma.Decimal(params.totalAmount),
        paidAmount: new Prisma.Decimal(0),
        dueAmount: new Prisma.Decimal(params.totalAmount),
        status: 'issued',
        dueDate: params.dueDate,
        issuedAt: new Date(),
        notes: params.notes,
        items: {
          create: params.items.map((item) => ({
            installmentId: item.installmentId,
            description: item.description,
            amount: new Prisma.Decimal(item.amount),
          })),
        },
      },
      include: {
        items: {
          include: { installment: true },
        },
        student: true,
        allocation: true,
        branch: true,
      },
    });
  }

  async findById(id: string) {
    return prisma.invoice.findUnique({
      where: { id },
      include: {
        items: {
          include: { installment: true },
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
        allocation: {
          include: {
            feeStructure: true,
            scholarship: true,
          },
        },
        branch: true,
        payments: {
          include: {
            payment: true,
          },
        },
      },
    });
  }

  async findByInvoiceNo(invoiceNo: string) {
    return prisma.invoice.findUnique({
      where: { invoiceNo },
      include: {
        items: true,
        student: true,
        branch: true,
      },
    });
  }

  async findAll(filter: InvoiceFilter, authorizedBranches?: string[] | null) {
    const where: Prisma.InvoiceWhereInput = {};

    if (authorizedBranches && authorizedBranches.length > 0) {
      where.branchId = { in: authorizedBranches };
    }

    if (filter.branchId) {
      where.branchId = filter.branchId;
    }

    if (filter.studentId) where.studentId = filter.studentId;
    if (filter.allocationId) where.allocationId = filter.allocationId;
    if (filter.status) where.status = filter.status;

    if (filter.search) {
      where.OR = [
        { invoiceNo: { contains: filter.search } },
        { student: { firstName: { contains: filter.search } } },
        { student: { lastName: { contains: filter.search } } },
        { student: { studentCode: { contains: filter.search } } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, invoices] = await Promise.all([
      prisma.invoice.count({ where }),
      prisma.invoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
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

    return { total, invoices };
  }

  async cancel(id: string, reason: string, tx: Prisma.TransactionClient) {
    return tx.invoice.update({
      where: { id },
      data: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelledReason: reason,
      },
      include: {
        items: true,
        student: true,
      },
    });
  }
}

export const invoicesRepository = new InvoicesRepository();
