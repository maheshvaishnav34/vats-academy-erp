// ============================================================
//  src/services/email.service.ts
//  Automated SMTP Email Delivery Service.
//  Provides responsive HTML templates, syntax validation,
//  idempotency protection, branch-wise delivery logging, and
//  resilient fallback mode when SMTP servers are unreachable.
// ============================================================

import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { prisma } from '../config/database';

export interface MailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  cc?: string | string[];
  attachments?: Array<{ filename: string; path?: string; content?: Buffer | string }>;
  branchId?: string;
  idempotencyKey?: string;
  event?: string;
  metadata?: Record<string, unknown>;
}

export interface EmailSendResult {
  success: boolean;
  messageId?: string;
  status: 'sent' | 'delivered' | 'failed' | 'skipped';
  errorReason?: string;
  isMock: boolean;
}

class EmailService {
  private transporter: Transporter;
  private isConfigured: boolean;

  constructor() {
    this.isConfigured = Boolean(
      env.SMTP_USER &&
      env.SMTP_USER !== 'your_email@gmail.com' &&
      env.SMTP_PASS &&
      env.SMTP_PASS !== 'your_app_password'
    );

    this.transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: this.isConfigured
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
    });
  }

  /**
   * Validate email address format.
   */
  public isValidEmail(email: string): boolean {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
  }

  /**
   * Dispatches email or falls back to simulation mode if SMTP credentials are placeholder.
   */
  async send(options: MailOptions): Promise<EmailSendResult> {
    const recipient = Array.isArray(options.to) ? options.to[0] : options.to;
    if (!recipient || !this.isValidEmail(recipient)) {
      const errorMsg = `Invalid recipient email address: '${recipient}'`;
      logger.warn(`[Email] ${errorMsg}`);
      return { success: false, status: 'failed', errorReason: errorMsg, isMock: false };
    }

    // 1. Idempotency Check
    if (options.idempotencyKey) {
      const existing = await prisma.notificationDispatchLog.findUnique({
        where: { idempotencyKey: options.idempotencyKey },
      });
      if (existing) {
        logger.info(`[Email] Idempotent dispatch skipped: ${options.idempotencyKey}`);
        return {
          success: true,
          messageId: existing.messageId || existing.id,
          status: (existing.status as any) || 'sent',
          isMock: false,
        };
      }
    }

    // 2. Simulated Mode if SMTP is not configured with real credentials
    if (!this.isConfigured) {
      const mockMessageId = `<mock-${Date.now()}@vatsacademy.com>`;
      logger.info(
        `📧 [SMTP Simulated Gateway] To: ${recipient} | Subject: "${options.subject}" | Branch: ${options.branchId || 'Global'}`,
      );

      await prisma.notificationDispatchLog.create({
        data: {
          idempotencyKey: options.idempotencyKey || null,
          recipientEmail: recipient,
          channel: 'email',
          event: options.event || options.subject,
          status: 'sent',
          messageId: mockMessageId,
          branchId: options.branchId || null,
          metadata: {
            subject: options.subject,
            mode: 'SIMULATION',
            ...(options.metadata || {}),
          },
        },
      });

      return {
        success: true,
        messageId: mockMessageId,
        status: 'sent',
        isMock: true,
      };
    }

    // 3. Live SMTP Dispatch
    try {
      const info = await this.transporter.sendMail({
        from: env.EMAIL_FROM,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        cc: options.cc,
        attachments: options.attachments,
      });

      logger.info(`📧 Email sent to ${recipient} [ID: ${info.messageId}] — "${options.subject}"`);

      await prisma.notificationDispatchLog.create({
        data: {
          idempotencyKey: options.idempotencyKey || null,
          recipientEmail: recipient,
          channel: 'email',
          event: options.event || options.subject,
          status: 'sent',
          messageId: info.messageId,
          branchId: options.branchId || null,
          deliveredAt: new Date(),
          metadata: {
            subject: options.subject,
            response: info.response,
          },
        },
      });

      return {
        success: true,
        messageId: info.messageId,
        status: 'sent',
        isMock: false,
      };
    } catch (err: any) {
      const errorReason = err.message || 'SMTP transmission failure';
      logger.error(`❌ Email failed to ${recipient}: ${errorReason}`);

      await prisma.notificationDispatchLog.create({
        data: {
          idempotencyKey: options.idempotencyKey || null,
          recipientEmail: recipient,
          channel: 'email',
          event: options.event || options.subject,
          status: 'failed',
          errorReason,
          branchId: options.branchId || null,
        },
      });

      return {
        success: false,
        status: 'failed',
        errorReason,
        isMock: false,
      };
    }
  }

  /* ────────────────────────────────────────────────────────────
     Pre-Built University Standard HTML Templates
     ──────────────────────────────────────────────────────────── */

  buildAdmissionConfirmationEmail(data: {
    studentName: string;
    studentCode: string;
    courseName: string;
    sessionName: string;
    branchName: string;
    admissionNo?: string;
  }): { subject: string; html: string; text: string } {
    const subject = `Admission Confirmation: Welcome to Vats Academy (${data.studentCode})`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <div style="background: #0B2545; padding: 20px; border-radius: 8px; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px; letter-spacing: 1px;">VATS ACADEMY</h2>
          <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">OFFICIAL ADMISSION CONFIRMATION LETTER</p>
        </div>
        <div style="padding: 24px 0; color: #1e293b; line-height: 1.6;">
          <p>Dear <strong>${data.studentName}</strong>,</p>
          <p>Congratulations! Your admission to <strong>Vats Academy</strong> has been confirmed. Below are your official enrollment credentials:</p>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px;">
            <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px; font-weight: bold; color: #64748b;">Student Code / Roll No.</td>
              <td style="padding: 10px; font-family: monospace; font-weight: bold; color: #0B2545;">${data.studentCode}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px; font-weight: bold; color: #64748b;">Academic Program</td>
              <td style="padding: 10px; font-weight: bold;">${data.courseName}</td>
            </tr>
            <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px; font-weight: bold; color: #64748b;">Academic Session</td>
              <td style="padding: 10px;">${data.sessionName}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 10px; font-weight: bold; color: #64748b;">Enrolled Campus</td>
              <td style="padding: 10px;">${data.branchName}</td>
            </tr>
          </table>
          <p style="font-size: 13px; color: #475569;">You will shortly receive credentials for the student learning portal and LMS. If you have any questions, reach out to your branch admissions desk.</p>
        </div>
        <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 11px; text-align: center; color: #94a3b8;">
          <p style="margin: 0;">This is an automated system confirmation from Vats Academy Enterprise ERP.</p>
        </div>
      </div>
    `;
    const text = `Congratulations ${data.studentName}! Your admission to ${data.courseName} (${data.sessionName}) at Vats Academy (${data.branchName}) is confirmed. Student Code: ${data.studentCode}.`;
    return { subject, html, text };
  }

  buildFeeReceiptEmail(data: {
    studentName: string;
    receiptNo: string;
    amount: string;
    method: string;
    date: string;
    branchName: string;
  }): { subject: string; html: string; text: string } {
    const subject = `Fee Payment Receipt: ${data.receiptNo} — Vats Academy`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <div style="background: #0B2545; padding: 20px; border-radius: 8px; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px; letter-spacing: 1px;">VATS ACADEMY</h2>
          <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">OFFICIAL FEE PAYMENT RECEIPT</p>
        </div>
        <div style="padding: 24px 0; color: #1e293b; line-height: 1.6;">
          <p>Dear <strong>${data.studentName}</strong>,</p>
          <p>Thank you for your payment. We have successfully recorded your fee transaction:</p>
          <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 16px; margin: 16px 0; text-align: center;">
            <span style="font-size: 12px; font-weight: bold; color: #166534; text-transform: uppercase;">Amount Received</span>
            <div style="font-size: 24px; font-weight: 900; color: #15803d; margin-top: 4px;">${data.amount}</div>
          </div>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px; font-weight: bold; color: #64748b;">Receipt Number</td>
              <td style="padding: 8px; font-family: monospace; font-weight: bold; color: #0B2545;">${data.receiptNo}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px; font-weight: bold; color: #64748b;">Payment Date</td>
              <td style="padding: 8px;">${data.date}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px; font-weight: bold; color: #64748b;">Payment Method</td>
              <td style="padding: 8px; text-transform: uppercase; font-weight: bold;">${data.method}</td>
            </tr>
            <tr style="border-bottom: 1px solid #e2e8f0;">
              <td style="padding: 8px; font-weight: bold; color: #64748b;">Campus</td>
              <td style="padding: 8px;">${data.branchName}</td>
            </tr>
          </table>
        </div>
        <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 11px; text-align: center; color: #94a3b8;">
          <p style="margin: 0;">This is a computer-generated fee slip and does not require a physical signature.</p>
        </div>
      </div>
    `;
    const text = `Fee receipt ${data.receiptNo} generated for ${data.studentName}. Amount: ${data.amount} paid via ${data.method} on ${data.date}.`;
    return { subject, html, text };
  }

  buildPaymentReminderEmail(data: {
    studentName: string;
    amountDue: string;
    dueDate: string;
    courseName: string;
    branchName: string;
  }): { subject: string; html: string; text: string } {
    const subject = `Fee Payment Reminder: ${data.amountDue} due by ${data.dueDate}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <div style="background: #0B2545; padding: 20px; border-radius: 8px; text-align: center; color: #ffffff;">
          <h2 style="margin: 0; font-size: 20px;">VATS ACADEMY</h2>
          <p style="margin: 4px 0 0; font-size: 12px; opacity: 0.9;">UPCOMING / PENDING FEE INSTALLMENT NOTICE</p>
        </div>
        <div style="padding: 24px 0; color: #1e293b; line-height: 1.6;">
          <p>Dear <strong>${data.studentName}</strong>,</p>
          <p>This is a polite reminder regarding your pending fee installment for the <strong>${data.courseName}</strong> program.</p>
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin: 16px 0; text-align: center;">
            <span style="font-size: 12px; font-weight: bold; color: #991b1b; text-transform: uppercase;">Outstanding Installment</span>
            <div style="font-size: 24px; font-weight: 900; color: #dc2626; margin-top: 4px;">${data.amountDue}</div>
            <span style="font-size: 12px; color: #7f1d1d; display: block; margin-top: 4px;">Due Date: <strong>${data.dueDate}</strong></span>
          </div>
          <p style="font-size: 13px; color: #475569;">Please clear your installment via UPI, NetBanking, or at your campus (${data.branchName}) accounts desk to avoid late fees.</p>
        </div>
        <div style="border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 11px; text-align: center; color: #94a3b8;">
          <p style="margin: 0;">Automated finance reminder from Vats Academy Accounts Department.</p>
        </div>
      </div>
    `;
    const text = `Fee reminder for ${data.studentName}: ${data.amountDue} is due by ${data.dueDate} for ${data.courseName}. Campus: ${data.branchName}.`;
    return { subject, html, text };
  }

  buildManagementAlertEmail(data: {
    title: string;
    message: string;
    branchName: string;
    eventType: string;
  }): { subject: string; html: string; text: string } {
    const subject = `[Management Alert &bull; ${data.branchName}] ${data.title}`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <div style="background: #1e293b; padding: 16px; border-radius: 8px; color: #ffffff;">
          <span style="font-size: 11px; font-weight: bold; color: #38bdf8; text-transform: uppercase; letter-spacing: 1px;">MANAGEMENT AUDIT ALERT</span>
          <h3 style="margin: 4px 0 0; font-size: 18px;">${data.title}</h3>
        </div>
        <div style="padding: 20px 0; color: #334155; line-height: 1.6; font-size: 13px;">
          <p>${data.message}</p>
          <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; margin-top: 16px;">
            <div><strong>Branch:</strong> ${data.branchName}</div>
            <div><strong>Event Scope:</strong> ${data.eventType}</div>
            <div><strong>Timestamp:</strong> ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}</div>
          </div>
        </div>
      </div>
    `;
    const text = `Management Alert (${data.branchName}): ${data.title}. ${data.message}`;
    return { subject, html, text };
  }
}

export const emailService = new EmailService();
