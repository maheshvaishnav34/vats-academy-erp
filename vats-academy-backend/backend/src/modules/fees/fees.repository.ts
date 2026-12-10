// ============================================================
//  src/modules/fees/fees.repository.ts
//  Database repository for Student Fee Allocations.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { FeeAllocationFilter } from './fees.types';
import { ApiError } from '../../utils/ApiError';

export class FeesRepository {
  async generateAllocationCode(branchId: string, tx: Prisma.TransactionClient): Promise<string> {
    const branch = await tx.branch.findUnique({
      where: { id: branchId },
      select: { code: true },
    });
    const branchCode = (branch?.code || 'BR').toUpperCase();
    const year = new Date().getFullYear();

    const sequence = await tx.feeAllocationCodeSequence.upsert({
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
    return `SFA-${year}-${branchCode}-${paddedSeq}`;
  }

  async createAllocationWithTx(
    params: {
      studentId: string;
      admissionId?: string;
      feeStructureId: string;
      scholarshipId?: string;
      branchId: string;
      academicSessionId?: string;
      currency?: string;
      grossAmount: number;
      discountAmount: number;
      netAmount: number;
      notes?: string;
      items: Array<{
        feeCategoryId?: string;
        label: string;
        originalAmount: number;
        discountAmount: number;
        netAmount: number;
        isMandatory: boolean;
      }>;
      installments: Array<{
        installmentNo: number;
        dueDate: Date;
        amount: number;
      }>;
    },
    tx: Prisma.TransactionClient,
  ) {
    const allocationCode = await this.generateAllocationCode(params.branchId, tx);

    return tx.studentFeeAllocation.create({
      data: {
        allocationCode,
        studentId: params.studentId,
        admissionId: params.admissionId,
        feeStructureId: params.feeStructureId,
        scholarshipId: params.scholarshipId,
        branchId: params.branchId,
        academicSessionId: params.academicSessionId,
        currency: params.currency ?? 'INR',
        grossAmount: new Prisma.Decimal(params.grossAmount),
        discountAmount: new Prisma.Decimal(params.discountAmount),
        netAmount: new Prisma.Decimal(params.netAmount),
        paidAmount: new Prisma.Decimal(0),
        outstandingAmount: new Prisma.Decimal(params.netAmount),
        waiverAmount: new Prisma.Decimal(0),
        status: 'active',
        notes: params.notes,
        items: {
          create: params.items.map((item) => ({
            feeCategoryId: item.feeCategoryId,
            label: item.label,
            originalAmount: new Prisma.Decimal(item.originalAmount),
            discountAmount: new Prisma.Decimal(item.discountAmount),
            netAmount: new Prisma.Decimal(item.netAmount),
            isMandatory: item.isMandatory,
          })),
        },
        installments: {
          create: params.installments.map((inst) => ({
            installmentNo: inst.installmentNo,
            dueDate: inst.dueDate,
            amount: new Prisma.Decimal(inst.amount),
            paidAmount: new Prisma.Decimal(0),
            outstandingAmount: new Prisma.Decimal(inst.amount),
            lateFee: new Prisma.Decimal(0),
            status: 'pending',
          })),
        },
      },
      include: {
        items: true,
        installments: { orderBy: { installmentNo: 'asc' } },
        student: true,
        feeStructure: true,
        scholarship: true,
        branch: true,
      },
    });
  }

  async findById(id: string) {
    return prisma.studentFeeAllocation.findUnique({
      where: { id },
      include: {
        items: true,
        installments: { orderBy: { installmentNo: 'asc' } },
        student: true,
        feeStructure: true,
        scholarship: true,
        branch: true,
        invoices: {
          include: { items: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
  }

  async findByAllocationCode(code: string) {
    return prisma.studentFeeAllocation.findUnique({
      where: { allocationCode: code },
      include: {
        items: true,
        installments: { orderBy: { installmentNo: 'asc' } },
        student: true,
        feeStructure: true,
        scholarship: true,
        branch: true,
      },
    });
  }

  async findAll(filter: FeeAllocationFilter, authorizedBranches?: string[] | null) {
    const where: Prisma.StudentFeeAllocationWhereInput = {};

    if (authorizedBranches && authorizedBranches.length > 0) {
      where.branchId = { in: authorizedBranches };
    }

    if (filter.branchId) {
      where.branchId = filter.branchId;
    }

    if (filter.studentId) where.studentId = filter.studentId;
    if (filter.feeStructureId) where.feeStructureId = filter.feeStructureId;
    if (filter.status) where.status = filter.status;

    if (filter.search) {
      where.OR = [
        { allocationCode: { contains: filter.search } },
        { student: { firstName: { contains: filter.search } } },
        { student: { lastName: { contains: filter.search } } },
        { student: { studentCode: { contains: filter.search } } },
      ];
    }

    const page = filter.page ?? 1;
    const limit = filter.limit ?? 20;
    const skip = (page - 1) * limit;

    const [total, allocations] = await Promise.all([
      prisma.studentFeeAllocation.count({ where }),
      prisma.studentFeeAllocation.findMany({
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
          feeStructure: { select: { id: true, name: true, code: true } },
          scholarship: { select: { id: true, name: true, code: true } },
          branch: { select: { id: true, name: true, code: true } },
          installments: { orderBy: { installmentNo: 'asc' } },
        },
      }),
    ]);

    return { total, allocations };
  }

  async applyWaiverInTx(
    allocationId: string,
    waiverAmount: number,
    waiverReason: string,
    tx: Prisma.TransactionClient,
  ) {
    const allocation = await tx.studentFeeAllocation.findUnique({
      where: { id: allocationId },
      include: {
        installments: {
          where: { status: { in: ['pending', 'partially_paid'] } },
          orderBy: { installmentNo: 'desc' },
        },
      },
    });

    if (!allocation) {
      throw ApiError.notFound('Allocation not found');
    }

    const currentOutstanding = Number(allocation.outstandingAmount);
    if (waiverAmount > currentOutstanding) {
      throw ApiError.badRequest(`Waiver amount (${waiverAmount}) exceeds outstanding balance (${currentOutstanding})`);
    }

    // Distribute waiver backwards across unpaid installments
    let remainingWaiver = waiverAmount;
    for (const inst of allocation.installments) {
      if (remainingWaiver <= 0) break;
      const instOutstanding = Number(inst.outstandingAmount);
      const deduct = Math.min(remainingWaiver, instOutstanding);
      const newInstOutstanding = instOutstanding - deduct;
      const newInstAmount = Number(inst.amount) - deduct;
      const newStatus = newInstOutstanding === 0 && Number(inst.paidAmount) > 0 ? 'paid' : (newInstOutstanding === 0 ? 'waived' : inst.status);

      await tx.feeInstallment.update({
        where: { id: inst.id },
        data: {
          amount: new Prisma.Decimal(newInstAmount),
          outstandingAmount: new Prisma.Decimal(newInstOutstanding),
          status: newStatus,
        },
      });

      remainingWaiver -= deduct;
    }

    const newWaiverTotal = Number(allocation.waiverAmount) + waiverAmount;
    const newNetAmount = Number(allocation.netAmount) - waiverAmount;
    const newOutstanding = currentOutstanding - waiverAmount;
    const newStatus = newOutstanding === 0 ? 'completed' : allocation.status;

    return tx.studentFeeAllocation.update({
      where: { id: allocationId },
      data: {
        waiverAmount: new Prisma.Decimal(newWaiverTotal),
        netAmount: new Prisma.Decimal(newNetAmount),
        outstandingAmount: new Prisma.Decimal(newOutstanding),
        waiverReason: allocation.waiverReason ? `${allocation.waiverReason}; ${waiverReason}` : waiverReason,
        status: newStatus,
      },
      include: {
        items: true,
        installments: { orderBy: { installmentNo: 'asc' } },
        student: true,
        feeStructure: true,
        scholarship: true,
      },
    });
  }
}

export const feesRepository = new FeesRepository();
