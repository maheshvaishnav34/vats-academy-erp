import React, { useEffect, useState } from 'react';
import { feesApi } from '../../api/fees.api';
import { studentsApi } from '../../api/students.api';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { StudentFeeAllocation, FeeStructure, Student, FeeInstallment } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { useBranchStore } from '../../stores/branchStore';
import { Plus, Tag, FileSpreadsheet, Gift, BookOpen, AlertCircle, Calendar, Layers } from 'lucide-react';
import { useForm } from 'react-hook-form';

export const FeeAllocationsPage: React.FC = () => {
  const { currentBranchId, branches } = useBranchStore();
  const [allocations, setAllocations] = useState<StudentFeeAllocation[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [scholarships, setScholarships] = useState<any[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modals
  const [isAllocateOpen, setIsAllocateOpen] = useState(false);
  const [waiverTarget, setWaiverTarget] = useState<StudentFeeAllocation | null>(null);
  const [ledgerTarget, setLedgerTarget] = useState<any | null>(null);
  const [installmentsTarget, setInstallmentsTarget] = useState<StudentFeeAllocation | null>(null);
  const [isLedgerLoading, setIsLedgerLoading] = useState(false);

  const { register: regAlloc, handleSubmit: handleAllocSubmit, reset: resetAlloc } = useForm<{
    studentId: string;
    feeStructureId: string;
    branchId: string;
    planType: 'single' | 'semester' | 'quarterly' | 'monthly';
    scholarshipId?: string;
  }>({
    defaultValues: {
      planType: 'single',
    },
  });

  const { register: regWaiver, handleSubmit: handleWaiverSubmit, reset: resetWaiver } = useForm<{
    amount: number;
    reason: string;
  }>();

  const fetchAllocations = async (page = 1) => {
    setIsLoading(true);
    try {
      const res: any = await feesApi.getAllocations({
        page,
        limit: pagination.limit,
        branchId: currentBranchId || undefined,
      } as any);
      const raw = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
      const items = currentBranchId
        ? raw.filter((item: any) => !item.branchId || item.branchId === currentBranchId ? item.branchId === currentBranchId : false)
        : raw;
      setAllocations(items);
      if (res?.pagination) {
        setPagination({ ...res.pagination, total: currentBranchId ? items.length : res.pagination.total });
      }
    } catch (err) {
      console.error(err);
      setAllocations([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllocations(1);
    feesApi
      .getStructures({ limit: 100, branchId: currentBranchId || undefined } as any)
      .then((res) => {
        const raw = res?.items || (Array.isArray(res) ? res : []);
        setStructures(currentBranchId ? raw.filter((s: any) => s.branchId === currentBranchId) : raw);
      })
      .catch(() => setStructures([]));
    studentsApi
      .getAll({ limit: 100, branchId: currentBranchId || undefined } as any)
      .then((res) => setStudents(res?.items || (Array.isArray(res) ? res : [])))
      .catch(() => setStudents([]));
    feesApi
      .getScholarships({ limit: 100 })
      .then((res: any) => setScholarships(res?.items || (Array.isArray(res) ? res : [])))
      .catch(() => setScholarships([]));
  }, [currentBranchId]);

  const onAllocateSubmit = async (data: {
    studentId: string;
    feeStructureId: string;
    branchId: string;
    planType: 'single' | 'semester' | 'quarterly' | 'monthly';
    scholarshipId?: string;
  }) => {
    try {
      const selectedStudent = students.find((s) => s.id === data.studentId);
      const branchId = data.branchId || selectedStudent?.branchId || currentBranchId || branches[0]?.id;

      await feesApi.createAllocation({
        studentId: data.studentId,
        feeStructureId: data.feeStructureId,
        branchId,
        planType: data.planType || 'single',
        scholarshipId: data.scholarshipId || undefined,
      });

      toast.success('Fee structure allocated successfully');
      setIsAllocateOpen(false);
      resetAlloc();
      fetchAllocations(1);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const onWaiverSubmit = async (data: { amount: number; reason: string }) => {
    if (!waiverTarget) return;
    try {
      await feesApi.applyWaiver(waiverTarget.id, {
        amount: Number(data.amount),
        reason: data.reason,
      });
      toast.success('Scholarship/waiver applied successfully');
      setWaiverTarget(null);
      resetWaiver();
      fetchAllocations(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const handleOpenLedger = async (studentId: string) => {
    setIsLedgerLoading(true);
    try {
      const ledger: any = await feesApi.getStudentLedger(studentId);
      const existingEntries = ledger?.entries || [];
      if (existingEntries.length === 0) {
        const alloc = allocations.find((a: any) => a.studentId === studentId || a.student?.id === studentId) as any;
        const payRes = await feesApi.getPayments({ studentId, limit: 100 } as any).catch(() => ({ items: [] }));
        const pays = (payRes.items || []).filter((p: any) =>
          ['SUCCESS', 'SUCCESSFUL', 'CONFIRMED', 'PAID', 'VERIFIED'].includes((p.status || '').toUpperCase()),
        );
        const instSum = Array.isArray(alloc?.installments) ? alloc.installments.reduce((s: number, i: any) => s + Number(i.amount || 0), 0) : 0;
        const gross = Number(alloc?.totalGrossAmount || alloc?.totalAmount || alloc?.feeStructure?.totalAmount || alloc?.amount || instSum || 0);
        const waiver = Number(alloc?.scholarshipAmount || 0) + Number(alloc?.waiverAmount || 0);
        const netPayable = Number(alloc?.netPayableAmount || Math.max(0, gross - waiver));
        const synthEntries: any[] = [];
        if (netPayable > 0) {
          synthEntries.push({
            date: alloc?.createdAt || new Date().toISOString(),
            description: `Fee Package: ${alloc?.feeStructure?.name || 'Tuition Fee'}`,
            debit: netPayable,
            credit: 0,
          });
        }
        pays.forEach((p: any) => {
          synthEntries.push({
            date: p.paidAt || p.createdAt,
            description: `Payment (${p.paymentCode || p.method || 'POS'})`,
            debit: 0,
            credit: Number(p.amount || 0),
          });
        });
        const totalPaid = pays.reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
        setLedgerTarget({
          ...ledger,
          entries: synthEntries,
          netBalance: Math.max(0, netPayable - totalPaid),
        });
      } else {
        setLedgerTarget(ledger);
      }
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    } finally {
      setIsLedgerLoading(false);
    }
  };

  const columns: Column<StudentFeeAllocation>[] = [
    {
      header: 'Allocation Code',
      accessorKey: 'allocationCode',
      cell: (row) => (
        <span className="font-mono font-bold text-brandBlue">
          {row.allocationCode || row.allocationNumber}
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
      header: 'Fee Structure',
      cell: (row) => (
        <div>
          <span className="font-medium text-surface-800">{row.feeStructure?.name || '—'}</span>
          {row.planType && (
            <span className="block text-[10px] text-surface-500 uppercase tracking-wider">Plan: {row.planType}</span>
          )}
        </div>
      ),
    },
    {
      header: 'Gross Total',
      cell: (row: any) => {
        const instSum = Array.isArray(row.installments) ? row.installments.reduce((s: number, i: any) => s + Number(i.amount || 0), 0) : 0;
        const gross = Number(row.totalGrossAmount || row.totalAmount || row.feeStructure?.totalAmount || row.amount || instSum || 0);
        return <span className="font-mono text-xs">{formatCurrency(gross)}</span>;
      },
    },
    {
      header: 'Waiver / Scholarship',
      cell: (row) => (
        <span className="font-mono text-xs text-amber-700">
          {formatCurrency((row.scholarshipAmount || 0) + (row.waiverAmount || 0))}
        </span>
      ),
    },
    {
      header: 'Net Payable',
      cell: (row: any) => {
        const instSum = Array.isArray(row.installments) ? row.installments.reduce((s: number, i: any) => s + Number(i.amount || 0), 0) : 0;
        const gross = Number(row.totalGrossAmount || row.totalAmount || row.feeStructure?.totalAmount || row.amount || instSum || 0);
        const waiver = Number(row.scholarshipAmount || 0) + Number(row.waiverAmount || 0);
        const net = Number(row.netPayableAmount || Math.max(0, gross - waiver));
        return <span className="font-mono font-bold text-xs">{formatCurrency(net)}</span>;
      },
    },
    {
      header: 'Paid Amount',
      cell: (row) => (
        <span className="font-mono font-bold text-xs text-emerald-700">{formatCurrency(row.paidAmount)}</span>
      ),
    },
    {
      header: 'Balance Due',
      cell: (row: any) => {
        const instSum = Array.isArray(row.installments) ? row.installments.reduce((s: number, i: any) => s + Number(i.amount || 0), 0) : 0;
        const gross = Number(row.totalGrossAmount || row.totalAmount || row.feeStructure?.totalAmount || row.amount || instSum || 0);
        const waiver = Number(row.scholarshipAmount || 0) + Number(row.waiverAmount || 0);
        const net = Number(row.netPayableAmount || Math.max(0, gross - waiver));
        const bal = row.balanceAmount > 0 ? Number(row.balanceAmount) : Math.max(0, net - Number(row.paidAmount || 0));
        return <span className="font-mono font-bold text-xs text-rose-600">{formatCurrency(bal)}</span>;
      },
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          {row.installments && row.installments.length > 0 && (
            <button
              onClick={() => setInstallmentsTarget(row)}
              className="px-2 py-1 text-[11px] font-semibold text-surface-700 bg-surface-100 hover:bg-surface-200 rounded border border-surface-200"
              title="View Installment Schedule"
            >
              Schedule
            </button>
          )}
          <button
            onClick={() => setWaiverTarget(row)}
            className="px-2 py-1 text-[11px] font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded border border-amber-200"
            title="Apply Fee Concession"
          >
            Waiver
          </button>
          <button
            onClick={() => handleOpenLedger(row.studentId)}
            className="px-2 py-1 text-[11px] font-semibold text-brandBlue bg-blue-50 hover:bg-blue-100 rounded border border-blue-200"
          >
            Ledger
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Student Fee Allocations</h1>
          <p className="text-xs text-surface-500 mt-0.5">
            Assign package fees, apply institutional concessions, track balance dues and view student ledgers
          </p>
        </div>

        <button
          onClick={() => setIsAllocateOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Allocate Fee Package</span>
        </button>
      </div>

      <div className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-surface-200 w-fit">
        <span className="text-xs font-semibold text-surface-600">Account Status:</span>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1 text-xs bg-surface-50 border border-surface-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brandBlue"
        >
          <option value="ALL">All Accounts</option>
          <option value="PAID">Paid</option>
          <option value="PARTIAL">Partially Paid</option>
          <option value="UNPAID">Unpaid</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={allocations.filter((a: any) => statusFilter === 'ALL' || (a.status || '').toUpperCase() === statusFilter)}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchAllocations(p)}
      />

      {/* Allocate Modal */}
      <Modal isOpen={isAllocateOpen} onClose={() => setIsAllocateOpen(false)} title="Allocate Fee Structure to Student">
        <form onSubmit={handleAllocSubmit(onAllocateSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Select Enrolled Student *</label>
            <select
              {...regAlloc('studentId', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              {(Array.isArray(students) ? students : []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} ({s.studentCode})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Select Fee Structure Template *</label>
            <select
              {...regAlloc('feeStructureId', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              {(Array.isArray(structures) ? structures : []).map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} — {formatCurrency(st.totalAmount)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Operating Branch *</label>
              <select
                {...regAlloc('branchId')}
                defaultValue={currentBranchId || (branches[0]?.id ?? '')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                {(Array.isArray(branches) ? branches : []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Payment Plan *</label>
              <select
                {...regAlloc('planType', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="single">Single (Lump Sum)</option>
                <option value="semester">Semester-wise</option>
                <option value="quarterly">Quarterly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Predefined Scholarship (Optional)</label>
            <select
              {...regAlloc('scholarshipId')}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="">No Predefined Scholarship</option>
              {(Array.isArray(scholarships) ? scholarships : []).map((sch) => (
                <option key={sch.id} value={sch.id}>
                  {sch.name} ({String(sch.type).toUpperCase() === 'PERCENTAGE' ? `${sch.value}%` : formatCurrency(sch.value)})
                </option>
              ))}
            </select>
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAllocateOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg"
            >
              Confirm Allocation
            </button>
          </div>
        </form>
      </Modal>

      {/* Waiver Modal */}
      <Modal isOpen={Boolean(waiverTarget)} onClose={() => setWaiverTarget(null)} title="Apply Fee Waiver / Concession">
        <form onSubmit={handleWaiverSubmit(onWaiverSubmit)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Applying concession for allocation{' '}
            <strong className="font-mono text-brandBlue">
              {waiverTarget?.allocationCode || waiverTarget?.allocationNumber}
            </strong>
          </p>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Waiver Amount (₹) *</label>
            <input
              type="number"
              {...regWaiver('amount', { required: true })}
              placeholder="e.g. 10000"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Waiver Justification / Reason *</label>
            <textarea
              {...regWaiver('reason', { required: true })}
              rows={3}
              placeholder="e.g. Merit-based scholarship or sibling discount approved by Director"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setWaiverTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg"
            >
              Apply Waiver
            </button>
          </div>
        </form>
      </Modal>

      {/* Installment Schedule Modal */}
      <Modal
        isOpen={Boolean(installmentsTarget)}
        onClose={() => setInstallmentsTarget(null)}
        title="Fee Installment Schedule"
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs">
          <p className="text-surface-600">
            Schedule for allocation <strong className="font-mono text-brandBlue">{installmentsTarget?.allocationCode || installmentsTarget?.allocationNumber}</strong> ({installmentsTarget?.student?.firstName} {installmentsTarget?.student?.lastName})
          </p>

          <div className="border border-surface-200 rounded-xl overflow-hidden divide-y divide-surface-100">
            <div className="bg-surface-50 px-3 py-2 font-semibold text-surface-600 grid grid-cols-12 text-[11px] uppercase">
              <span className="col-span-2">Inst #</span>
              <span className="col-span-3">Due Date</span>
              <span className="col-span-3 text-right">Amount</span>
              <span className="col-span-2 text-right">Paid</span>
              <span className="col-span-2 text-center">Status</span>
            </div>
            {(installmentsTarget?.installments || []).map((inst, i) => {
              const isOverdue = inst.dueDate && new Date(inst.dueDate) < new Date() && inst.status !== 'PAID';
              return (
                <div key={inst.id || i} className={`px-3 py-2 grid grid-cols-12 items-center text-xs ${isOverdue ? 'bg-rose-50/50' : ''}`}>
                  <span className="col-span-2 font-mono font-bold text-surface-700">#{inst.installmentNumber || i + 1}</span>
                  <span className={`col-span-3 ${isOverdue ? 'text-rose-600 font-semibold' : 'text-surface-600'}`}>
                    {formatDate(inst.dueDate)} {isOverdue && '(Overdue)'}
                  </span>
                  <span className="col-span-3 text-right font-mono font-bold text-surface-900">{formatCurrency(inst.amount)}</span>
                  <span className="col-span-2 text-right font-mono text-emerald-700">{formatCurrency(inst.paidAmount)}</span>
                  <span className="col-span-2 text-center">
                    <StatusBadge status={isOverdue ? 'OVERDUE' : inst.status} />
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end pt-2">
            <a
              href="/fees/payments"
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors"
            >
              Collect Installment in POS
            </a>
          </div>
        </div>
      </Modal>

      {/* Student Ledger Modal */}
      <Modal isOpen={Boolean(ledgerTarget)} onClose={() => setLedgerTarget(null)} title="Student Financial Ledger" maxWidth="2xl">
        <div className="space-y-4">
          <div className="p-4 bg-surface-50 rounded-xl flex items-center justify-between text-xs">
            <div>
              <span className="text-surface-500">Student Account</span>
              <p className="font-bold text-surface-900 text-sm">
                {ledgerTarget?.student?.firstName} {ledgerTarget?.student?.lastName}
              </p>
            </div>
            <div className="text-right">
              <span className="text-surface-500">Net Outstanding Due</span>
              <p className="font-mono font-black text-rose-600 text-base">
                {formatCurrency(ledgerTarget?.summary?.balanceDue ?? ledgerTarget?.balanceAmount ?? 0)}
              </p>
            </div>
          </div>

          <div className="text-xs">
            <h4 className="font-bold text-surface-800 mb-2">Ledger Entries</h4>
            <div className="border border-surface-200 rounded-xl overflow-hidden divide-y divide-surface-100">
              <div className="bg-surface-50 px-3 py-2 font-semibold text-surface-600 grid grid-cols-12 text-[11px] uppercase">
                <span className="col-span-3">Date</span>
                <span className="col-span-5">Description</span>
                <span className="col-span-2 text-right">Debit</span>
                <span className="col-span-2 text-right">Credit</span>
              </div>
              {(ledgerTarget?.entries || ledgerTarget?.transactions || []).length === 0 ? (
                <div className="p-4 text-center text-surface-400">No ledger entries recorded.</div>
              ) : (
                (ledgerTarget?.entries || ledgerTarget?.transactions || []).map((entry: any, i: number) => (
                  <div key={i} className="px-3 py-2.5 grid grid-cols-12 items-center text-xs">
                    <span className="col-span-3 text-surface-500">{formatDate(entry.date || entry.createdAt)}</span>
                    <span className="col-span-5 font-medium text-surface-800 truncate">{entry.description || entry.type}</span>
                    <span className="col-span-2 text-right font-mono text-surface-700">
                      {entry.debit ? formatCurrency(entry.debit) : '—'}
                    </span>
                    <span className="col-span-2 text-right font-mono text-emerald-700 font-bold">
                      {entry.credit ? formatCurrency(entry.credit) : '—'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
