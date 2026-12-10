// ============================================================
//  src/modules/fees/fees.service.ts
//  Business logic for Student Fee Allocations.
// ============================================================

import { prisma } from '../../config/database';
import { feesRepository } from './fees.repository';
import {
  CreateAllocationDto,
  ApplyWaiverDto,
  FeeAllocationFilter,
  InstallmentPlanType,
} from './fees.types';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLogInTx, recordAuditLog } from '../../utils/audit';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class FeesService {
  async createAllocation(
    dto: CreateAllocationDto,
    userId?: string,
    authorizedBranches?: string[] | null,
    meta?: { ip?: string; userAgent?: string },
  ) {
    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(dto.branchId)) {
      throw ApiError.forbidden('You do not have access to allocate fees in this branch');
    }

    const student = await prisma.student.findUnique({
      where: { id: dto.studentId },
    });
    if (!student) {
      throw ApiError.notFound('Student not found');
    }

    const feeStructure = await prisma.feeStructure.findUnique({
      where: { id: dto.feeStructureId },
      include: {
        items: true,
      },
    });
    if (!feeStructure || feeStructure.deletedAt) {
      throw ApiError.notFound('Fee structure not found or inactive');
    }

    // Check if scholarship applied
    let discountAmount = 0;
    let scholarshipRecord = null;
    if (dto.scholarshipId) {
      scholarshipRecord = await prisma.scholarship.findUnique({
        where: { id: dto.scholarshipId },
      });
      if (!scholarshipRecord || scholarshipRecord.deletedAt) {
        throw ApiError.badRequest('Scholarship not found or inactive');
      }
    }

    const grossAmount = Number(feeStructure.totalAmount);

    if (scholarshipRecord) {
      if (scholarshipRecord.type === 'percentage' && scholarshipRecord.discountPct) {
        discountAmount = (grossAmount * Number(scholarshipRecord.discountPct)) / 100;
        if (scholarshipRecord.maxDiscount && discountAmount > Number(scholarshipRecord.maxDiscount)) {
          discountAmount = Number(scholarshipRecord.maxDiscount);
        }
      } else if (scholarshipRecord.discountAmt) {
        discountAmount = Math.min(Number(scholarshipRecord.discountAmt), grossAmount);
      }
    }

    // Round to 2 decimals
    discountAmount = Math.round(discountAmount * 100) / 100;
    const netAmount = Math.round((grossAmount - discountAmount) * 100) / 100;

    // Build items with proportional discount
    const snapshotItems = feeStructure.items.map((item) => {
      const orig = Number(item.amount);
      const ratio = grossAmount > 0 ? orig / grossAmount : 0;
      const itemDiscount = Math.round(discountAmount * ratio * 100) / 100;
      const itemNet = Math.round((orig - itemDiscount) * 100) / 100;
      return {
        feeCategoryId: item.feeCategoryId,
        label: item.label,
        originalAmount: orig,
        discountAmount: itemDiscount,
        netAmount: itemNet,
        isMandatory: item.isMandatory,
      };
    });

    // Build installments schedule
    const installments = this.calculateInstallmentSchedule(
      netAmount,
      dto.planType ?? 'single',
      dto.startDate ? new Date(dto.startDate) : new Date(),
      dto.customInstallments,
    );

    const allocation = await prisma.$transaction(async (tx) => {
      const created = await feesRepository.createAllocationWithTx(
        {
          studentId: dto.studentId,
          admissionId: dto.admissionId,
          feeStructureId: dto.feeStructureId,
          scholarshipId: dto.scholarshipId,
          branchId: dto.branchId,
          academicSessionId: dto.academicSessionId ?? feeStructure.academicSessionId ?? student.academicSessionId ?? undefined,
          currency: feeStructure.currency,
          grossAmount,
          discountAmount,
          netAmount,
          notes: dto.notes,
          items: snapshotItems,
          installments,
        },
        tx,
      );

      if (userId) {
        await recordAuditLogInTx(tx, {
          userId,
          action: 'create',
          module: 'fees',
          targetId: created.id,
          newData: created as unknown as Record<string, unknown>,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }

      return created;
    });

    return allocation;
  }

  private calculateInstallmentSchedule(
    netAmount: number,
    planType: InstallmentPlanType,
    baseDate: Date,
    custom?: Array<{ installmentNo: number; dueDate: string; amount: number }>,
  ) {
    if (planType === 'custom' && custom && custom.length > 0) {
      const customSum = custom.reduce((acc, c) => acc + Number(c.amount), 0);
      if (Math.abs(customSum - netAmount) > 0.05) {
        throw ApiError.badRequest(`Custom installment sum (${customSum}) must equal net fee amount (${netAmount})`);
      }
      return custom.map((c) => ({
        installmentNo: c.installmentNo,
        dueDate: new Date(c.dueDate),
        amount: Math.round(Number(c.amount) * 100) / 100,
      }));
    }

    let count = 1;
    let daysInterval = 0;
    if (planType === 'semester') {
      count = 2;
      daysInterval = 180;
    } else if (planType === 'quarterly') {
      count = 4;
      daysInterval = 90;
    } else if (planType === 'monthly') {
      count = 10;
      daysInterval = 30;
    }

    const baseAmount = Math.floor((netAmount / count) * 100) / 100;
    const installments = [];
    let allocatedTotal = 0;

    for (let i = 1; i <= count; i++) {
      const dueDate = new Date(baseDate.getTime() + (i - 1) * daysInterval * 24 * 60 * 60 * 1000);
      // For the first installment, give 15 days if baseDate is today
      if (i === 1) {
        dueDate.setDate(dueDate.getDate() + 15);
      }

      const isLast = i === count;
      const amount = isLast ? Math.round((netAmount - allocatedTotal) * 100) / 100 : baseAmount;
      allocatedTotal += amount;

      installments.push({
        installmentNo: i,
        dueDate,
        amount,
      });
    }

    return installments;
  }

  async getById(id: string, authorizedBranches?: string[] | null) {
    const allocation = await feesRepository.findById(id);
    if (!allocation) {
      throw ApiError.notFound('Fee allocation not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(allocation.branchId)) {
      throw ApiError.forbidden('You do not have permission to view this fee allocation');
    }

    return allocation;
  }

  async getAll(query: FeeAllocationFilter, authorizedBranches?: string[] | null) {
    const pagination = parsePagination(query);
    const { total, allocations } = await feesRepository.findAll(
      {
        ...query,
        page: pagination.page,
        limit: pagination.limit,
      },
      authorizedBranches,
    );

    return {
      allocations,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async applyWaiver(
    id: string,
    dto: ApplyWaiverDto,
    userId?: string,
    authorizedBranches?: string[] | null,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const existing = await this.getById(id, authorizedBranches);

    const currentOutstanding = Number(existing.outstandingAmount);
    if (dto.waiverAmount > currentOutstanding) {
      throw ApiError.badRequest(`Waiver amount (${dto.waiverAmount}) exceeds outstanding balance (${currentOutstanding})`);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const res = await feesRepository.applyWaiverInTx(id, dto.waiverAmount, dto.waiverReason, tx);

      if (userId) {
        await recordAuditLogInTx(tx, {
          userId,
          action: 'edit',
          module: 'fees',
          targetId: id,
          oldData: existing as unknown as Record<string, unknown>,
          newData: res as unknown as Record<string, unknown>,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }

      return res;
    });

    return updated;
  }

  async getStudentLedger(studentId: string, authorizedBranches?: string[] | null) {
    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        studentCode: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        branchId: true,
      },
    });

    if (!student) {
      throw ApiError.notFound('Student not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(student.branchId)) {
      throw ApiError.forbidden('You do not have permission to view the ledger for this student');
    }

    const [allocations, invoices, payments, refunds] = await Promise.all([
      prisma.studentFeeAllocation.findMany({
        where: { studentId },
        include: {
          feeStructure: true,
          scholarship: true,
          installments: true,
        },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.invoice.findMany({
        where: { studentId },
        include: { items: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.payment.findMany({
        where: { studentId, status: { in: ['successful', 'partially_refunded', 'refunded'] } },
        include: { receipt: true, allocations: true },
        orderBy: { paymentDate: 'asc' },
      }),
      prisma.refund.findMany({
        where: { studentId, status: { in: ['approved', 'processed', 'refunded'] } },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    const totalAllocated = allocations.reduce((sum, a) => sum + Number(a.grossAmount), 0);
    const totalDiscount = allocations.reduce((sum, a) => sum + Number(a.discountAmount), 0);
    const totalWaiver = allocations.reduce((sum, a) => sum + Number(a.waiverAmount), 0);
    const totalNetFee = allocations.reduce((sum, a) => sum + Number(a.netAmount), 0);
    const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalRefunded = refunds.filter(r => r.status === 'processed' || r.status === 'refunded').reduce((sum, r) => sum + Number(r.amount), 0);
    const netPaid = totalPaid - totalRefunded;
    const currentOutstanding = Math.max(0, totalNetFee - netPaid);

    const timeline = [
      ...allocations.map((a) => ({
        type: 'allocation',
        date: a.createdAt,
        reference: a.allocationCode,
        description: `Fee Allocation: ${a.feeStructure.name}`,
        debit: Number(a.netAmount),
        credit: 0,
      })),
      ...payments.map((p) => ({
        type: 'payment',
        date: p.paymentDate,
        reference: p.paymentNo,
        receiptNo: p.receipt?.receiptNo,
        description: `Payment via ${p.method}`,
        debit: 0,
        credit: Number(p.amount),
      })),
      ...refunds.filter(r => r.status === 'processed' || r.status === 'refunded').map((r) => ({
        type: 'refund',
        date: r.refundedAt ?? r.createdAt,
        reference: r.refundNo,
        description: `Refund: ${r.reason ?? ''}`,
        debit: Number(r.amount),
        credit: 0,
      })),
    ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return {
      student,
      summary: {
        totalAllocated,
        totalDiscount,
        totalWaiver,
        totalNetFee,
        totalPaid,
        totalRefunded,
        netPaid,
        currentOutstanding,
      },
      allocations,
      invoices,
      payments,
      refunds,
      timeline,
    };
  }
}

export const feesService = new FeesService();
