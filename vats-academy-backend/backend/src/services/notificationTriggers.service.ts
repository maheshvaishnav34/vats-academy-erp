// ============================================================
//  src/services/notificationTriggers.service.ts
//  Central Event Trigger & Multi-Channel Notification Orchestrator.
//  Dispatches automated WhatsApp Business & SMTP Email messages
//  for Student Admissions, Fee Collections, Reminders, and
//  Management Alerts with full idempotency and delivery logging.
// ============================================================

import { prisma } from '../config/database';
import { whatsappService } from './whatsapp.service';
import { emailService } from './email.service';
import { logger } from '../utils/logger';

export class NotificationTriggersService {
  /**
   * 1. Admission Confirmation Trigger (Student WhatsApp & Email + Manager Alert)
   */
  async triggerAdmissionConfirmation(params: {
    studentId: string;
    admissionId?: string;
    branchId?: string;
  }): Promise<{ studentNotified: boolean; managerAlerted: boolean }> {
    try {
      const student = await prisma.student.findUnique({
        where: { id: params.studentId },
        include: {
          course: true,
          academicSession: true,
          branch: true,
        },
      });

      if (!student) {
        logger.warn(`[Trigger] Student ${params.studentId} not found for admission confirmation`);
        return { studentNotified: false, managerAlerted: false };
      }

      const branchName = student.branch?.name || 'Vats Academy Regional Campus';
      const courseName = student.course?.name || 'Higher Education Program';
      const sessionName = student.academicSession?.name || 'Academic Session 2026-27';
      const studentName = `${student.firstName} ${student.lastName || ''}`.trim();
      const idempotencyKey = `ADM-CONFIRM-${student.id}`;

      // A. Student Email Notification
      if (student.email) {
        const emailTemplate = emailService.buildAdmissionConfirmationEmail({
          studentName,
          studentCode: student.studentCode,
          courseName,
          sessionName,
          branchName,
        });

        await emailService.send({
          to: student.email,
          subject: emailTemplate.subject,
          html: emailTemplate.html,
          text: emailTemplate.text,
          branchId: student.branchId,
          idempotencyKey: `${idempotencyKey}-EMAIL`,
          event: 'Admission Confirmation',
        });
      }

      // B. Student WhatsApp Notification
      if (student.phone) {
        await whatsappService.sendTemplate({
          to: student.phone,
          templateName: 'admission_confirmation',
          bodyParameters: [
            studentName,
            student.studentCode,
            courseName,
            sessionName,
            branchName,
          ],
          branchId: student.branchId,
          idempotencyKey: `${idempotencyKey}-WA`,
          metadata: { studentId: student.id, courseId: student.courseId },
        });
      }

      // C. Management Alert to Branch Manager
      let managerAlerted = false;
      if (student.branch?.managerId) {
        const manager = await prisma.user.findUnique({
          where: { id: student.branch.managerId },
          select: { email: true, phone: true, firstName: true },
        });

        if (manager?.email) {
          const alert = emailService.buildManagementAlertEmail({
            title: `New Student Admission Confirmed: ${studentName}`,
            message: `Student ${studentName} (${student.studentCode}) has completed enrollment in ${courseName}.`,
            branchName,
            eventType: 'ADMISSION_CONFIRMATION',
          });

          await emailService.send({
            to: manager.email,
            subject: alert.subject,
            html: alert.html,
            text: alert.text,
            branchId: student.branchId,
            idempotencyKey: `${idempotencyKey}-MGR-ALERT`,
            event: 'Management Admission Alert',
          });
          managerAlerted = true;
        }
      }

      return { studentNotified: true, managerAlerted };
    } catch (err: any) {
      logger.error(`[Trigger] Failed to dispatch admission confirmation: ${err.message}`);
      return { studentNotified: false, managerAlerted: false };
    }
  }

  /**
   * 2. Fee Receipt Notification Trigger (Student WhatsApp & Email + Manager Collection Alert)
   */
  async triggerFeeReceiptNotification(params: {
    receiptId: string;
    branchId?: string;
  }): Promise<{ studentNotified: boolean; managementAlerted: boolean }> {
    try {
      const receipt = await prisma.receipt.findUnique({
        where: { id: params.receiptId },
        include: {
          student: true,
          branch: true,
          payment: true,
        },
      });

      if (!receipt || !receipt.student) {
        logger.warn(`[Trigger] Receipt ${params.receiptId} not found for notification trigger`);
        return { studentNotified: false, managementAlerted: false };
      }

      const student = receipt.student;
      const studentName = `${student.firstName} ${student.lastName || ''}`.trim();
      const amountFormatted = `₹${Number(receipt.amount).toLocaleString('en-IN')}`;
      const branchName = receipt.branch?.name || 'Vats Academy';
      const paymentMethod = (receipt.method || 'cash').toUpperCase();
      const receiptDate = new Date(receipt.receiptDate).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      const idempotencyKey = `FEE-REC-${receipt.id}`;

      // A. Student Email
      if (student.email) {
        const emailTemplate = emailService.buildFeeReceiptEmail({
          studentName,
          receiptNo: receipt.receiptNo,
          amount: amountFormatted,
          method: paymentMethod,
          date: receiptDate,
          branchName,
        });

        await emailService.send({
          to: student.email,
          subject: emailTemplate.subject,
          html: emailTemplate.html,
          text: emailTemplate.text,
          branchId: receipt.branchId,
          idempotencyKey: `${idempotencyKey}-EMAIL`,
          event: 'Fee Payment Receipt',
        });
      }

      // B. Student WhatsApp
      if (student.phone) {
        await whatsappService.sendTemplate({
          to: student.phone,
          templateName: 'fee_payment_receipt',
          bodyParameters: [
            studentName,
            receipt.receiptNo,
            amountFormatted,
            paymentMethod,
            receiptDate,
            branchName,
          ],
          branchId: receipt.branchId,
          idempotencyKey: `${idempotencyKey}-WA`,
          metadata: { receiptNo: receipt.receiptNo, amount: receipt.amount },
        });
      }

      // C. Management Collection Alert
      let managementAlerted = false;
      if (receipt.branch?.managerId) {
        const manager = await prisma.user.findUnique({
          where: { id: receipt.branch.managerId },
          select: { email: true, phone: true },
        });

        if (manager?.email) {
          const alert = emailService.buildManagementAlertEmail({
            title: `Fee Collection Alert: ${amountFormatted} Received (${receipt.receiptNo})`,
            message: `Payment of ${amountFormatted} via ${paymentMethod} recorded for student ${studentName} (${student.studentCode}).`,
            branchName,
            eventType: 'FEE_COLLECTION',
          });

          await emailService.send({
            to: manager.email,
            subject: alert.subject,
            html: alert.html,
            text: alert.text,
            branchId: receipt.branchId,
            idempotencyKey: `${idempotencyKey}-MGR-ALERT`,
            event: 'Management Fee Collection Alert',
          });
          managementAlerted = true;
        }
      }

      return { studentNotified: true, managementAlerted };
    } catch (err: any) {
      logger.error(`[Trigger] Failed to dispatch fee receipt notification: ${err.message}`);
      return { studentNotified: false, managementAlerted: false };
    }
  }

  /**
   * 3. Pending Fee Reminder Notification Trigger (WhatsApp & Email)
   */
  async triggerFeeReminder(params: {
    studentId: string;
    amountDue: number | string;
    dueDate: string;
    branchId?: string;
  }): Promise<{ success: boolean }> {
    try {
      const student = await prisma.student.findUnique({
        where: { id: params.studentId },
        include: { course: true, branch: true },
      });

      if (!student) return { success: false };

      const studentName = `${student.firstName} ${student.lastName || ''}`.trim();
      const amountFormatted = `₹${Number(params.amountDue).toLocaleString('en-IN')}`;
      const courseName = student.course?.name || 'Higher Education Course';
      const branchName = student.branch?.name || 'Vats Academy';
      const idempotencyKey = `FEE-REMINDER-${student.id}-${Date.now().toString().slice(0, 7)}`;

      // A. Email Reminder
      if (student.email) {
        const emailTemplate = emailService.buildPaymentReminderEmail({
          studentName,
          amountDue: amountFormatted,
          dueDate: params.dueDate,
          courseName,
          branchName,
        });

        await emailService.send({
          to: student.email,
          subject: emailTemplate.subject,
          html: emailTemplate.html,
          text: emailTemplate.text,
          branchId: student.branchId,
          idempotencyKey: `${idempotencyKey}-EMAIL`,
          event: 'Fee Payment Reminder',
        });
      }

      // B. WhatsApp Reminder
      if (student.phone) {
        await whatsappService.sendTemplate({
          to: student.phone,
          templateName: 'fee_payment_reminder',
          bodyParameters: [
            studentName,
            amountFormatted,
            params.dueDate,
            courseName,
            branchName,
          ],
          branchId: student.branchId,
          idempotencyKey: `${idempotencyKey}-WA`,
        });
      }

      return { success: true };
    } catch (err: any) {
      logger.error(`[Trigger] Failed to dispatch fee reminder: ${err.message}`);
      return { success: false };
    }
  }

  /**
   * 4. Branch Activity & Operational Alerts (Management notification)
   */
  async triggerBranchActivityAlert(params: {
    branchId: string;
    title: string;
    message: string;
    category?: string;
  }): Promise<void> {
    try {
      const branch = await prisma.branch.findUnique({
        where: { id: params.branchId },
        include: { manager: true },
      });

      if (!branch) return;

      const branchName = branch.name;
      const idempotencyKey = `BRANCH-ALERT-${branch.id}-${Date.now().toString().slice(0, 8)}`;

      // Alert Manager via Email
      if (branch.manager?.email) {
        const alert = emailService.buildManagementAlertEmail({
          title: params.title,
          message: params.message,
          branchName,
          eventType: params.category || 'BRANCH_ACTIVITY',
        });

        await emailService.send({
          to: branch.manager.email,
          subject: alert.subject,
          html: alert.html,
          text: alert.text,
          branchId: branch.id,
          idempotencyKey: `${idempotencyKey}-EMAIL`,
          event: 'Branch Activity Alert',
        });
      }

      // Alert Manager via WhatsApp
      if (branch.manager?.phone) {
        await whatsappService.sendText({
          to: branch.manager.phone,
          text: `[Vats Academy &bull; ${branchName}] Alert: ${params.title}\n\n${params.message}`,
          branchId: branch.id,
          idempotencyKey: `${idempotencyKey}-WA`,
        });
      }
    } catch (err: any) {
      logger.error(`[Trigger] Failed to dispatch branch activity alert: ${err.message}`);
    }
  }
}

export const notificationTriggersService = new NotificationTriggersService();
