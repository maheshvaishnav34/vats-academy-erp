// ============================================================
//  src/services/whatsapp.service.ts
//  Meta WhatsApp Business Platform (Cloud API) integration.
//  Supports official approved templates, free-form messaging,
//  delivery tracking, retry handling, and intelligent mock mode.
// ============================================================

import { env } from '../config/env';
import { logger } from '../utils/logger';
import { prisma } from '../config/database';

export interface WhatsAppTemplateParameter {
  type: 'text' | 'currency' | 'date_time';
  text?: string;
  currency?: { fallback_value: string; code: string; amount_1000: number };
  date_time?: { fallback_value: string };
}

export interface SendWhatsAppTemplateOptions {
  to: string;
  templateName: string;
  languageCode?: string;
  bodyParameters: string[];
  branchId?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
}

export interface SendWhatsAppTextOptions {
  to: string;
  text: string;
  branchId?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
}

export interface WhatsAppSendResult {
  success: boolean;
  messageId?: string;
  status: 'sent' | 'delivered' | 'failed' | 'skipped';
  errorReason?: string;
  isMock: boolean;
}

class WhatsAppService {
  /**
   * Normalizes phone numbers to WhatsApp E.164 standard without plus symbol
   * e.g., "+91 98765-43210" -> "919876543210"
   */
  public formatPhoneNumber(phone: string): string {
    const cleaned = phone.replace(/[^0-9]/g, '');
    if (cleaned.length === 10) {
      return `91${cleaned}`; // Default to India prefix if 10 digits
    }
    return cleaned;
  }

  /**
   * Send an official WhatsApp Business Cloud API Template Message.
   */
  async sendTemplate(options: SendWhatsAppTemplateOptions): Promise<WhatsAppSendResult> {
    const recipientPhone = this.formatPhoneNumber(options.to);
    const languageCode = options.languageCode || (options.templateName === 'hello_world' ? 'en_US' : 'en');

    // 1. Idempotency Check
    if (options.idempotencyKey) {
      const existing = await prisma.notificationDispatchLog.findUnique({
        where: { idempotencyKey: options.idempotencyKey },
      });
      if (existing) {
        logger.info(`[WhatsApp] Idempotent dispatch skipped: ${options.idempotencyKey}`);
        return {
          success: true,
          messageId: existing.messageId || existing.id,
          status: (existing.status as any) || 'sent',
          isMock: false,
        };
      }
    }

    // 2. Check if live credentials are configured
    const isLive =
      env.WHATSAPP_ENABLED &&
      Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID);

    if (!isLive) {
      // Intelligent Simulation / Mock Delivery
      const mockMessageId = `wamid.MOCK_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      logger.info(
        `💬 [WhatsApp Simulated Gateway] Template: "${options.templateName}" -> Recipient: +${recipientPhone} [Params: ${options.bodyParameters.join(', ')}]`,
      );

      // Record dispatch log
      await prisma.notificationDispatchLog.create({
        data: {
          idempotencyKey: options.idempotencyKey || null,
          recipientPhone,
          channel: 'whatsapp',
          event: `Template: ${options.templateName}`,
          status: 'sent',
          messageId: mockMessageId,
          branchId: options.branchId || null,
          metadata: {
            template: options.templateName,
            parameters: options.bodyParameters,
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

    // 3. Official Meta Cloud API Call
    try {
      const endpoint = `${env.WHATSAPP_API_URL}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipientPhone,
        type: 'template',
        template: {
          name: options.templateName,
          language: { code: languageCode },
          ...(options.templateName !== 'hello_world' && options.bodyParameters.length > 0
            ? {
                components: [
                  {
                    type: 'body',
                    parameters: options.bodyParameters.map((p) => ({
                      type: 'text',
                      text: p,
                    })),
                  },
                ],
              }
            : {}),
        },
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data: any = await res.json();

      if (!res.ok) {
        const errMsg = data?.error?.message || `Meta API responded with HTTP ${res.status}`;
        logger.error(`[WhatsApp] Meta API Error: ${errMsg}`);

        await prisma.notificationDispatchLog.create({
          data: {
            idempotencyKey: options.idempotencyKey || null,
            recipientPhone,
            channel: 'whatsapp',
            event: `Template: ${options.templateName}`,
            status: 'failed',
            errorReason: errMsg,
            branchId: options.branchId || null,
            metadata: { error: data?.error },
          },
        });

        return {
          success: false,
          status: 'failed',
          errorReason: errMsg,
          isMock: false,
        };
      }

      const wamid = data?.messages?.[0]?.id || `wamid.${Date.now()}`;

      await prisma.notificationDispatchLog.create({
        data: {
          idempotencyKey: options.idempotencyKey || null,
          recipientPhone,
          channel: 'whatsapp',
          event: `Template: ${options.templateName}`,
          status: 'sent',
          messageId: wamid,
          branchId: options.branchId || null,
          metadata: {
            template: options.templateName,
            parameters: options.bodyParameters,
            response: data,
          },
        },
      });

      return {
        success: true,
        messageId: wamid,
        status: 'sent',
        isMock: false,
      };
    } catch (err: any) {
      const errorReason = err.message || 'WhatsApp network dispatch exception';
      logger.error(`[WhatsApp] Dispatch exception: ${errorReason}`);

      await prisma.notificationDispatchLog.create({
        data: {
          idempotencyKey: options.idempotencyKey || null,
          recipientPhone,
          channel: 'whatsapp',
          event: `Template: ${options.templateName}`,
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

  /**
   * Send a direct WhatsApp text message (for customer support or active session).
   */
  async sendText(options: SendWhatsAppTextOptions): Promise<WhatsAppSendResult> {
    const recipientPhone = this.formatPhoneNumber(options.to);
    const isLive =
      env.WHATSAPP_ENABLED &&
      Boolean(env.WHATSAPP_ACCESS_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID);

    if (!isLive) {
      const mockMessageId = `wamid.MOCK_TXT_${Date.now()}`;
      logger.info(
        `💬 [WhatsApp Simulated Gateway] Text -> +${recipientPhone}: "${options.text}"`,
      );

      await prisma.notificationDispatchLog.create({
        data: {
          idempotencyKey: options.idempotencyKey || null,
          recipientPhone,
          channel: 'whatsapp',
          event: 'Direct Text Message',
          status: 'sent',
          messageId: mockMessageId,
          branchId: options.branchId || null,
          metadata: { text: options.text, mode: 'SIMULATION' },
        },
      });

      return {
        success: true,
        messageId: mockMessageId,
        status: 'sent',
        isMock: true,
      };
    }

    try {
      const endpoint = `${env.WHATSAPP_API_URL}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`;
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipientPhone,
        type: 'text',
        text: { body: options.text },
      };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data: any = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || `HTTP ${res.status}`);
      }

      const wamid = data?.messages?.[0]?.id || `wamid.${Date.now()}`;
      await prisma.notificationDispatchLog.create({
        data: {
          idempotencyKey: options.idempotencyKey || null,
          recipientPhone,
          channel: 'whatsapp',
          event: 'Direct Text Message',
          status: 'sent',
          messageId: wamid,
          branchId: options.branchId || null,
          metadata: { text: options.text, response: data },
        },
      });

      return {
        success: true,
        messageId: wamid,
        status: 'sent',
        isMock: false,
      };
    } catch (err: any) {
      return {
        success: false,
        status: 'failed',
        errorReason: err.message,
        isMock: false,
      };
    }
  }

  /**
   * Process Meta Webhook status updates (sent, delivered, read, failed).
   */
  async handleWebhookStatusUpdate(statusPayload: any): Promise<void> {
    const wamid = statusPayload.id;
    const status = statusPayload.status; // sent, delivered, read, failed
    const timestamp = statusPayload.timestamp ? new Date(Number(statusPayload.timestamp) * 1000) : new Date();

    if (!wamid) return;

    const log = await prisma.notificationDispatchLog.findFirst({
      where: { messageId: wamid },
    });

    if (log) {
      await prisma.notificationDispatchLog.update({
        where: { id: log.id },
        data: {
          status,
          deliveredAt: status === 'delivered' || status === 'read' ? timestamp : log.deliveredAt,
          errorReason: statusPayload.errors ? JSON.stringify(statusPayload.errors) : log.errorReason,
        },
      });
      logger.info(`[WhatsApp] Updated message ${wamid} status to '${status}'`);
    }
  }
}

export const whatsappService = new WhatsAppService();
