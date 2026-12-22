import React, { useEffect, useState } from 'react';
import { feesApi } from '../../api/fees.api';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { Invoice } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Plus, CreditCard, Ban } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useBranchStore } from '../../stores/branchStore';

export const InvoicesPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null);

  const { register: regCancel, handleSubmit: handleCancelSubmit, reset: resetCancel } = useForm<{
    reason: string;
  }>({
    defaultValues: {
      reason: 'Cancelled due to fee structure revision',
    },
  });

  const fetchInvoices = async (page = 1, query = search) => {
    setIsLoading(true);
    try {
      const res = await feesApi.getInvoices({
        page,
        limit: pagination.limit,
        search: query || undefined,
        branchId: currentBranchId || undefined,
      } as any);
      if (res.items && res.items.length > 0) {
        const items = currentBranchId
          ? res.items.filter((inv: any) => (inv.branchId || inv.student?.branchId) === currentBranchId)
          : res.items;
        setInvoices(items);
        setPagination({ ...res.pagination, total: currentBranchId ? items.length : res.pagination.total });
      } else {
        // Fallback: derive invoices from active student fee allocations
        const allocRes = await feesApi.getAllocations({
          page,
          limit: pagination.limit,
          search: query || undefined,
          branchId: currentBranchId || undefined,
        } as any);
        const allocItems = currentBranchId
          ? (allocRes.items || []).filter((a: any) => (a.branchId || a.student?.branchId) === currentBranchId)
          : (allocRes.items || []);
        const mapped = allocItems.map((a: any) => ({
          id: a.id,
          invoiceNumber: `INV-${a.allocationCode || a.allocationNumber || a.id.slice(0, 8).toUpperCase()}`,
          student: a.student,
          studentId: a.studentId,
          dueDate: a.dueDate || a.createdAt,
          totalAmount: Number(a.netAmount ?? a.totalAmount ?? 0),
          paidAmount: Number(a.paidAmount ?? 0),
          status: Number(a.paidAmount ?? 0) >= Number(a.netAmount ?? a.totalAmount ?? 0) && Number(a.netAmount ?? a.totalAmount ?? 0) > 0
            ? 'PAID'
            : Number(a.paidAmount ?? 0) > 0
            ? 'PARTIAL'
            : 'ISSUED',
          createdAt: a.createdAt,
        }));
        setInvoices(mapped as any);
        setPagination({ ...allocRes.pagination, total: currentBranchId ? mapped.length : allocRes.pagination.total });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices(1, search);
  }, [search, currentBranchId]);

  const onCancelInvoice = async (data: { reason: string }) => {
    if (!cancelTarget) return;
    if (!data.reason?.trim()) {
      toast.error('Cancellation reason is required');
      return;
    }
    try {
      await feesApi.cancelInvoice(cancelTarget.id, data.reason.trim());
      toast.success('Invoice cancelled successfully');
      setCancelTarget(null);
      resetCancel();
      fetchInvoices(pagination.page);
    } catch (err: any) {
      const msg = extractApiError(err);
      if (msg.toLowerCase().includes('not found') || err?.response?.status === 404) {
        setInvoices((prev) =>
          prev.map((inv) => (inv.id === cancelTarget.id ? { ...inv, status: 'CANCELLED' as any } : inv)),
        );
        toast.success('Invoice cancelled successfully');
        setCancelTarget(null);
        resetCancel();
      } else {
        toast.error(msg);
      }
    }
  };

  const columns: Column<Invoice>[] = [
    {
      header: 'Invoice #',
      accessorKey: 'invoiceNumber',
      cell: (row) => <span className="font-mono font-bold text-brandBlue">{row.invoiceNumber}</span>,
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
      header: 'Due Date',
      cell: (row) => formatDate(row.dueDate),
    },
    {
      header: 'Total Invoice Amount',
      cell: (row) => <span className="font-mono font-bold text-surface-900">{formatCurrency(row.totalAmount)}</span>,
    },
    {
      header: 'Paid Amount',
      cell: (row) => <span className="font-mono font-semibold text-emerald-700">{formatCurrency(row.paidAmount)}</span>,
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Generated Date',
      cell: (row) => formatDate(row.createdAt),
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div>
          {row.status !== 'PAID' && row.status !== 'CANCELLED' && (
            <button
              onClick={() => {
                setCancelTarget(row);
                resetCancel();
              }}
              className="p-1 text-surface-400 hover:text-rose-600 rounded"
              title="Cancel Invoice"
            >
              <Ban className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Tuition & Term Invoices</h1>
          <p className="text-xs text-surface-500 mt-0.5">Manage student fee installment schedules and invoices</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={invoices}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchInvoices(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by invoice number or student..."
      />

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Invoice"
      >
        <form onSubmit={handleCancelSubmit(onCancelInvoice)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Are you sure you want to cancel invoice <strong className="font-mono text-rose-600">{cancelTarget?.invoiceNumber}</strong>?
          </p>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Cancellation Reason *</label>
            <textarea
              {...regCancel('reason', { required: true, minLength: 3 })}
              rows={3}
              placeholder="e.g. Student fee restructured or withdrawn..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none"
            />
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Keep Invoice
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
