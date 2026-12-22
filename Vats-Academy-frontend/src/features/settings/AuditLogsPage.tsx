import React, { useEffect, useState } from 'react';
import { apiClient, unwrapPaginated, extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { DataTable, Column } from '../../components/common/DataTable';
import { PaginationMeta } from '../../types/api.types';
import { formatDateTime } from '../../utils/formatters';
import {
  ShieldAlert,
  Search,
  Filter,
  User,
  Activity,
  Layers,
  RefreshCw,
  Clock,
  Eye,
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { useBranchStore } from '../../stores/branchStore';

export const AuditLogsPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const [logs, setLogs] = useState<any[]>([]);
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [viewDetail, setViewDetail] = useState<any | null>(null);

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
      const res: any = await unwrapPaginated(
        apiClient.get('/audit-logs', {
          params: {
            page,
            limit: pagination.limit,
            module: moduleFilter || undefined,
            action: actionFilter || undefined,
            branchId: currentBranchId || undefined,
          },
        }),
      );
      const raw = res.items || [];
      const items = currentBranchId
        ? raw.filter((l: any) => (l.branchId || l.user?.branchId) === currentBranchId)
        : raw;
      setLogs(items);
      setPagination(
        res.pagination
          ? { ...res.pagination, total: currentBranchId ? items.length : res.pagination.total }
          : pagination,
      );
    } catch (err) {
      toast.error(extractApiError(err));
      console.error('Failed to load audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs(1);
  }, [moduleFilter, actionFilter, currentBranchId]);

  const getActionColor = (action: string) => {
    switch (action?.toLowerCase()) {
      case 'create':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'edit':
      case 'update':
        return 'bg-blue-100 text-brandBlue border-blue-200';
      case 'delete':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'approve':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default:
        return 'bg-surface-100 text-surface-700 border-surface-200';
    }
  };

  const columns: Column<any>[] = [
    {
      header: 'Timestamp',
      cell: (row) => (
        <span className="font-mono text-xs text-surface-600">
          {formatDateTime(row.createdAt || row.timestamp)}
        </span>
      ),
    },
    {
      header: 'Action',
      cell: (row) => (
        <span
          className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase border ${getActionColor(
            row.action,
          )}`}
        >
          {row.action}
        </span>
      ),
    },
    {
      header: 'Module / Entity',
      cell: (row) => (
        <div>
          <span className="font-bold text-xs text-surface-800 block capitalize">{row.module}</span>
          <span className="font-mono text-[10px] text-surface-400">ID: {row.targetId?.slice(0, 12) || 'N/A'}</span>
        </div>
      ),
    },
    {
      header: 'Performed By',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <User className="w-3.5 h-3.5 text-surface-400" />
          <span className="text-xs text-surface-700 font-medium">{row.user?.email || row.userId || 'System'}</span>
        </div>
      ),
    },
    {
      header: 'IP Address',
      cell: (row) => <span className="font-mono text-xs text-surface-500">{row.ipAddress || '127.0.0.1'}</span>,
    },
    {
      header: 'Details',
      cell: (row) => (
        <button
          onClick={() => setViewDetail(row)}
          className="p-1 text-surface-500 hover:text-brandBlue hover:bg-surface-100 rounded transition-colors"
          title="View Payload Diff"
        >
          <Eye className="w-4 h-4" />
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
            <h1 className="text-xl font-bold text-surface-900">Security Audit Logs</h1>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-purple-100 text-purple-800 rounded-full">
              Super-Admin
            </span>
          </div>
          <p className="text-xs text-surface-500 mt-0.5">
            Cryptographic change-log tracking fee updates, payments recorded, role edits, and student transfers
          </p>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2">
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-surface-200 rounded-xl font-semibold text-surface-700"
          >
            <option value="">All Modules</option>
            <option value="payments">Payments</option>
            <option value="fee-structures">Fee Structures</option>
            <option value="students">Students</option>
            <option value="roles">Roles & RBAC</option>
            <option value="branches">Branches</option>
          </select>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-surface-200 rounded-xl font-semibold text-surface-700"
          >
            <option value="">All Actions</option>
            <option value="create">Create</option>
            <option value="edit">Edit</option>
            <option value="delete">Delete</option>
            <option value="approve">Approve</option>
          </select>

          <button
            onClick={() => fetchLogs(pagination.page)}
            className="p-1.5 bg-surface-100 hover:bg-surface-200 rounded-xl text-surface-600 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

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

      {/* Payload Modal */}
      <Modal isOpen={Boolean(viewDetail)} onClose={() => setViewDetail(null)} title="Audit Record Snapshot">
        {viewDetail && (
          <div className="space-y-3 text-xs">
            <div className="p-3 bg-surface-50 rounded-xl border border-surface-200 space-y-1">
              <p>
                <strong>Module:</strong> {viewDetail.module} • <strong>Action:</strong> {viewDetail.action}
              </p>
              <p>
                <strong>Target ID:</strong> {viewDetail.targetId}
              </p>
              <p>
                <strong>User Agent:</strong> {viewDetail.userAgent || 'Web Client'}
              </p>
            </div>

            {viewDetail.oldData && (
              <div>
                <span className="font-bold text-surface-500 block mb-1">Previous State (Old):</span>
                <pre className="p-3 bg-rose-50 text-rose-900 border border-rose-200 rounded-xl overflow-x-auto text-[11px] font-mono">
                  {JSON.stringify(viewDetail.oldData, null, 2)}
                </pre>
              </div>
            )}

            {viewDetail.newData && (
              <div>
                <span className="font-bold text-surface-500 block mb-1">Updated State (New):</span>
                <pre className="p-3 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-xl overflow-x-auto text-[11px] font-mono">
                  {JSON.stringify(viewDetail.newData, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
