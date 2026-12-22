import React, { useEffect, useState } from 'react';
import { notificationsApi } from '../../api/notifications.api';
import { apiClient, extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { useBranchStore } from '../../stores/branchStore';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { PaginationMeta } from '../../types/api.types';
import { formatDate, formatDateTime } from '../../utils/formatters';
import {
  Bell,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Mail,
  MessageSquare,
  Smartphone,
  RefreshCw,
  Megaphone,
} from 'lucide-react';
import { useForm } from 'react-hook-form';

export const NotificationLogsPage: React.FC = () => {
  const { branches, currentBranchId } = useBranchStore();
  const [logs, setLogs] = useState<any[]>([]);
  const [channelFilter, setChannelFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);

  const { register: regBroadcast, handleSubmit: handleBroadcastSubmit, reset: resetBroadcast } = useForm<{
    title: string;
    body: string;
    channel: 'in_app' | 'email' | 'sms' | 'whatsapp';
    category: 'transactional' | 'alert' | 'reminder' | 'promotional';
    branchId?: string;
  }>({
    defaultValues: {
      channel: 'in_app',
      category: 'alert',
    },
  });

  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const fetchLogs = async (page = 1) => {
    setIsLoading(true);
    try {
      const effectiveBranchId = branchFilter || currentBranchId || undefined;
      const res = await notificationsApi.getDispatchLogs({
        page,
        limit: pagination.limit,
        channel: channelFilter || undefined,
        status: statusFilter || undefined,
        branchId: effectiveBranchId,
      });
      const items = effectiveBranchId
        ? (res.items || []).filter((l: any) => l.branchId === effectiveBranchId)
        : (res.items || []);
      setLogs(items);
      setPagination({ ...res.pagination, total: effectiveBranchId ? items.length : res.pagination.total });
    } catch (err) {
      console.error('Failed to load dispatch logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [channelFilter, statusFilter, branchFilter, currentBranchId]);

  const handleResend = async (id: string) => {
    setResendingId(id);
    setAlertMsg(null);
    try {
      await notificationsApi.resendDispatchLog(id);
      const msg = 'Notification re-dispatch successfully initiated!';
      setAlertMsg({ type: 'success', text: msg });
      toast.success(msg);
      fetchLogs(pagination.page);
    } catch (err: any) {
      const errMsg = extractApiError(err);
      setAlertMsg({ type: 'error', text: errMsg });
      toast.error(errMsg);
    } finally {
      setResendingId(null);
    }
  };

  const onBroadcastSubmit = async (data: any) => {
    try {
      await notificationsApi.broadcast({
        title: data.title,
        body: data.body,
        channel: data.channel,
        category: data.category,
        branchId: data.branchId || undefined,
      });
      toast.success('Broadcast notification queued successfully!');
      setIsBroadcastOpen(false);
      resetBroadcast();
      fetchLogs(1);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const getChannelBadge = (channel: string) => {
    switch (channel?.toLowerCase()) {
      case 'whatsapp':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <MessageSquare className="w-3 h-3 text-emerald-600" />
            <span>WhatsApp</span>
          </span>
        );
      case 'email':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-brandBlue border border-blue-200">
            <Mail className="w-3 h-3 text-brandBlue" />
            <span>SMTP Email</span>
          </span>
        );
      case 'sms':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
            <Smartphone className="w-3 h-3 text-purple-600" />
            <span>SMS</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-surface-100 text-surface-700">
            <Bell className="w-3 h-3" />
            <span>In-App</span>
          </span>
        );
    }
  };

  const columns: Column<any>[] = [
    {
      header: 'Dispatched At',
      cell: (row) => <span className="text-xs text-surface-600 font-mono">{formatDateTime(row.dispatchedAt || row.createdAt)}</span>,
    },
    {
      header: 'Channel',
      cell: (row) => getChannelBadge(row.channel),
    },
    {
      header: 'Event / Subject',
      cell: (row) => (
        <div>
          <span className="font-semibold text-xs text-surface-900 block truncate max-w-xs">{row.event || 'System Event'}</span>
          {row.recipientPhone && <span className="text-[10px] text-surface-500 font-mono block">+91 {row.recipientPhone}</span>}
          {row.recipientEmail && <span className="text-[10px] text-surface-500 font-mono block">{row.recipientEmail}</span>}
          {row.messageId && <span className="text-[9px] text-surface-400 font-mono block truncate max-w-xs">{row.messageId}</span>}
        </div>
      ),
    },
    {
      header: 'Branch',
      cell: (row) => (
        <span className="text-xs font-semibold text-surface-700 bg-surface-100 px-2 py-0.5 rounded-md">
          {row.branch?.name || 'All Branches'}
        </span>
      ),
    },
    {
      header: 'Delivery Status',
      cell: (row) => {
        const s = row.status?.toLowerCase();
        if (s === 'sent') {
          return (
            <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md">
              Delivered
            </span>
          );
        } else if (s === 'failed') {
          return (
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 rounded-md">
                Failed
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await apiClient.post(`/notifications/logs/${row.id}/retry`);
                    toast.success('Notification queued for retry');
                    fetchLogs();
                  } catch {
                    toast.error('Retry failed — check provider settings');
                  }
                }}
                className="px-2 py-0.5 text-[10px] font-semibold bg-brandBlue/10 text-brandBlue hover:bg-brandBlue/20 rounded-md transition-colors cursor-pointer"
              >
                Retry
              </button>
            </div>
          );
        }
        return (
          <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 rounded-md">
            {row.status || 'Skipped'}
          </span>
        );
      },
    },
    {
      header: 'Error / Reason',
      cell: (row) => (
        <span className="text-[11px] text-surface-500 italic max-w-xs truncate block">
          {row.errorReason || '—'}
        </span>
      ),
    },
    {
      header: 'Action',
      cell: (row) => (
        <button
          onClick={() => handleResend(row.id)}
          disabled={resendingId === row.id}
          className="px-2.5 py-1 text-xs font-semibold bg-surface-100 hover:bg-brandBlue hover:text-white text-surface-700 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
        >
          {resendingId === row.id ? (
            <span className="w-3 h-3 border-2 border-brandBlue border-t-transparent rounded-full animate-spin" />
          ) : (
            <RotateCcw className="w-3 h-3" />
          )}
          <span>Resend</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-surface-900">Notification Logs & Dispatch Queue</h1>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-brandBlue text-white rounded-full">
              Audit Trail
            </span>
          </div>
          <p className="text-xs text-surface-500 mt-0.5">
            Real-time delivery verification for WhatsApp receipts, SMTP payment confirmations, and manual resend
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsBroadcastOpen(true)}
            className="px-3.5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>Send Broadcast</span>
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-surface-200 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          {/* Channel Filter */}
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-xl font-semibold text-surface-700"
          >
            <option value="">All Channels</option>
            <option value="whatsapp">WhatsApp Only</option>
            <option value="email">SMTP Email Only</option>
            <option value="sms">SMS Only</option>
            <option value="in_app">In-App Only</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-xl font-semibold text-surface-700"
          >
            <option value="">All Statuses</option>
            <option value="sent">Delivered (Sent)</option>
            <option value="failed">Failed Delivery</option>
            <option value="skipped">Skipped</option>
          </select>

          {/* Branch Filter */}
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-xl font-semibold text-surface-700"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() => fetchLogs(pagination.page)}
          className="p-1.5 bg-surface-100 hover:bg-surface-200 rounded-xl text-surface-600 transition-colors"
          title="Refresh logs"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {alertMsg && (
        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between ${
            alertMsg.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          <span>{alertMsg.text}</span>
          <button onClick={() => setAlertMsg(null)} className="text-surface-400 hover:text-surface-600">
            ✕
          </button>
        </div>
      )}

      {/* Logs Table */}
      <div className="bg-white rounded-2xl border border-surface-200 shadow-xs overflow-hidden">
        <DataTable
          columns={columns}
          data={logs}
          pagination={pagination}
          isLoading={isLoading}
          onPageChange={(p) => fetchLogs(p)}
        />
      </div>

      {/* Broadcast Modal */}
      <Modal
        isOpen={isBroadcastOpen}
        onClose={() => setIsBroadcastOpen(false)}
        title="Send Broadcast Announcement"
      >
        <form onSubmit={handleBroadcastSubmit(onBroadcastSubmit)} className="space-y-4">
          <p className="text-xs text-surface-500">
            Dispatch an administrative announcement across target communication channels.
          </p>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Announcement Title *</label>
            <input
              type="text"
              {...regBroadcast('title', { required: true, minLength: 2 })}
              placeholder="e.g. Holiday Notice or Fee Due Reminder"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Message Content *</label>
            <textarea
              {...regBroadcast('body', { required: true, minLength: 2 })}
              rows={3}
              placeholder="Full announcement message..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Channel *</label>
              <select
                {...regBroadcast('channel', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="in_app">In-App Drawer</option>
                <option value="email">Email Notification</option>
                <option value="whatsapp">WhatsApp Message</option>
                <option value="sms">SMS Text</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Category *</label>
              <select
                {...regBroadcast('category', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="alert">Critical Alert</option>
                <option value="transactional">Transactional</option>
                <option value="reminder">Reminder</option>
                <option value="promotional">Promotional</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Target Branch (Optional)</label>
            <select
              {...regBroadcast('branchId')}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="">All Branches (Global Broadcast)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsBroadcastOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg shadow-sm"
            >
              Send Broadcast
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
