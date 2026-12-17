import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUIStore } from '../stores/uiStore';
import { notificationsApi } from '../api/notifications.api';
import { Notification } from '../types/models.types';
import { formatDateTime } from '../utils/formatters';
import { X, CheckCheck, Trash2, Bell } from 'lucide-react';

export const NotificationsDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { notificationDrawerOpen, setNotificationDrawerOpen } = useUIStore();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchNotifications = async () => {
    setIsLoading(true);
    try {
      const [inboxRes, logsRes] = await Promise.all([
        notificationsApi.getInbox({ limit: 20 }),
        (notificationsApi as any).getDispatchLogs
          ? (notificationsApi as any).getDispatchLogs({ limit: 15 }).catch(() => ({ items: [] }))
          : Promise.resolve({ items: [] }),
      ]);
      const inboxItems = inboxRes.items || [];
      const logItems = (logsRes.items || []).map((log: any) => ({
        id: `log-${log.id}`,
        title: log.subject || log.templateName || log.eventKey || 'ERP Notification',
        message: `${log.channel || 'System'} → ${log.recipientPhone || log.recipientEmail || 'Student'} (${log.status || 'Dispatched'})`,
        isRead: true,
        createdAt: log.dispatchedAt || log.createdAt,
      }));
      const merged = [...inboxItems, ...logItems].sort(
        (a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
      setNotifications(merged as any);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (notificationDrawerOpen) {
      fetchNotifications();
    }
  }, [notificationDrawerOpen]);

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkRead = async (id: string) => {
    try {
      await notificationsApi.markAsRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await notificationsApi.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  if (!notificationDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div
        className="fixed inset-0 bg-surface-900/40 backdrop-blur-xs transition-opacity"
        onClick={() => setNotificationDrawerOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-l border-surface-200">
          {/* Header */}
          <div className="p-4 border-b border-surface-200 flex items-center justify-between bg-surface-50">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-brandBlue" />
              <h2 className="text-base font-semibold text-surface-900">Notifications</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleMarkAllRead}
                title="Mark all as read"
                className="p-1.5 text-surface-500 hover:text-brandBlue hover:bg-surface-200 rounded-lg transition-colors"
              >
                <CheckCheck className="w-4 h-4" />
              </button>
              <button
                onClick={() => setNotificationDrawerOpen(false)}
                className="p-1.5 text-surface-500 hover:text-surface-700 hover:bg-surface-200 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto divide-y divide-surface-100 p-2">
            {isLoading ? (
              <div className="p-8 text-center text-sm text-surface-400">Loading notifications...</div>
            ) : notifications.length === 0 ? (
              <div className="p-12 text-center text-sm text-surface-400 flex flex-col items-center">
                <Bell className="w-8 h-8 text-surface-300 mb-2 stroke-[1.5]" />
                No notifications in your inbox
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-lg transition-colors flex items-start justify-between gap-3 ${
                    n.isRead ? 'bg-white hover:bg-surface-50' : 'bg-blue-50/40 hover:bg-blue-50/70 border-l-4 border-brandBlue'
                  }`}
                >
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => {
                      if (!n.isRead) handleMarkRead(n.id);
                      setNotificationDrawerOpen(false);
                      const meta = (n as any).metadata || {};
                      const text = `${n.title || ''} ${n.message || ''}`.toLowerCase();
                      if (meta.leadId) {
                        navigate(`/crm/leads/${meta.leadId}`);
                      } else if (text.includes('lead') || text.includes('enquiry') || text.includes('assigned')) {
                        navigate('/crm/leads');
                      } else if (text.includes('payment') || text.includes('fee') || text.includes('receipt')) {
                        navigate('/fees/payments');
                      }
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className={`text-xs font-semibold truncate ${n.isRead ? 'text-surface-800' : 'text-brandDark'}`}>
                        {n.title}
                      </h4>
                      <span className="text-[10px] text-surface-400 whitespace-nowrap ml-2">
                        {formatDateTime(n.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-surface-600 mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(n.id)}
                    className="text-surface-300 hover:text-rose-600 p-1 rounded transition-colors self-start"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
