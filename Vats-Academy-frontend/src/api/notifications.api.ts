import { apiClient, unwrap, unwrapPaginated } from './axiosInstance';
import { Notification, NotificationTemplate } from '../types/models.types';
import { PaginatedResult } from '../types/api.types';

export const notificationsApi = {
  getInbox: async (params?: { isRead?: boolean; page?: number; limit?: number }): Promise<PaginatedResult<Notification>> => {
    return unwrapPaginated(apiClient.get('/notifications', { params }));
  },

  getUnreadCount: async (): Promise<{ unreadCount: number }> => {
    return unwrap(apiClient.get('/notifications/unread-count'));
  },

  markAsRead: async (id: string): Promise<Notification> => {
    return unwrap(apiClient.patch(`/notifications/${id}/read`));
  },

  markAllAsRead: async (): Promise<{ message: string }> => {
    return unwrap(apiClient.patch('/notifications/mark-all-read'));
  },

  deleteNotification: async (id: string): Promise<void> => {
    await apiClient.delete(`/notifications/${id}`);
  },

  getPreferences: async (): Promise<any> => {
    return unwrap(apiClient.get('/notifications/user/preferences'));
  },

  updatePreferences: async (data: any): Promise<any> => {
    return unwrap(apiClient.patch('/notifications/user/preferences', data));
  },

  broadcast: async (data: {
    title: string;
    body: string;
    targetRole?: string;
    targetBranchId?: string;
    roleSlug?: string;
    branchId?: string;
    channel?: 'in_app' | 'email' | 'sms' | 'whatsapp';
    category?: 'transactional' | 'alert' | 'reminder' | 'promotional';
  }): Promise<any> => {
    const payload = {
      title: data.title,
      body: data.body,
      branchId: data.branchId || data.targetBranchId || undefined,
      roleSlug: data.roleSlug || data.targetRole || undefined,
      channel: data.channel || 'in_app',
      category: data.category || 'transactional',
    };
    return unwrap(apiClient.post('/notifications/broadcast', payload));
  },

  getTemplates: async (): Promise<NotificationTemplate[]> => {
    return unwrap(apiClient.get('/notifications/admin/templates'));
  },

  createTemplate: async (data: Partial<NotificationTemplate>): Promise<NotificationTemplate> => {
    return unwrap(apiClient.post('/notifications/admin/templates', data));
  },

  updateTemplate: async (id: string, data: Partial<NotificationTemplate>): Promise<NotificationTemplate> => {
    return unwrap(apiClient.patch(`/notifications/admin/templates/${id}`, data));
  },

  getDispatchLogs: async (params?: { channel?: string; status?: string; branchId?: string; search?: string; page?: number; limit?: number }): Promise<PaginatedResult<any>> => {
    return unwrapPaginated(apiClient.get('/notifications/admin/logs', { params }));
  },

  resendDispatchLog: async (id: string): Promise<any> => {
    return unwrap(apiClient.post(`/notifications/admin/logs/${id}/resend`));
  },
};
