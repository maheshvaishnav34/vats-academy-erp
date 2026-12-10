// ============================================================
//  src/modules/invoices/invoices.service.ts
//  Business logic for the Invoices module.
// ============================================================

import { prisma } from '../../config/database';
import { invoicesRepository } from './invoices.repository';
import {
  CreateInvoiceDto,
  CancelInvoiceDto,
  InvoiceFilter,
} from './invoices.types';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLogInTx } from '../../utils/audit';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class InvoicesService {
  async create(
    dto: CreateInvoiceDto,
    userId?: string,
    authorizedBranches?: string[] | null,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const student = await prisma.student.findUnique({
      where: { id: dto.studentId },
    });
    if (!student) {
      throw ApiError.notFound('Student not found');
    }

    const allocation = await prisma.studentFeeAllocation.findUnique({
      where: { id: dto.allocationId },
      include: {
        installments: {
          where: { status: { in: ['pending', 'partially_paid'] } },
          orderBy: { installmentNo: 'asc' },
        },
        feeStructure: true,
      },
    });
    if (!allocation) {
      throw ApiError.notFound('Student fee allocation not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(allocation.branchId)) {
      throw ApiError.forbidden('You do not have permission to create invoices for this branch');
    }

    // Determine installments to invoice
    let targetInstallments = allocation.installments;
    if (dto.installmentIds && dto.installmentIds.length > 0) {
      targetInstallments = allocation.installments.filter((inst) => dto.installmentIds!.includes(inst.id));
      if (targetInstallments.length === 0) {
        throw ApiError.badRequest('None of the specified installments are eligible for invoicing');
      }
    }

    if (targetInstallments.length === 0) {
      throw ApiError.badRequest('No pending installments available to invoice for this allocation');
    }

    const items = targetInstallments.map((inst) => ({
      installmentId: inst.id,
      description: `Installment #${inst.installmentNo} - Fee Payment`,
      amount: Number(inst.outstandingAmount),
    }));

    const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);
    const dueDate = dto.dueDate ? new Date(dto.dueDate) : targetInstallments[0]!.dueDate;

    const invoice = await prisma.$transaction(async (tx) => {
      const created = await invoicesRepository.create(
        {
          studentId: dto.studentId,
          allocationId: dto.allocationId,
          branchId: allocation.branchId,
          currency: allocation.currency,
          subtotal: totalAmount,
          totalAmount,
          dueDate,
          notes: dto.notes,
          items,
        },
        tx,
      );

      if (userId) {
        await recordAuditLogInTx(tx, {
          userId,
          action: 'create',
          module: 'invoices',
          targetId: created.id,
          newData: created as unknown as Record<string, unknown>,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }

      return created;
    });

    return invoice;
  }

  async getById(id: string, authorizedBranches?: string[] | null) {
    const invoice = await invoicesRepository.findById(id);
    if (!invoice) {
      throw ApiError.notFound('Invoice not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(invoice.branchId)) {
      throw ApiError.forbidden('You do not have permission to view this invoice');
    }

    return invoice;
  }

  async getAll(query: InvoiceFilter, authorizedBranches?: string[] | null) {
    const pagination = parsePagination(query);
    const { total, invoices } = await invoicesRepository.findAll(
      {
        ...query,
        page: pagination.page,
        limit: pagination.limit,
      },
      authorizedBranches,
    );

    return {
      invoices,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async cancel(
    id: string,
    dto: CancelInvoiceDto,
    userId?: string,
    authorizedBranches?: string[] | null,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const invoice = await this.getById(id, authorizedBranches);

    if (Number(invoice.paidAmount) > 0) {
      throw ApiError.badRequest('Cannot cancel an invoice with payments already recorded. Issue a refund instead.');
    }

    if (invoice.status === 'cancelled') {
      throw ApiError.badRequest('Invoice is already cancelled');
    }

    const cancelled = await prisma.$transaction(async (tx) => {
      const res = await invoicesRepository.cancel(id, dto.reason, tx);

      if (userId) {
        await recordAuditLogInTx(tx, {
          userId,
          action: 'edit',
          module: 'invoices',
          targetId: id,
          oldData: invoice as unknown as Record<string, unknown>,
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

export const invoicesService = new InvoicesService();
