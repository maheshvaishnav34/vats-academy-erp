import React, { useEffect, useState } from 'react';
import { feesApi } from '../../api/fees.api';
import { studentsApi } from '../../api/students.api';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { Refund, Student } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Plus, Undo2, Check, X, CreditCard } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useBranchStore } from '../../stores/branchStore';

export const RefundsPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentPayments, setStudentPayments] = useState<any[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(false);

  // Modals
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<Refund | null>(null);
  const [processTarget, setProcessTarget] = useState<Refund | null>(null);

  const { register: regReq, handleSubmit: handleReqSubmit, watch: watchReq, reset: resetReq } = useForm<{
    studentId: string;
    paymentId: string;
    amount: number;
    reason: string;
  }>();

  const { register: regRev, handleSubmit: handleRevSubmit, watch: watchRev, reset: resetRev } = useForm<{
    action: 'approve' | 'reject';
    rejectionReason?: string;
    notes?: string;
  }>({
    defaultValues: {
      action: 'approve',
      notes: '',
      rejectionReason: '',
    },
  });

  const { register: regProc, handleSubmit: handleProcSubmit, reset: resetProc } = useForm<{
    refundMethod: 'bank_transfer' | 'cheque' | 'cash' | 'online_gateway' | 'upi';
    transactionRef: string;
    notes?: string;
  }>({
    defaultValues: {
      refundMethod: 'bank_transfer',
      transactionRef: '',
      notes: '',
    },
  });

  const selectedDecision = watchRev('action');
  const selectedStudentId = watchReq('studentId');

  useEffect(() => {
    if (!selectedStudentId) {
      setStudentPayments([]);
      return;
    }
    setLoadingPayments(true);
    feesApi
      .getPayments({ studentId: selectedStudentId, limit: 50 })
      .then((res) => {
        const items = (res.items || []).filter(
          (p: any) => p.status === 'successful' || p.status === 'SUCCESS' || p.status === 'verified'
        );
        setStudentPayments(items);
      })
      .catch(() => setStudentPayments([]))
      .finally(() => setLoadingPayments(false));
  }, [selectedStudentId]);

  const fetchRefunds = async (page = 1) => {
    setIsLoading(true);
    try {
      const res = await feesApi.getRefunds({
        page,
        limit: pagination.limit,
        branchId: currentBranchId || undefined,
      } as any);
      const items = currentBranchId
        ? (res.items || []).filter((r: any) => (r.branchId || r.student?.branchId) === currentBranchId)
        : (res.items || []);
      setRefunds(items);
      setPagination({ ...res.pagination, total: currentBranchId ? items.length : res.pagination.total });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRefunds(1);
    studentsApi
      .getAll({ limit: 100, branchId: currentBranchId || undefined } as any)
      .then((res) => setStudents(res.items))
      .catch(() => setStudents([]));
  }, [currentBranchId]);

  const onRequestSubmit = async (data: any) => {
    try {
      await feesApi.requestRefund({
        ...data,
        amount: Number(data.amount),
        paymentId: data.paymentId,
      });
      toast.success('Refund request submitted successfully');
      setIsRequestOpen(false);
      resetReq();
      fetchRefunds(1);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const onReviewSubmit = async (data: { action: 'approve' | 'reject'; rejectionReason?: string; notes?: string }) => {
    if (!reviewTarget) return;
    try {
      await feesApi.reviewRefund(reviewTarget.id, data.action, data.notes, data.rejectionReason);
      toast.success(`Refund marked as ${data.action.toUpperCase()}`);
      setReviewTarget(null);
      resetRev();
      fetchRefunds(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const onProcessSubmit = async (data: {
    refundMethod: 'bank_transfer' | 'cheque' | 'cash' | 'online_gateway' | 'upi';
    transactionRef: string;
    notes?: string;
  }) => {
    if (!processTarget) return;
    try {
      await feesApi.processRefund(processTarget.id, {
        refundMethod: data.refundMethod,
        transactionRef: data.transactionRef,
        notes: data.notes,
      });
      toast.success('Refund processed and disbursed successfully');
      setProcessTarget(null);
      resetProc();
      fetchRefunds(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const columns: Column<Refund>[] = [
    {
      header: 'Refund #',
      accessorKey: 'refundNumber',
      cell: (row) => (
        <span className="font-mono font-bold text-brandBlue">
          {row.refundNumber || row.refundNo}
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
      header: 'Amount Requested',
      cell: (row) => <span className="font-mono font-bold text-rose-600">{formatCurrency(row.amount)}</span>,
    },
    {
      header: 'Reason',
      accessorKey: 'reason',
      cell: (row) => <span className="text-xs text-surface-600 line-clamp-1">{row.reason}</span>,
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Date',
      cell: (row) => formatDate(row.createdAt),
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          {row.status === 'REQUESTED' && (
            <button
              onClick={() => {
                setReviewTarget(row);
                resetRev();
              }}
              className="px-2.5 py-1 bg-brandBlue text-white text-xs font-semibold rounded-lg hover:bg-brandBlueHover"
            >
              Review
            </button>
          )}

          {row.status === 'APPROVED' && (
            <button
              onClick={() => {
                setProcessTarget(row);
                resetProc();
              }}
              className="px-2.5 py-1 bg-emerald-600 text-white text-xs font-semibold rounded-lg hover:bg-emerald-700"
            >
              Process Payout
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
          <h1 className="text-xl font-bold text-surface-900">Fee Refunds & Reimbursements</h1>
          <p className="text-xs text-surface-500 mt-0.5">Manage student refund requests, manager approvals and bank payouts</p>
        </div>

        <button
          onClick={() => setIsRequestOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Request Refund</span>
        </button>
      </div>

      <DataTable
        columns={columns}
        data={refunds}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchRefunds(p)}
      />

      {/* Request Refund Modal */}
      <Modal isOpen={isRequestOpen} onClose={() => setIsRequestOpen(false)} title="Initiate Refund Request">
        <form onSubmit={handleReqSubmit(onRequestSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Student *</label>
            <select
              {...regReq('studentId', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} ({s.studentCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Select Verified Payment *</label>
            <select
              {...regReq('paymentId', { required: true })}
              disabled={!selectedStudentId || loadingPayments}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none disabled:opacity-60"
            >
              <option value="">
                {!selectedStudentId
                  ? 'Select a student first...'
                  : loadingPayments
                  ? 'Loading payments...'
                  : studentPayments.length === 0
                  ? 'No verified payments found for this student'
                  : 'Select payment to refund...'}
              </option>
              {studentPayments.map((p: any) => (
                <option key={p.id} value={p.id}>
                  {formatCurrency(p.amount)} — {p.paymentMode || p.method || 'Payment'} ({formatDate(p.paidAt || p.createdAt)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Refund Amount (₹) *</label>
            <input
              type="number"
              {...regReq('amount', { required: true })}
              placeholder="e.g. 15000"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Justification Reason *</label>
            <textarea
              {...regReq('reason', { required: true })}
              rows={3}
              placeholder="Admission cancellation or excess fee payment..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsRequestOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm"
            >
              Submit Request
            </button>
          </div>
        </form>
      </Modal>

      {/* Review Modal */}
      <Modal isOpen={Boolean(reviewTarget)} onClose={() => setReviewTarget(null)} title="Review Refund Request">
        <form onSubmit={handleRevSubmit(onReviewSubmit)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Reviewing refund <strong className="font-mono text-brandBlue">{reviewTarget?.refundNumber || reviewTarget?.refundNo}</strong> of{' '}
            {formatCurrency(reviewTarget?.amount)}
          </p>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Decision *</label>
            <select
              {...regRev('action', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="approve">Approve Refund</option>
              <option value="reject">Reject Refund</option>
            </select>
          </div>

          {selectedDecision === 'reject' && (
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Rejection Reason *</label>
              <textarea
                {...regRev('rejectionReason', { required: selectedDecision === 'reject', minLength: 3 })}
                rows={2}
                placeholder="Explain why this refund request cannot be accepted..."
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Review Notes (Optional)</label>
            <textarea
              {...regRev('notes')}
              rows={2}
              placeholder="Internal notes or remarks..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg"
            >
              Save Decision
            </button>
          </div>
        </form>
      </Modal>

      {/* Process Modal */}
      <Modal isOpen={Boolean(processTarget)} onClose={() => setProcessTarget(null)} title="Process Bank Payout">
        <form onSubmit={handleProcSubmit(onProcessSubmit)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Record payout disbursement for{' '}
            <strong className="font-mono text-brandBlue">{processTarget?.refundNumber || processTarget?.refundNo}</strong> ({formatCurrency(processTarget?.amount)})
          </p>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Payout Method *</label>
            <select
              {...regProc('refundMethod', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="bank_transfer">Bank Transfer (NEFT/RTGS/IMPS)</option>
              <option value="cheque">Account Payee Cheque</option>
              <option value="upi">UPI Disbursement</option>
              <option value="cash">Cash Voucher</option>
              <option value="online_gateway">Online Payment Gateway</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Bank Payment Reference / UTR *</label>
            <input
              type="text"
              {...regProc('transactionRef', { required: true })}
              placeholder="e.g. UTR #123456789012"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Disbursement Remarks (Optional)</label>
            <textarea
              {...regProc('notes')}
              rows={2}
              placeholder="Paid from central treasury account..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProcessTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
            >
              Confirm Payout Execution
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
