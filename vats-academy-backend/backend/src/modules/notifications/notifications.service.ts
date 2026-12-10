// ============================================================
//  src/modules/notifications/notifications.service.ts
//  Business logic for Multi-Channel Notification Engine.
// ============================================================

import { notificationsRepository } from './notifications.repository';
import {
  SendNotificationDto,
  BroadcastNotificationDto,
  UpdatePreferencesDto,
  CreateTemplateDto,
  UpdateTemplateDto,
  NotificationFilter,
} from './notifications.types';
import { emailService } from '../../services/email.service';
import { whatsappService } from '../../services/whatsapp.service';
import { logger } from '../../utils/logger';
import { ApiError } from '../../utils/ApiError';
import { prisma } from '../../config/database';
import { parsePagination, buildPaginationMeta } from '../../utils/pagination';

export class NotificationsService {
  /**
   * Safely interpolates variables into a template string: {{variableName}}
   */
  interpolate(template: string, vars: Record<string, unknown>): string {
    return template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
      const val = vars[key];
      return val !== undefined && val !== null ? String(val) : '';
    });
  }

  /**
   * Dispatches a single notification through the specified or default channel.
   * Handles idempotency, user preferences, and audit logging.
   */
  async send(dto: SendNotificationDto): Promise<{ success: boolean; skipped?: boolean; reason?: string }> {
    const channel = dto.channel ?? 'in_app';

    // 1. Idempotency Guard
    if (dto.idempotencyKey) {
      const existing = await notificationsRepository.findDispatchLog(dto.idempotencyKey);
      if (existing) {
        logger.info(`Notification with idempotency key ${dto.idempotencyKey} already dispatched. Skipping duplicate.`);
        return { success: true, skipped: true, reason: 'Duplicate idempotency key' };
      }
    }

    // 2. User Preference Check
    const prefs = await notificationsRepository.getPreferences(dto.recipientId);
    if (prefs) {
      if (channel === 'email' && !prefs.emailEnabled) {
        await notificationsRepository.createDispatchLog({
          idempotencyKey: dto.idempotencyKey,
          recipientId: dto.recipientId,
          recipientEmail: dto.recipientEmail,
          channel,
          event: dto.title,
          status: 'skipped',
          errorReason: 'User opted out of email notifications',
        });
        return { success: true, skipped: true, reason: 'Channel disabled by user preference' };
      }
      if (channel === 'sms' && !prefs.smsEnabled) {
        return { success: true, skipped: true, reason: 'Channel disabled by user preference' };
      }
      if (channel === 'whatsapp' && !prefs.whatsappEnabled) {
        return { success: true, skipped: true, reason: 'Channel disabled by user preference' };
      }
      if (channel === 'in_app' && !prefs.inAppEnabled) {
        return { success: true, skipped: true, reason: 'Channel disabled by user preference' };
      }
    }

    // 3. Channel Execution
    try {
      if (channel === 'in_app') {
        await notificationsRepository.create(dto);
      } else if (channel === 'email') {
        let recipientEmail = dto.recipientEmail;
        if (!recipientEmail) {
          const user = await prisma.user.findUnique({ where: { id: dto.recipientId }, select: { email: true } });
          recipientEmail = user?.email;
        }

        if (recipientEmail) {
          await emailService.send({
            to: recipientEmail,
            subject: dto.title,
            text: dto.body,
            html: dto.htmlBody ?? `<p>${dto.body}</p>`,
          });
        }
      } else if (channel === 'sms') {
        logger.info(`📱 [MOCK SMS Gateway] Sent to recipient ${dto.recipientId} (${dto.recipientPhone ?? 'N/A'}): "${dto.body}"`);
      } else if (channel === 'whatsapp') {
        const phone = dto.recipientPhone;
        if (phone) {
          const res = await whatsappService.sendText({
            to: phone,
            text: dto.body,
            branchId: dto.branchId,
            idempotencyKey: dto.idempotencyKey,
            metadata: dto.data,
          });
          if (!res.success) {
            throw new Error(res.errorReason || 'WhatsApp message dispatch failed');
          }
        } else {
          logger.warn(`WhatsApp dispatch requested but recipientPhone is missing for ${dto.recipientId}`);
        }
      }

      // Record dispatch log
      await notificationsRepository.createDispatchLog({
        idempotencyKey: dto.idempotencyKey,
        recipientId: dto.recipientId,
        recipientEmail: dto.recipientEmail,
        recipientPhone: dto.recipientPhone,
        channel,
        event: dto.title,
        status: 'sent',
        branchId: dto.branchId,
        metadata: dto.data,
      });

      return { success: true };
    } catch (err) {
      const errorReason = (err as Error).message;
      logger.error(`Notification delivery failed for recipient ${dto.recipientId} via ${channel}: ${errorReason}`);

      await notificationsRepository.createDispatchLog({
        idempotencyKey: dto.idempotencyKey,
        recipientId: dto.recipientId,
        recipientEmail: dto.recipientEmail,
        recipientPhone: dto.recipientPhone,
        channel,
        event: dto.title,
        status: 'failed',
        errorReason,
        branchId: dto.branchId,
        metadata: dto.data,
      });

      return { success: false, reason: errorReason };
    }
  }

  /**
   * Broadcast a notification to users filtered by branch and/or role.
   */
  async broadcast(dto: BroadcastNotificationDto, currentUserId?: string) {
    const where: any = { isActive: true, deletedAt: null };
    if (dto.branchId) {
      where.branchId = dto.branchId;
    }
    if (dto.roleSlug) {
      where.role = { slug: dto.roleSlug };
    }

    const recipients = await prisma.user.findMany({
      where,
      select: { id: true, email: true, phone: true },
    });

    const results = await Promise.all(
      recipients.map((user) =>
        this.send({
          recipientId: user.id,
          recipientEmail: user.email,
          recipientPhone: user.phone ?? undefined,
          title: dto.title,
          body: dto.body,
          channel: dto.channel ?? 'in_app',
          category: dto.category ?? 'alert',
          branchId: dto.branchId,
        }),
      ),
    );

    return {
      totalRecipients: recipients.length,
      dispatched: results.filter((r) => r.success && !r.skipped).length,
      skipped: results.filter((r) => r.skipped).length,
      failed: results.filter((r) => !r.success).length,
    };
  }

  // ─── Inbox Management ─────────────────────────────────────
  async getInbox(userId: string, query: NotificationFilter) {
    const pagination = parsePagination(query);
    const { total, notifications } = await notificationsRepository.findManyByUserId(userId, {
      ...query,
      page: pagination.page,
      limit: pagination.limit,
    });

    return {
      notifications,
      meta: buildPaginationMeta(total, pagination),
    };
  }

  async getUnreadCount(userId: string) {
    const unreadCount = await notificationsRepository.countUnread(userId);
    return { unreadCount };
  }

  async markAsRead(id: string, userId: string) {
    await notificationsRepository.markAsRead(id, userId);
    return { id, isRead: true };
  }

  async markAllAsRead(userId: string) {
    await notificationsRepository.markAllAsRead(userId);
    return { success: true };
  }

  async deleteNotification(id: string, userId: string) {
    await notificationsRepository.delete(id, userId);
    return { id, deleted: true };
  }

  // ─── Preferences ──────────────────────────────────────────
  async getPreferences(userId: string) {
    const prefs = await notificationsRepository.getPreferences(userId);
    if (!prefs) {
      // Default preferences
      return {
        userId,
        emailEnabled: true,
        smsEnabled: true,
        whatsappEnabled: true,
        inAppEnabled: true,
      };
    }
    return prefs;
  }

  async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    return notificationsRepository.upsertPreferences(userId, dto);
  }

  // ─── Templates ────────────────────────────────────────────
  async createTemplate(dto: CreateTemplateDto) {
    return notificationsRepository.createTemplate(dto);
  }

  async getAllTemplates() {
    return notificationsRepository.findAllTemplates();
  }

  async updateTemplate(id: string, dto: UpdateTemplateDto) {
    return notificationsRepository.updateTemplate(id, dto);
  }

  async getDispatchLogs(query: { page?: number; limit?: number; channel?: string; status?: string }) {
    return notificationsRepository.findDispatchLogs(query);
  }

  async resendDispatchLog(id: string) {
    const log = await prisma.notificationDispatchLog.findUnique({ where: { id } });
    if (!log) throw ApiError.notFound('Notification log not found');

    if (log.channel === 'whatsapp' && log.recipientPhone) {
      const res = await whatsappService.sendText({
        to: log.recipientPhone,
        text: `[Retry] ${log.event || 'Notification from Vats Academy'}`,
        branchId: log.branchId || undefined,
        idempotencyKey: `RETRY-${log.id}-${Date.now()}`,
      });
      if (res.success) {
        await prisma.notificationDispatchLog.update({
          where: { id },
          data: { status: 'sent', deliveredAt: new Date(), errorReason: null },
        });
      }
      return { success: res.success, messageId: res.messageId };
    }

    if (log.channel === 'email' && log.recipientEmail) {
      const res = await emailService.send({
        to: log.recipientEmail,
        subject: `[Retry] ${log.event || 'Notification from Vats Academy'}`,
        html: `<p>Retrying notification: ${log.event || ''}</p>`,
        text: `Retrying notification: ${log.event}`,
        branchId: log.branchId || undefined,
        idempotencyKey: `RETRY-${log.id}-${Date.now()}`,
      });
      if (res.success) {
        await prisma.notificationDispatchLog.update({
          where: { id },
          data: { status: 'sent', deliveredAt: new Date(), errorReason: null },
        });
      }
      return { success: res.success, messageId: res.messageId };
    }

    return this.send({
      recipientId: log.recipientId || 'system',
      recipientPhone: log.recipientPhone || undefined,
      recipientEmail: log.recipientEmail || undefined,
      channel: log.channel as any,
      title: log.event || 'Notification Retry',
      body: `[Retry] Notification ref #${log.id}`,
      branchId: log.branchId || undefined,
    });
  }

  async renderTemplate(code: string, branchId?: string, vars: Record<string, unknown> = {}) {
    const tpl = await notificationsRepository.findTemplateByCode(code, branchId);
    if (!tpl) {
      throw ApiError.notFound(`Notification template '${code}' not found`);
    }

    const title = tpl.subject ? this.interpolate(tpl.subject, vars) : tpl.name;
    const body = this.interpolate(tpl.body, vars);
    const htmlBody = tpl.htmlBody ? this.interpolate(tpl.htmlBody, vars) : undefined;

    return {
      title,
      body,
      htmlBody,
      channel: tpl.channel,
    };
  }
}

export const notificationsService = new NotificationsService();
