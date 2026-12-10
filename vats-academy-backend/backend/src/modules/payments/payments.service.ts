// ============================================================
//  src/modules/payments/payments.service.ts
//  Business logic for the Payments module.
// ============================================================

import { prisma } from '../../config/database';
import { Prisma } from '@prisma/client';
import { paymentsRepository } from './payments.repository';
import {
  CreatePaymentDto,
  VerifyPaymentDto,
  PaymentFilter,
} from './payments.types';
import { ApiError } from '../../utils/ApiError';
import { recordAuditLogInTx } from '../../utils/audit';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';
import { notificationsService } from '../notifications/notifications.service';
import { notificationTriggersService } from '../../services/notificationTriggers.service';

export class PaymentsService {
  async collectPayment(
    dto: CreatePaymentDto,
    userId?: string,
    authorizedBranches?: string[] | null,
    meta?: { ip?: string; userAgent?: string },
  ) {
    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(dto.branchId)) {
      throw ApiError.forbidden('You do not have permission to collect payments for this branch');
    }

    // Idempotency guard: return existing payment without duplicating
    if (dto.idempotencyKey) {
      const existing = await paymentsRepository.findByIdempotencyKey(dto.idempotencyKey);
      if (existing) {
        return existing;
      }
    }

    const student = await prisma.student.findUnique({
      where: { id: dto.studentId },
    });
    if (!student) {
      throw ApiError.notFound('Student not found');
    }

    // Determine initial status based on method
    const isOfflineDeferred = dto.method === 'cheque' || dto.method === 'bank_transfer';
    const status = isOfflineDeferred ? 'pending_verification' : 'successful';

    const payment = await prisma.$transaction(async (tx) => {
      const paymentNo = await paymentsRepository.generatePaymentNo(dto.branchId, tx);

      const createdPayment = await tx.payment.create({
        data: {
          paymentNo,
          studentId: dto.studentId,
          admissionId: dto.admissionId,
          branchId: dto.branchId,
          currency: dto.currency ?? 'INR',
          amount: new Prisma.Decimal(dto.amount),
          method: dto.method ?? 'cash',
          status,
          paymentDate: dto.paymentDate ? new Date(dto.paymentDate) : new Date(),
          transactionRef: dto.transactionRef,
          bankName: dto.bankName,
          chequeDate: dto.chequeDate ? new Date(dto.chequeDate) : null,
          idempotencyKey: dto.idempotencyKey,
          collectedById: userId,
          notes: dto.notes,
        },
      });

      // If successful, settle installments and generate receipt immediately
      if (status === 'successful') {
        await this.settleBalancesAndGenerateReceipt(createdPayment, dto.invoiceId, dto.installmentIds, userId, tx);
      }

      if (userId) {
        await recordAuditLogInTx(tx, {
          userId,
          action: 'create',
          module: 'payments',
          targetId: createdPayment.id,
          newData: createdPayment as unknown as Record<string, unknown>,
          ipAddress: meta?.ip,
          userAgent: meta?.userAgent,
        });
      }

      return createdPayment;
    });

    return paymentsRepository.findById(payment.id);
  }

  async verifyPayment(
    id: string,
    dto: VerifyPaymentDto,
    userId?: string,
    authorizedBranches?: string[] | null,
    meta?: { ip?: string; userAgent?: string },
  ) {
    const payment = await paymentsRepository.findById(id);
    if (!payment) {
      throw ApiError.notFound('Payment not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(payment.branchId)) {
      throw ApiError.forbidden('You do not have permission to verify payments for this branch');
    }

    if (payment.status !== 'pending_verification' && payment.status !== 'initiated') {
      throw ApiError.badRequest(`Payment cannot be verified because its current status is '${payment.status}'`);
    }

    const verifiedPayment = await prisma.$transaction(async (tx) => {
      if (dto.status === 'successful') {
        const updated = await tx.payment.update({
          where: { id },
          data: {
            status: 'successful',
            verifiedById: userId,
            verifiedAt: new Date(),
            clearedAt: new Date(),
            notes: dto.notes ? `${payment.notes ?? ''}\n[Verification]: ${dto.notes}` : payment.notes,
          },
        });

        await this.settleBalancesAndGenerateReceipt(updated, undefined, undefined, userId, tx);

        if (userId) {
          await recordAuditLogInTx(tx, {
            userId,
            action: 'edit',
            module: 'payments',
            targetId: id,
            oldData: payment as unknown as Record<string, unknown>,
            newData: updated as unknown as Record<string, unknown>,
            ipAddress: meta?.ip,
            userAgent: meta?.userAgent,
          });
        }

        return updated;
      } else {
        const updated = await tx.payment.update({
          where: { id },
          data: {
            status: 'failed',
            verifiedById: userId,
            verifiedAt: new Date(),
            notes: dto.notes ? `${payment.notes ?? ''}\n[Rejected]: ${dto.notes}` : payment.notes,
          },
        });

        if (userId) {
          await recordAuditLogInTx(tx, {
            userId,
            action: 'edit',
            module: 'payments',
            targetId: id,
            oldData: payment as unknown as Record<string, unknown>,
            newData: updated as unknown as Record<string, unknown>,
            ipAddress: meta?.ip,
            userAgent: meta?.userAgent,
          });
        }

        return updated;
      }
    });

    return paymentsRepository.findById(verifiedPayment.id);
  }

  private async settleBalancesAndGenerateReceipt(
    payment: { id: string; studentId: string; branchId: string; amount: Prisma.Decimal; method: string | null },
    directInvoiceId?: string,
    directInstallmentIds?: string[],
    userId?: string,
    tx?: Prisma.TransactionClient,
  ) {
    const client = tx ?? prisma;
    const paymentAmount = Number(payment.amount);
    let remainingAmount = paymentAmount;

    // 1. Find unpaid installments for the student
    let installmentsWhere: Prisma.FeeInstallmentWhereInput = {
      allocation: { studentId: payment.studentId },
      status: { in: ['pending', 'partially_paid'] },
    };

    if (directInstallmentIds && directInstallmentIds.length > 0) {
      installmentsWhere = { id: { in: directInstallmentIds } };
    }

    const installments = await client.feeInstallment.findMany({
      where: installmentsWhere,
      orderBy: { dueDate: 'asc' },
      include: { allocation: true },
    });

    // 2. Allocate payment to installments
    for (const inst of installments) {
      if (remainingAmount <= 0) break;

      const outstanding = Number(inst.outstandingAmount);
      const allocated = Math.min(remainingAmount, outstanding);
      const newPaid = Number(inst.paidAmount) + allocated;
      const newOutstanding = outstanding - allocated;
      const newStatus = newOutstanding === 0 ? 'paid' : 'partially_paid';

      await client.feeInstallment.update({
        where: { id: inst.id },
        data: {
          paidAmount: new Prisma.Decimal(newPaid),
          outstandingAmount: new Prisma.Decimal(newOutstanding),
          status: newStatus,
          paidAt: newOutstanding === 0 ? new Date() : null,
        },
      });

      // Update allocation parent
      const newAllocPaid = Number(inst.allocation.paidAmount) + allocated;
      const newAllocOutstanding = Number(inst.allocation.outstandingAmount) - allocated;
      const newAllocStatus = newAllocOutstanding === 0 ? 'completed' : 'active';

      await client.studentFeeAllocation.update({
        where: { id: inst.allocationId },
        data: {
          paidAmount: new Prisma.Decimal(newAllocPaid),
          outstandingAmount: new Prisma.Decimal(newAllocOutstanding),
          status: newAllocStatus,
        },
      });

      // Record PaymentAllocation
      await client.paymentAllocation.create({
        data: {
          paymentId: payment.id,
          installmentId: inst.id,
          amount: new Prisma.Decimal(allocated),
        },
      });

      remainingAmount -= allocated;
    }

    // 3. Settle linked invoice if exists
    if (directInvoiceId) {
      const invoice = await client.invoice.findUnique({
        where: { id: directInvoiceId },
      });
      if (invoice) {
        const invDue = Number(invoice.dueAmount);
        const invAllocated = Math.min(paymentAmount, invDue);
        const newInvPaid = Number(invoice.paidAmount) + invAllocated;
        const newInvDue = invDue - invAllocated;
        const newInvStatus = newInvDue === 0 ? 'paid' : 'partially_paid';

        await client.invoice.update({
          where: { id: directInvoiceId },
          data: {
            paidAmount: new Prisma.Decimal(newInvPaid),
            dueAmount: new Prisma.Decimal(newInvDue),
            status: newInvStatus,
          },
        });

        // Link payment allocation to invoice
        await client.paymentAllocation.create({
          data: {
            paymentId: payment.id,
            invoiceId: directInvoiceId,
            amount: new Prisma.Decimal(invAllocated),
          },
        });
      }
    }

    // 4. Concurrency-safe Receipt creation
    const receiptNo = await paymentsRepository.generateReceiptNo(payment.branchId, client);
    const createdReceipt = await client.receipt.create({
      data: {
        receiptNo,
        paymentId: payment.id,
        studentId: payment.studentId,
        branchId: payment.branchId,
        amount: payment.amount,
        method: payment.method ?? 'cash',
        issuedById: userId,
      },
    });

    // 5. Automated Multi-Channel Notification Trigger (Wireframe Page 3 & 4)
    notificationTriggersService
      .triggerFeeReceiptNotification({ receiptId: createdReceipt.id, branchId: payment.branchId })
      .catch((err) => {
        console.warn('Payment notification dispatch warning:', err.message);
      });
  }

  private async dispatchPaymentNotifications(payment: any, receiptNo: string, client: any) {
    try {
      const student = await client.student.findUnique({
        where: { id: payment.studentId },
        include: { branch: true },
      });
      if (!student) return;

      const studentName = `${student.firstName} ${student.lastName}`;
      const branchName = student.branch?.name || 'Vats Academy';
      const amountStr = `₹${payment.amount}`;

      // WhatsApp Transactional Receipt Template (PDF Page 4 Spec)
      const waBody = `[${branchName}] — Fee received: ${amountStr} for ${student.studentCode} (${studentName}). Mode: ${payment.method}. Receipt: ${receiptNo}. - Vats Academy`;

      await notificationsService.send({
        recipientId: student.userId || student.id,
        recipientPhone: student.phone,
        recipientEmail: student.email || undefined,
        channel: 'whatsapp',
        title: 'Fee Payment Received',
        body: waBody,
        idempotencyKey: `wa-pay-${receiptNo}`,
      });

      // SMTP Email Receipt
      if (student.email) {
        await notificationsService.send({
          recipientId: student.userId || student.id,
          recipientEmail: student.email,
          channel: 'email',
          title: `Official Fee Receipt #${receiptNo} – Vats Academy`,
          body: `Dear ${studentName}, your fee payment of ${amountStr} has been recorded under Receipt #${receiptNo} via ${payment.method}.`,
          idempotencyKey: `email-pay-${receiptNo}`,
        });
      }
    } catch (err: any) {
      console.warn('Failed to dispatch payment notifications:', err.message);
    }
  }

  async getById(id: string, authorizedBranches?: string[] | null) {
    const payment = await paymentsRepository.findById(id);
    if (!payment) {
      throw ApiError.notFound('Payment not found');
    }

    if (authorizedBranches && authorizedBranches.length > 0 && !authorizedBranches.includes(payment.branchId)) {
      throw ApiError.forbidden('You do not have permission to view this payment');
    }

    return payment;
  }

  async getAll(query: PaymentFilter, authorizedBranches?: string[] | null) {
    const pagination = parsePagination(query);
    const { total, payments } = await paymentsRepository.findAll(
      {
        ...query,
        page: pagination.page,
        limit: pagination.limit,
      },
      authorizedBranches,
    );

    return {
      payments,
      meta: buildPaginationMeta(total, pagination),
    };
  }
}

export const paymentsService = new PaymentsService();
