// ============================================================
//  src/modules/integrations/integrations.controller.ts
//  HTTP controller for WhatsApp, SMTP, and Google Maps integrations.
// ============================================================

import { Request, Response } from 'express';
import { env } from '../../config/env';
import { ApiResponse } from '../../utils/ApiResponse';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { whatsappService } from '../../services/whatsapp.service';
import { emailService } from '../../services/email.service';
import { mapsService } from '../../services/maps.service';
import { notificationTriggersService } from '../../services/notificationTriggers.service';
import { prisma } from '../../config/database';

export class IntegrationsController {
  /**
   * Status overview of all 3 third-party platforms.
   */
  getStatus = asyncHandler(async (_req: Request, res: Response) => {
    const isWhatsAppConfigured = Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID);
    const isSmtpConfigured = Boolean(
      env.SMTP_USER &&
      env.SMTP_USER !== 'your_email@gmail.com' &&
      env.SMTP_PASS &&
      env.SMTP_PASS !== 'your_app_password'
    );
    const isMapsConfigured = Boolean(
      env.GOOGLE_MAPS_API_KEY && env.GOOGLE_MAPS_API_KEY !== 'your_google_maps_api_key'
    );

    return res.json(
      ApiResponse.ok('Integration status retrieved successfully', {
        whatsapp: {
          enabled: env.WHATSAPP_ENABLED,
          isConfigured: isWhatsAppConfigured,
          mode: env.WHATSAPP_ENABLED && isWhatsAppConfigured ? 'LIVE' : 'SIMULATION',
          phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID ? '••••••••' + env.WHATSAPP_PHONE_NUMBER_ID.slice(-4) : 'Not configured',
          apiUrl: env.WHATSAPP_API_URL,
        },
        smtp: {
          isConfigured: isSmtpConfigured,
          mode: isSmtpConfigured ? 'LIVE' : 'SIMULATION',
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          from: env.EMAIL_FROM,
          secure: env.SMTP_SECURE,
        },
        googleMaps: {
          isConfigured: isMapsConfigured,
          mode: isMapsConfigured ? 'LIVE_KEY' : 'FALLBACK_EMBED',
          hasApiKey: isMapsConfigured,
          defaultCenter: {
            latitude: env.GOOGLE_MAPS_DEFAULT_LAT,
            longitude: env.GOOGLE_MAPS_DEFAULT_LNG,
          },
        },
      }),
    );
  });

  /**
   * Dispatch a test WhatsApp message.
   */
  testWhatsApp = asyncHandler(async (req: Request, res: Response) => {
    const { phone, message, templateName, branchId } = req.body;

    let result;
    if (templateName) {
      result = await whatsappService.sendTemplate({
        to: phone,
        templateName,
        bodyParameters: ['Test User', 'VA-TEST-001', 'Vats Academy Portal'],
        branchId,
        idempotencyKey: `TEST-WA-${Date.now()}`,
      });
    } else {
      result = await whatsappService.sendText({
        to: phone,
        text: message || 'Hello from Vats Academy ERP! WhatsApp Business integration is active and operating.',
        branchId,
        idempotencyKey: `TEST-WA-${Date.now()}`,
      });
    }

    return res.json(
      ApiResponse.ok('WhatsApp test message processed', {
        ...result,
        recipient: phone,
      }),
    );
  });

  /**
   * WhatsApp Meta Cloud API Webhook Verification GET.
   */
  verifyWhatsAppWebhook = (req: Request, res: Response) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === env.WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).json({ error: 'Verification token mismatch' });
  };

  /**
   * WhatsApp Meta Cloud API Webhook Status / Delivery POST.
   */
  handleWhatsAppWebhook = asyncHandler(async (req: Request, res: Response) => {
    const entry = req.body?.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;

    if (value?.statuses && Array.isArray(value.statuses)) {
      for (const status of value.statuses) {
        await whatsappService.handleWebhookStatusUpdate(status);
      }
    }

    return res.status(200).json({ status: 'received' });
  });

  /**
   * Dispatch a test SMTP Email.
   */
  testEmail = asyncHandler(async (req: Request, res: Response) => {
    const { email, subject, branchId } = req.body;

    const result = await emailService.send({
      to: email,
      subject: subject || 'Test Notification — Vats Academy SMTP Gateway',
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
          <h2 style="color: #0B2545;">Vats Academy SMTP Gateway Test</h2>
          <p>This is a test notification confirming that the automated email delivery system is functioning properly.</p>
          <p style="color: #64748b; font-size: 12px;">Sent at: ${new Date().toISOString()}</p>
        </div>
      `,
      text: 'Test Notification — Vats Academy SMTP Gateway is functioning properly.',
      branchId,
      idempotencyKey: `TEST-EMAIL-${Date.now()}`,
      event: 'SMTP Test Email',
    });

    return res.json(
      ApiResponse.ok('SMTP test email processed', {
        ...result,
        recipient: email,
      }),
    );
  });

  /**
   * Get Google Maps Links and coordinates for a branch.
   */
  getBranchMap = asyncHandler(async (req: Request, res: Response) => {
    const branch = await prisma.branch.findUnique({
      where: { id: req.params['branchId']! },
      select: {
        id: true,
        name: true,
        code: true,
        address: true,
        city: true,
        state: true,
        latitude: true,
        longitude: true,
        mapUrl: true,
      },
    });

    if (!branch) {
      throw ApiError.notFound('Branch not found');
    }

    // Fall back to campus default coordinates if not explicitly set
    let lat = branch.latitude;
    let lng = branch.longitude;
    if (!lat || !lng) {
      const defaultCoords = mapsService.getDefaultCampusCoordinates(branch.code);
      lat = defaultCoords.latitude;
      lng = defaultCoords.longitude;
    }

    const mapLinks = mapsService.getBranchMapLinks({
      name: branch.name,
      latitude: lat,
      longitude: lng,
      address: branch.address,
      city: branch.city,
    });

    return res.json(
      ApiResponse.ok('Branch map links retrieved', {
        branch: {
          id: branch.id,
          name: branch.name,
          code: branch.code,
          address: branch.address,
          city: branch.city,
          latitude: lat,
          longitude: lng,
        },
        mapLinks,
      }),
    );
  });

  /**
   * Get multi-branch Google Maps directory for public and ERP map views.
   */
  getAllBranchesMap = asyncHandler(async (_req: Request, res: Response) => {
    const branches = await prisma.branch.findMany({
      where: { deletedAt: null, isActive: true },
      select: {
        id: true,
        name: true,
        code: true,
        address: true,
        city: true,
        state: true,
        phone: true,
        email: true,
        latitude: true,
        longitude: true,
      },
    });

    const mappedBranches = branches.map((b) => {
      let lat = b.latitude;
      let lng = b.longitude;
      if (!lat || !lng) {
        const defaultCoords = mapsService.getDefaultCampusCoordinates(b.code);
        lat = defaultCoords.latitude;
        lng = defaultCoords.longitude;
      }
      const links = mapsService.getBranchMapLinks({
        name: b.name,
        latitude: lat,
        longitude: lng,
        address: b.address,
        city: b.city,
      });

      return {
        ...b,
        latitude: lat,
        longitude: lng,
        mapLinks: links,
      };
    });

    return res.json(
      ApiResponse.ok('Multi-branch map directory fetched successfully', mappedBranches),
    );
  });

  /**
   * Test End-to-End Trigger: Admission Confirmation (WhatsApp + Email)
   */
  testAdmissionTrigger = asyncHandler(async (req: Request, res: Response) => {
    let studentId = req.body.studentId;
    if (!studentId) {
      const firstStudent = await prisma.student.findFirst({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
      });
      if (!firstStudent) throw ApiError.badRequest('No student available in database to test trigger');
      studentId = firstStudent.id;
    }

    const result = await notificationTriggersService.triggerAdmissionConfirmation({ studentId });
    return res.json(ApiResponse.ok('Admission confirmation multi-channel trigger executed', result));
  });

  /**
   * Test End-to-End Trigger: Fee Receipt Notification (WhatsApp + Email)
   */
  testReceiptTrigger = asyncHandler(async (req: Request, res: Response) => {
    let receiptId = req.body.receiptId;
    if (!receiptId) {
      const firstReceipt = await prisma.receipt.findFirst({
        orderBy: { createdAt: 'desc' },
      });
      if (!firstReceipt) throw ApiError.badRequest('No fee receipt available in database to test trigger');
      receiptId = firstReceipt.id;
    }

    const result = await notificationTriggersService.triggerFeeReceiptNotification({ receiptId });
    return res.json(ApiResponse.ok('Fee receipt multi-channel notification trigger executed', result));
  });

  /**
   * Test End-to-End Trigger: Fee Reminder Notification (WhatsApp + Email)
   */
  testReminderTrigger = asyncHandler(async (req: Request, res: Response) => {
    let studentId = req.body.studentId;
    if (!studentId) {
      const firstStudent = await prisma.student.findFirst({
        where: { deletedAt: null },
      });
      if (!firstStudent) throw ApiError.badRequest('No student available in database to test reminder');
      studentId = firstStudent.id;
    }

    const result = await notificationTriggersService.triggerFeeReminder({
      studentId,
      amountDue: req.body.amountDue || '25000',
      dueDate: req.body.dueDate || '15 Dec 2026',
    });

    return res.json(ApiResponse.ok('Fee reminder multi-channel notification trigger executed', result));
  });
}

export const integrationsController = new IntegrationsController();
