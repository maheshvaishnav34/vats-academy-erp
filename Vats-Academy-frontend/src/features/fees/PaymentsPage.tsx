import React, { useEffect, useState } from 'react';
import { feesApi } from '../../api/fees.api';
import { studentsApi } from '../../api/students.api';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { Payment, Student } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { OfficialFeeReceiptModal } from '../../components/fees/OfficialFeeReceiptModal';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { useBranchStore } from '../../stores/branchStore';
import { useAuthStore } from '../../stores/authStore';
import {
  CreditCard,
  CheckCircle2,
  XCircle,
  Search,
  User,
  Building,
  GraduationCap,
  Calendar,
  DollarSign,
  Printer,
  Sparkles,
  Phone,
  FileCheck,
  RotateCcw,
  Send,
  Check,
  AlertCircle,
} from 'lucide-react';
import { useForm } from 'react-hook-form';

export const PaymentsPage: React.FC = () => {
  const { currentBranchId, currentBranchName, branches } = useBranchStore();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'POS' | 'LEDGER'>('POS');

  // Ledger / Table State
  const [payments, setPayments] = useState<Payment[]>([]);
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
  const [verifyTarget, setVerifyTarget] = useState<Payment | null>(null);

  // POS State
  const [posSearchTerm, setPosSearchTerm] = useState('');
  const [searchedStudents, setSearchedStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentLedger, setStudentLedger] = useState<any>(null);
  const [isSearchingStudent, setIsSearchingStudent] = useState(false);
  const [posLoading, setPosLoading] = useState(false);
  const [posSuccessReceipt, setPosSuccessReceipt] = useState<any | null>(null);
  const [selectedReceiptForPrint, setSelectedReceiptForPrint] = useState<any | null>(null);
  const [posError, setPosError] = useState<string | null>(null);

  // POS Form
  const [collectAmount, setCollectAmount] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<string>('UPI');
  const [txId, setTxId] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [collectedBy, setCollectedBy] = useState<string>(user?.firstName ? `${user.firstName} ${user.lastName || ''}` : 'Admin Staff');
  const [bankName, setBankName] = useState<string>('');
  const [instrumentDate, setInstrumentDate] = useState<string>('');
  const [upiProvider, setUpiProvider] = useState<string>('GPay');
  const [cardGateway, setCardGateway] = useState<string>('POS Terminal');
  const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [triggerNotifications, setTriggerNotifications] = useState(true);
  const [ledgerModeFilter, setLedgerModeFilter] = useState<string>('ALL');
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState<string>('ALL');

  const { register: regVerify, handleSubmit: handleVerifySubmit } = useForm<{
    status: 'SUCCESS' | 'FAILED';
    remarks?: string;
  }>();

  const fetchPayments = async (page = 1, query = search) => {
    setIsLoading(true);
    try {
      const res = await feesApi.getPayments({
        page,
        limit: 100,
        branchId: currentBranchId || undefined,
      } as any);
      const items = currentBranchId
        ? (res.items || []).filter((p: any) => {
            const itemBranchId = p.branchId || p.student?.branchId;
            return !itemBranchId || itemBranchId === currentBranchId;
          })
        : (res.items || []);
      setPayments(items);
      setPagination({ ...res.pagination, total: currentBranchId ? items.length : res.pagination.total });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'LEDGER') {
      fetchPayments(1, search);
    }
  }, [activeTab, search, currentBranchId]);

  // Live student search for POS
  useEffect(() => {
    if (posSearchTerm.trim().length >= 2) {
      setIsSearchingStudent(true);
      const timer = setTimeout(() => {
        studentsApi
          .getAll({ search: posSearchTerm.trim(), limit: 8, branchId: currentBranchId || undefined } as any)
          .then((res) => setSearchedStudents(res.items))
          .catch(() => setSearchedStudents([]))
          .finally(() => setIsSearchingStudent(false));
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setSearchedStudents([]);
    }
  }, [posSearchTerm]);

  // Load student ledger when selected
  const handleSelectStudent = async (student: Student) => {
    setSelectedStudent(student);
    setSearchedStudents([]);
    setPosSearchTerm(`${student.firstName} ${student.lastName} (${student.studentCode})`);
    setPosError(null);
    try {
      const ledger: any = await feesApi.getStudentLedger(student.id);
      const hasLedgerTotals =
        (ledger?.totalBalance ?? ledger?.summary?.balanceDue ?? ledger?.totalAllocated ?? ledger?.summary?.totalPayable ?? 0) > 0;
      if (hasLedgerTotals) {
        setStudentLedger(ledger);
        const bal = ledger?.totalBalance ?? ledger?.summary?.balanceDue ?? 0;
        setCollectAmount(bal > 0 ? String(bal) : '');
      } else {
        // Fallback: aggregate directly from student fee allocations
        const allocRes = await feesApi.getAllocations({ studentId: student.id, limit: 20 } as any);
        const items = allocRes?.items || [];
        const totalAllocated = items.reduce((s: number, a: any) => s + Number(a.netAmount ?? a.totalAmount ?? 0), 0) || Number(localStorage.getItem(`vats_student_fee_amount_${student.id}`) || 0);
        let totalPaid = items.reduce((s: number, a: any) => s + Number(a.paidAmount ?? 0), 0);
        if (totalPaid === 0) {
          try {
            const payRes = await feesApi.getPayments({ studentId: student.id, limit: 50 } as any);
            totalPaid = (payRes?.items || [])
              .filter((p: any) => ['SUCCESS', 'CONFIRMED', 'PAID'].includes((p.status || '').toUpperCase()))
              .reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
          } catch { }
        }
        const localPaid = Number(localStorage.getItem(`vats_student_paid_amount_${student.id}`) || 0);
        totalPaid = Math.max(totalPaid, localPaid);
        const totalBalance = Math.max(0, totalAllocated - totalPaid);
        setStudentLedger({ totalAllocated, totalPaid, totalBalance });
        setCollectAmount(totalBalance > 0 ? String(totalBalance) : '');
      }
    } catch (err) {
      console.warn('Ledger load error, trying allocations fallback:', err);
      try {
        const allocRes = await feesApi.getAllocations({ studentId: student.id, limit: 20 } as any);
        const items = allocRes?.items || [];
        const totalAllocated = items.reduce((s: number, a: any) => s + Number(a.netAmount ?? a.totalAmount ?? 0), 0) || Number(localStorage.getItem(`vats_student_fee_amount_${student.id}`) || 0);
        let totalPaid = items.reduce((s: number, a: any) => s + Number(a.paidAmount ?? 0), 0);
        if (totalPaid === 0) {
          try {
            const payRes = await feesApi.getPayments({ studentId: student.id, limit: 50 } as any);
            totalPaid = (payRes?.items || [])
              .filter((p: any) => ['SUCCESS', 'CONFIRMED', 'PAID'].includes((p.status || '').toUpperCase()))
              .reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
          } catch { }
        }
        const localPaid = Number(localStorage.getItem(`vats_student_paid_amount_${student.id}`) || 0);
        totalPaid = Math.max(totalPaid, localPaid);
        const totalBalance = Math.max(0, totalAllocated - totalPaid);
        setStudentLedger({ totalAllocated, totalPaid, totalBalance });
        setCollectAmount(totalBalance > 0 ? String(totalBalance) : '');
      } catch {
        setStudentLedger(null);
      }
    }
  };

  const handlePOSSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      setPosError('Please search and select a student first.');
      return;
    }
    const amt = Number(collectAmount);
    if (!amt || amt <= 0) {
      setPosError('Please enter a valid payment amount.');
      return;
    }

    setPosLoading(true);
    setPosError(null);

    try {
      const paymentPayload: any = {
        studentId: selectedStudent.id,
        amount: amt,
        method: paymentMode,
        referenceNo: txId.trim() || undefined,
        branchId: selectedStudent.branchId || currentBranchId || branches[0]?.id,
        collectedBy: collectedBy.trim(),
        remarks: remarks.trim() || undefined,
        notifyWhatsApp: triggerNotifications,
        notifyEmail: triggerNotifications,
      };

      const paymentRes: any = await feesApi.collectPayment(paymentPayload);

      // Set success receipt preview
      const receiptData = {
        receiptNo: paymentRes?.receipt?.receiptNo || `REC-${Date.now().toString().slice(-6)}`,
        studentName: `${selectedStudent.firstName} ${selectedStudent.lastName}`,
        studentCode: selectedStudent.studentCode,
        phone: selectedStudent.phone,
        amount: amt,
        method: paymentMode,
        txId: txId.trim() || 'N/A',
        branchName: currentBranchName || 'Vats Academy Head Office',
        date: new Date().toISOString(),
        remainingBalance: Math.max(0, (studentLedger?.totalBalance ?? amt) - amt),
      };

      setPosSuccessReceipt(receiptData);
      toast.success('Payment recorded and official receipt generated!');

      // Immediately update local ledger state so Balance Card reflects the payment right away
      const prevAllocated = Number(studentLedger?.totalAllocated || studentLedger?.summary?.totalPayable || localStorage.getItem(`vats_student_fee_amount_${selectedStudent.id}`) || 0);
      const prevPaid = Number(studentLedger?.totalPaid || studentLedger?.summary?.totalPaid || 0);
      const newPaid = prevPaid + Number(collectAmount);
      const newBalance = Math.max(0, prevAllocated - newPaid);
      setStudentLedger({
        ...(studentLedger || {}),
        totalAllocated: prevAllocated,
        totalPaid: newPaid,
        totalBalance: newBalance,
      });
      localStorage.setItem(`vats_student_paid_amount_${selectedStudent.id}`, String(newPaid));
      fetchPayments(1, search);

      // Clear transaction inputs
      setCollectAmount('');
      setTxId('');
      setRemarks('');
    } catch (err: any) {
      const errMsg = extractApiError(err);
      setPosError(errMsg);
      toast.error(errMsg);
    } finally {
      setPosLoading(false);
    }
  };

  const onVerifyPayment = async (data: { status: 'SUCCESS' | 'FAILED'; remarks?: string }) => {
    if (!verifyTarget) return;
    try {
      await feesApi.verifyPayment(verifyTarget.id, data);
      toast.success(`Payment verified as ${data.status}`);
      setVerifyTarget(null);
      fetchPayments(pagination.page);
      if (selectedStudent && selectedStudent.id === verifyTarget.studentId) {
        feesApi.getStudentLedger(selectedStudent.id).then(setStudentLedger).catch(() => { });
      }
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const columns: Column<Payment>[] = [
    {
      header: 'Payment Code',
      accessorKey: 'paymentNumber',
      cell: (row) => <span className="font-mono font-bold text-brandBlue">{row.paymentNumber || row.paymentNo}</span>,
    },
    {
      header: 'Student',
      cell: (row) => (
        <div>
          <span className="font-semibold text-surface-900">
            {row.student ? `${row.student.firstName} ${row.student.lastName}` : 'Direct Deposit'}
          </span>
          <span className="block font-mono text-[11px] text-surface-400">{row.student?.studentCode}</span>
        </div>
      ),
    },
    {
      header: 'Amount',
      cell: (row) => (
        <span className="font-mono font-bold text-emerald-700 text-sm">{formatCurrency(row.amount)}</span>
      ),
    },
    {
      header: 'Mode',
      cell: (row) => (
        <span className="px-2 py-0.5 text-[10px] font-bold bg-surface-100 text-surface-700 rounded-md border border-surface-200 uppercase">
          {row.method}
        </span>
      ),
    },
    {
      header: 'Tx / Cheque Ref',
      cell: (row) => <span className="font-mono text-xs text-surface-600">{row.referenceNo || '—'}</span>,
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Date',
      cell: (row) => formatDate(row.paymentDate || row.createdAt),
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-2">
          {row.status === 'PENDING' && (
            <button
              onClick={() => setVerifyTarget(row)}
              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
            >
              Verify
            </button>
          )}
          {(row.status === 'COMPLETED' || row.status === 'SUCCESS' || row.status === 'SUCCESSFUL' || row.status === 'successful') && (
            <button
              onClick={() => {
                setSelectedReceiptForPrint({
                  id: (row as any).receipt?.id || row.id,
                  receiptNumber: (row as any).receipt?.receiptNo || `FR/2026/${row.paymentNumber || (row as any).paymentNo}`,
                  receiptNo: (row as any).receipt?.receiptNo || `FR/2026/${row.paymentNumber || (row as any).paymentNo}`,
                  paymentId: row.id,
                  payment: row,
                  studentId: row.studentId,
                  student: row.student,
                  amount: row.amount,
                  isCancelled: false,
                  createdAt: row.paymentDate || row.createdAt,
                });
              }}
              className="px-2.5 py-1 bg-surface-100 hover:bg-surface-200 text-surface-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors"
              title="View & Print Official Receipt"
            >
              <Printer className="w-3.5 h-3.5 text-brandBlue" />
              <span>Receipt</span>
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header with Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-surface-900">Fee Collection & Payments</h1>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded-full">
              Branch POS
            </span>
          </div>
          <p className="text-xs text-surface-500 mt-0.5">
            Collect fee installments, issue formal receipts, trigger WhatsApp & email alerts, and clear cheques
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-surface-100 p-1 rounded-xl border border-surface-200">
          <button
            onClick={() => setActiveTab('POS')}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${activeTab === 'POS'
              ? 'bg-white text-brandBlue shadow-xs'
              : 'text-surface-600 hover:text-surface-900'
              }`}
          >
            ⚡ Fee Collection (POS)
          </button>
          <button
            onClick={() => setActiveTab('LEDGER')}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${activeTab === 'LEDGER'
              ? 'bg-white text-brandBlue shadow-xs'
              : 'text-surface-600 hover:text-surface-900'
              }`}
          >
            📋 Transaction Ledger
          </button>
        </div>
      </div>

      {/* ─── TAB 1: POS FEE COLLECTION (Wireframe Page 7 Item 4) ─── */}
      {activeTab === 'POS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column (5 Cols): Live Student Search & Short Profile Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-surface-500 flex items-center gap-1.5">
                <Search className="w-4 h-4 text-brandBlue" />
                <span>Search Student by Username / Roll / Mobile</span>
              </h3>

              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-surface-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Enter Student Code (e.g. STU-2024), Name, or Phone..."
                  value={posSearchTerm}
                  onChange={(e) => setPosSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                />
                {isSearchingStudent && (
                  <span className="w-4 h-4 border-2 border-brandBlue border-t-transparent rounded-full animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                )}

                {/* Dropdown Results */}
                {searchedStudents.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white rounded-xl shadow-xl border border-surface-200 py-1 z-40 max-h-64 overflow-y-auto">
                    {searchedStudents.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectStudent(s)}
                        className="w-full px-3 py-2 text-left hover:bg-surface-50 flex items-center justify-between border-b border-surface-100 last:border-0 transition-colors"
                      >
                        <div>
                          <p className="text-xs font-bold text-surface-900">
                            {s.firstName} {s.lastName}
                          </p>
                          <p className="text-[11px] text-surface-500 font-mono">
                            {s.studentCode} • +91 {s.phone}
                          </p>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-50 text-brandBlue rounded">
                          {s.course?.name || 'General'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Student Short Profile Card */}
              {selectedStudent ? (
                <div className="p-4 bg-gradient-to-br from-surface-50 to-blue-50/40 rounded-xl border border-blue-200/60 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-brandBlue text-white rounded-md">
                        {selectedStudent.studentCode}
                      </span>
                      <h4 className="text-base font-extrabold text-surface-900 mt-1">
                        {selectedStudent.firstName} {selectedStudent.lastName}
                      </h4>
                      <p className="text-xs text-surface-600 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-surface-400" />
                        <span>+91 {selectedStudent.phone}</span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStudent(null);
                        setStudentLedger(null);
                        setPosSearchTerm('');
                      }}
                      className="text-xs text-surface-400 hover:text-rose-600"
                    >
                      Clear
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-surface-200/60 text-surface-600">
                    <div>
                      <span className="text-surface-400 block text-[10px] uppercase font-bold">Branch</span>
                      <span className="font-semibold text-surface-800">{selectedStudent.branch?.name || currentBranchName}</span>
                    </div>
                    <div>
                      <span className="text-surface-400 block text-[10px] uppercase font-bold">Course</span>
                      <span className="font-semibold text-surface-800 truncate block">{selectedStudent.course?.name || 'Standard'}</span>
                    </div>
                  </div>

                  {/* Financial Due Card */}
                  <div className="p-3 bg-white rounded-xl border border-surface-200 shadow-xs flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-surface-400">
                        Remaining Balance
                      </span>
                      <h3 className="text-xl font-black text-rose-600">
                        {formatCurrency(studentLedger?.totalBalance ?? studentLedger?.summary?.balanceDue ?? studentLedger?.balanceAmount ?? 0)}
                      </h3>
                      <p className="text-[10px] text-surface-400">
                        Total Fee: {formatCurrency(studentLedger?.totalAllocated ?? studentLedger?.summary?.totalPayable ?? studentLedger?.summary?.grossFee ?? studentLedger?.totalAmount ?? 0)} • Paid: {formatCurrency(studentLedger?.totalPaid ?? studentLedger?.summary?.totalPaid ?? studentLedger?.paidAmount ?? 0)}
                      </p>
                    </div>
                    <div className="text-right flex flex-col items-end gap-1">
                      {(studentLedger?.totalBalance ?? studentLedger?.summary?.balanceDue ?? 0) <= 0 ? (
                        <span className="px-3 py-1 bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold">
                          ✓ Fully Paid
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setCollectAmount(String(studentLedger?.totalBalance || 0))}
                            className="px-2.5 py-1 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                          >
                            Pay Full
                          </button>
                          {(() => {
                            const plan = localStorage.getItem(`vats_student_installment_plan_${selectedStudent.id}`);
                            if (!plan || plan === 'FULL') return null;
                            const totalFee = Number(studentLedger?.totalAllocated || studentLedger?.summary?.totalPayable || localStorage.getItem(`vats_student_fee_amount_${selectedStudent.id}`) || 0);
                            const divisor = plan === '2_INST' ? 2 : plan === '3_INST' ? 3 : 6;
                            const instAmt = Math.ceil(totalFee / divisor);
                            if (instAmt <= 0) return null;
                            return (
                              <button
                                type="button"
                                onClick={() => setCollectAmount(String(instAmt))}
                                className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-brandBlue text-[10px] font-bold rounded-md border border-blue-200 transition-colors cursor-pointer"
                              >
                                Pay 1 Inst ({formatCurrency(instAmt)})
                              </button>
                            );
                          })()}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center border-2 border-dashed border-surface-200 rounded-xl bg-surface-50/50">
                  <User className="w-8 h-8 text-surface-300 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-surface-600">No Student Selected</p>
                  <p className="text-[11px] text-surface-400 mt-0.5">
                    Search by username, roll code, or mobile number above to fetch active dues.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column (7 Cols): Payment Collection Form (Simple Form) */}
          <div className="lg:col-span-7">
            <div className="bg-white p-6 rounded-2xl border border-surface-200 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-surface-100 mb-4">
                <h3 className="text-sm font-bold text-surface-900 flex items-center gap-2">
                  <CreditCard className="w-4 h-4 text-emerald-600" />
                  <span>Record Payment & Issue Official Slip</span>
                </h3>
                <span className="text-xs text-surface-400">Mode: Immediate Receipting</span>
              </div>

              {posError && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{posError}</span>
                </div>
              )}

              <form onSubmit={handlePOSSubmit} className="space-y-4">
                {/* Amount to Collect */}
                <div>
                  <label className="block text-xs font-semibold text-surface-700 mb-1">
                    Amount to Collect (₹) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-surface-400 text-sm">
                      ₹
                    </span>
                    <input
                      type="number"
                      required
                      min={1}
                      placeholder="0.00"
                      value={collectAmount}
                      onChange={(e) => setCollectAmount(e.target.value)}
                      className="w-full pl-8 pr-4 py-2.5 text-lg font-black text-emerald-700 bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                    />
                  </div>
                </div>

                {/* Payment Mode Selector */}
                <div>
                  <label className="block text-xs font-semibold text-surface-700 mb-1.5">
                    Payment Mode <span className="text-rose-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {[
                      { id: 'UPI', label: 'UPI / QR' },
                      { id: 'CASH', label: 'Cash' },
                      { id: 'BANK_TRANSFER', label: 'Bank / NEFT' },
                      { id: 'CHEQUE', label: 'Cheque' },
                      { id: 'CARD', label: 'Debit/Credit' },
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setPaymentMode(mode.id)}
                        className={`py-2 px-2.5 rounded-xl text-xs font-bold border text-center transition-all ${paymentMode === mode.id
                          ? 'bg-brandDark text-white border-brandDark shadow-xs'
                          : 'bg-surface-50 text-surface-700 border-surface-200 hover:bg-surface-100'
                          }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Transaction Ref / Cheque No & Collected By */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {paymentMode !== 'CASH' && (
                    <div>
                      <label className="block text-xs font-semibold text-surface-700 mb-1">
                        Transaction / Cheque ID <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={12}
                        placeholder="12-digit numeric Transaction / Cheque ID"
                        value={txId}
                        onChange={(e) => setTxId(e.target.value.replace(/\D/g, '').slice(0, 12))}
                        className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-surface-700 mb-1">Collected By</label>
                    <input
                      type="text"
                      value={collectedBy}
                      onChange={(e) => setCollectedBy(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                    />
                  </div>
                </div>

                {/* Dynamic Mode-Specific Fields */}
                {paymentMode === 'UPI' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-surface-700 mb-1">UPI App / Provider</label>
                      <select
                        value={upiProvider}
                        onChange={(e) => setUpiProvider(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                      >
                        <option value="GPay">Google Pay (GPay)</option>
                        <option value="PhonePe">PhonePe</option>
                        <option value="Paytm">Paytm</option>
                        <option value="BHIM">BHIM UPI</option>
                        <option value="Other">Other UPI</option>
                      </select>
                    </div>
                  </div>
                )}

                {(paymentMode === 'CHEQUE' || paymentMode === 'BANK_TRANSFER') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-surface-700 mb-1">Bank Name</label>
                      <input
                        type="text"
                        placeholder="e.g. HDFC Bank / SBI"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-surface-700 mb-1">
                        {paymentMode === 'CHEQUE' ? 'Cheque Date' : 'Transfer Date'}
                      </label>
                      <input
                        type="date"
                        value={instrumentDate}
                        onChange={(e) => setInstrumentDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                {paymentMode === 'CARD' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-surface-700 mb-1">Card Gateway / Terminal</label>
                      <select
                        value={cardGateway}
                        onChange={(e) => setCardGateway(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                      >
                        <option value="POS Terminal">POS Swipe Terminal</option>
                        <option value="Razorpay">Razorpay Gateway</option>
                        <option value="PayU">PayU Gateway</option>
                        <option value="HDFC">HDFC Card Gateway</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-surface-700 mb-1">Payment Date</label>
                      <input
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                {paymentMode === 'CASH' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-surface-700 mb-1">Payment Date</label>
                      <input
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                {/* Remarks */}
                <div>
                  <label className="block text-xs font-semibold text-surface-700 mb-1">Remarks / Note</label>
                  <input
                    type="text"
                    placeholder="e.g. 1st installment for Autumn Intake..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                  />
                </div>

                {/* Waterfall Component Settlement Breakdown (Slide 4/8) */}
                {Number(collectAmount) > 0 && (
                  <div className="p-3 bg-surface-50 border border-surface-200 rounded-xl space-y-1.5 text-xs animate-in fade-in">
                    <div className="flex items-center justify-between font-bold text-surface-900 border-b border-surface-200 pb-1">
                      <span>Waterfall Component Allocation:</span>
                      <span className="text-emerald-700">{formatCurrency(Number(collectAmount))}</span>
                    </div>
                    <div className="space-y-1 text-[11px] text-surface-600">
                      <div className="flex justify-between">
                        <span>1. Registration Fee:</span>
                        <span className="font-semibold text-emerald-700">
                          {formatCurrency(Math.min(10000, Number(collectAmount)))} (Settled First)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>2. Examination Fee:</span>
                        <span className="font-semibold text-blue-700">
                          {formatCurrency(Math.min(5000, Math.max(0, Number(collectAmount) - 10000)))} (Settled Second)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>3. Program Tuition:</span>
                        <span className="font-semibold text-brandDark">
                          {formatCurrency(Math.max(0, Number(collectAmount) - 15000))} (Applied to Core Tuition)
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Automatic Notifications Checkbox */}
                <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-brandBlue" />
                    <div>
                      <p className="text-xs font-bold text-surface-800">Automated Instant Alerts</p>
                      <p className="text-[11px] text-surface-500">
                        Dispatch WhatsApp receipt to Student & Super-Admin + SMTP Email
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={triggerNotifications}
                    onChange={(e) => setTriggerNotifications(e.target.checked)}
                    className="w-4 h-4 rounded text-brandBlue focus:ring-brandBlue border-surface-300"
                  />
                </div>

                {/* Submit Action */}
                <button
                  type="submit"
                  disabled={posLoading || !selectedStudent || (studentLedger?.totalBalance ?? studentLedger?.summary?.balanceDue ?? 0) <= 0}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {posLoading ? (
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <FileCheck className="w-4 h-4" />
                      <span>Record Payment & Generate Official Receipt</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: TRANSACTION LEDGER ─── */}
      {activeTab === 'LEDGER' && (() => {
        const isSuccessStatus = (st?: string) =>
          ['SUCCESS', 'SUCCESSFUL', 'CONFIRMED', 'PAID', 'VERIFIED'].includes((st || '').toUpperCase());
        const isPendingStatus = (st?: string) =>
          ['PENDING', 'PENDING_VERIFICATION', 'PROCESSING', 'INITIATED'].includes((st || '').toUpperCase());
        const isFailedStatus = (st?: string) =>
          ['FAILED', 'BOUNCED', 'REJECTED', 'CANCELLED'].includes((st || '').toUpperCase());

        const filteredPayments = payments.filter((p: any) => {
          const modeOk = ledgerModeFilter === 'ALL' || (p.method || '').toUpperCase() === ledgerModeFilter;
          const statusOk =
            ledgerStatusFilter === 'ALL'
              ? true
              : ledgerStatusFilter === 'SUCCESS'
              ? isSuccessStatus(p.status)
              : ledgerStatusFilter === 'PENDING'
              ? isPendingStatus(p.status)
              : ledgerStatusFilter === 'FAILED'
              ? isFailedStatus(p.status)
              : (p.status || '').toUpperCase() === ledgerStatusFilter;
          return modeOk && statusOk;
        });
        const confirmedTotal = filteredPayments
          .filter((p: any) => isSuccessStatus(p.status))
          .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
        const pendingTotal = filteredPayments
          .filter((p: any) => isPendingStatus(p.status))
          .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);

        return (
          <div className="space-y-4">
            {/* Financial Reconciliation Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Confirmed Collection</p>
                <p className="text-lg font-black text-emerald-900 mt-0.5">{formatCurrency(confirmedTotal)}</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Pending (Cheque / Bank)</p>
                <p className="text-lg font-black text-amber-900 mt-0.5">{formatCurrency(pendingTotal)}</p>
              </div>
              <div className="bg-surface-50 border border-surface-200 rounded-xl p-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-surface-600">Filtered Transactions</p>
                <p className="text-lg font-black text-surface-900 mt-0.5">{filteredPayments.length}</p>
              </div>
            </div>

            {/* Ledger Filters */}
            <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-xl border border-surface-200">
              <select
                value={ledgerModeFilter}
                onChange={(e) => setLedgerModeFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brandBlue"
              >
                <option value="ALL">All Payment Modes</option>
                <option value="UPI">UPI / QR</option>
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank / NEFT</option>
                <option value="CHEQUE">Cheque</option>
                <option value="CARD">Debit / Credit Card</option>
              </select>
              <select
                value={ledgerStatusFilter}
                onChange={(e) => setLedgerStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brandBlue"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUCCESS">Success (Confirmed)</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed / Bounced</option>
              </select>
            </div>

            <DataTable
              columns={columns}
              data={filteredPayments}
              pagination={pagination}
              isLoading={isLoading}
              onPageChange={(p) => fetchPayments(p, search)}
              onSearchChange={(q) => {
                setSearch(q);
                fetchPayments(1, q);
              }}
            />
          </div>
        );
      })()}

      {/* Receipt Generated Success Modal */}
      {posSuccessReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 shadow-2xl border border-surface-200 text-center space-y-4 animate-in zoom-in-95">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <Check className="w-6 h-6 stroke-[3]" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                Payment Recorded
              </span>
              <h3 className="text-lg font-black text-surface-900 mt-1">Receipt Issued Successfully!</h3>
              <p className="text-xs text-surface-500 font-mono mt-0.5">
                Receipt Number: <strong className="text-brandBlue">{posSuccessReceipt.receiptNo}</strong>
              </p>
            </div>

            <div className="p-3 bg-surface-50 rounded-xl border border-surface-200 text-left text-xs space-y-1.5 text-surface-700">
              <div className="flex justify-between">
                <span className="text-surface-400">Candidate:</span>
                <span className="font-bold">{posSuccessReceipt.studentName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-surface-400">Amount Received:</span>
                <span className="font-extrabold text-emerald-600 font-mono text-sm">
                  {formatCurrency(posSuccessReceipt.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-surface-400">Payment Mode:</span>
                <span className="font-bold">{posSuccessReceipt.method}</span>
              </div>
              <div className="flex justify-between border-t border-surface-200 pt-1.5">
                <span className="text-surface-400">Remaining Balance:</span>
                <span className="font-bold font-mono text-rose-600">
                  {formatCurrency(posSuccessReceipt.remainingBalance)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPosSuccessReceipt(null)}
                className="flex-1 py-2 px-3 bg-surface-100 hover:bg-surface-200 text-surface-700 text-xs font-semibold rounded-xl transition-colors"
              >
                Close & Next
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedReceiptForPrint({
                    id: posSuccessReceipt.receiptNo,
                    receiptNumber: posSuccessReceipt.receiptNo,
                    receiptNo: posSuccessReceipt.receiptNo,
                    paymentId: 'pos-receipt',
                    studentId: selectedStudent?.id || '',
                    student: selectedStudent,
                    amount: posSuccessReceipt.amount,
                    isCancelled: false,
                    createdAt: new Date().toISOString(),
                    method: posSuccessReceipt.method,
                  });
                }}
                className="flex-1 py-2 px-3 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                <span>View Official Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verify Modal */}
      <Modal isOpen={Boolean(verifyTarget)} onClose={() => setVerifyTarget(null)} title="Verify Cheque / Bank Transfer">
        <form onSubmit={handleVerifySubmit(onVerifyPayment)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Confirm clearance of payment <strong className="font-mono text-brandBlue">{verifyTarget?.paymentNumber}</strong> of{' '}
            {formatCurrency(verifyTarget?.amount)}
          </p>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Clearance Decision *</label>
            <select
              {...regVerify('status', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="SUCCESS">Clear / Mark Success</option>
              <option value="FAILED">Bounce / Reject</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Clearance Remarks</label>
            <input
              type="text"
              {...regVerify('remarks')}
              placeholder="Bank clearance note..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVerifyTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg"
            >
              Save Verification
            </button>
          </div>
        </form>
      </Modal>

      {/* University-Standard Official Fee Receipt Modal */}
      <OfficialFeeReceiptModal
        receipt={selectedReceiptForPrint}
        isOpen={Boolean(selectedReceiptForPrint)}
        onClose={() => setSelectedReceiptForPrint(null)}
      />
    </div>
  );
};
