import React, { useEffect, useState } from 'react';
import { feesApi } from '../../api/fees.api';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { useBranchStore } from '../../stores/branchStore';
import { Receipt } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { OfficialFeeReceiptModal } from '../../components/fees/OfficialFeeReceiptModal';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Receipt as ReceiptIcon, Printer, Download, CheckCircle, Ban, Search, RefreshCw } from 'lucide-react';
import { useForm } from 'react-hook-form';

export const ReceiptsPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [printTarget, setPrintTarget] = useState<Receipt | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Receipt | null>(null);

  const { register: regCancel, handleSubmit: handleCancelSubmit, reset: resetCancel } = useForm<{
    reason: string;
  }>();

  const fetchReceipts = async (page = 1, searchQuery = search) => {
    setIsLoading(true);
    try {
      const res = await feesApi.getReceipts({
        page,
        limit: pagination.limit,
        branchId: currentBranchId || undefined,
        search: searchQuery.trim() || undefined,
      });
      setReceipts(res.items || []);
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReceipts(1);
  }, [currentBranchId]);

  const onCancelReceipt = async (data: { reason: string }) => {
    if (!cancelTarget) return;
    try {
      await feesApi.cancelReceipt(cancelTarget.id, data.reason);
      toast.success('Fee receipt cancelled successfully');
      setCancelTarget(null);
      resetCancel();
      fetchReceipts(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const columns: Column<Receipt>[] = [
    {
      header: 'Receipt #',
      accessorKey: 'receiptNumber',
      cell: (row) => (
        <span className="font-mono font-bold text-brandBlue">
          {row.receiptNumber || row.receiptNo}
        </span>
      ),
    },
    {
      header: 'Student',
      cell: (row) => (
        <div>
          <span className="font-semibold text-surface-900">
            {row.student?.firstName} {row.student?.lastName}
          </span>
          <span className="block text-[11px] font-mono text-surface-400">{row.student?.studentCode}</span>
        </div>
      ),
    },
    {
      header: 'Amount Paid',
      cell: (row) => <span className="font-mono font-bold text-emerald-700">{formatCurrency(row.amount)}</span>,
    },
    {
      header: 'Issue Date',
      cell: (row) => formatDate(row.createdAt || (row as any).receiptDate),
    },
    {
      header: 'Status',
      cell: (row) => (
        <StatusBadge status={row.isCancelled || (row as any).cancelledAt ? 'CANCELLED' : 'ACTIVE'} />
      ),
    },
    {
      header: 'Actions',
      cell: (row) => {
        const isCancelled = Boolean(row.isCancelled || (row as any).cancelledAt);
        return (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPrintTarget(row)}
              className="px-2.5 py-1 bg-surface-100 hover:bg-surface-200 text-surface-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-brandBlue" />
              <span>Print Slip</span>
            </button>
            <button
              onClick={() => {
                setPrintTarget(row);
                setTimeout(() => window.print(), 450);
              }}
              className="px-2.5 py-1 bg-brandBlue/10 hover:bg-brandBlue/20 text-brandBlue text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
              title="Download Receipt as PDF"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
            {!isCancelled && (
              <button
                onClick={() => {
                  setCancelTarget(row);
                  resetCancel();
                }}
                className="p-1.5 text-surface-400 hover:text-rose-600 rounded hover:bg-surface-100"
                title="Cancel Receipt"
              >
                <Ban className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Fee Receipts Archive</h1>
          <p className="text-xs text-surface-500 mt-0.5">View and print official university admission fee receipts</p>
          {(() => {
            try {
              const raw = localStorage.getItem('vats_institution_settings');
              const inst = raw ? JSON.parse(raw) : null;
              if (!inst?.institutionName) return null;
              return (
                <p className="text-[11px] font-semibold text-brandBlue mt-1">
                  Institution: {inst.institutionName} ({inst.legalName || 'Vats Academy Pvt. Ltd.'}) • {inst.receiptTitle || 'Fee Receipt'}
                </p>
              );
            } catch {
              return null;
            }
          })()}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-surface-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') fetchReceipts(1, search);
              }}
              placeholder="Search receipt #, student..."
              className="w-full pl-9 pr-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg text-xs focus:outline-none"
            />
          </div>
          <button
            onClick={() => fetchReceipts(1, search)}
            className="px-3 py-1.5 bg-white border border-surface-200 hover:bg-surface-50 text-surface-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brandBlue ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={receipts}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchReceipts(p)}
      />

      {/* University-Standard Official Fee Receipt Modal */}
      <OfficialFeeReceiptModal
        receipt={printTarget}
        isOpen={Boolean(printTarget)}
        onClose={() => setPrintTarget(null)}
      />

      {/* Cancel Receipt Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Fee Receipt"
      >
        <form onSubmit={handleCancelSubmit(onCancelReceipt)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Are you sure you want to cancel receipt{' '}
            <strong className="font-mono text-rose-600">
              {cancelTarget?.receiptNumber || cancelTarget?.receiptNo}
            </strong>
            ? This action cannot be reversed.
          </p>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Cancellation Reason *</label>
            <textarea
              {...regCancel('reason', { required: true, minLength: 3 })}
              rows={3}
              placeholder="e.g. Duplicate receipt or transaction bounced"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none"
            />
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Dismiss
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm"
            >
              Confirm Cancellation
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
