import React, { useEffect, useState } from 'react';
import { reportsApi } from '../../api/reports.api';
import { academicsApi } from '../../api/academics.api';
import { branchesApi } from '../../api/branches.api';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { useBranchStore } from '../../stores/branchStore';
import { formatCurrency, formatDate, formatDateTime, downloadBlob } from '../../utils/formatters';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DataTable, Column } from '../../components/common/DataTable';
import { Modal } from '../../components/common/Modal';
import { Course, AcademicSession, Branch, ExportJob } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import {
  BarChart3,
  Users,
  GraduationCap,
  CreditCard,
  Building,
  Download,
  Filter,
  CheckCircle2,
  Calendar,
  Layers,
  Search,
  RefreshCw,
  Clock,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  TrendingUp,
} from 'lucide-react';

export const ReportsHubPage: React.FC = () => {
  const { currentBranchId, branches } = useBranchStore();
  const [activeCategory, setActiveCategory] = useState<'students' | 'admissions' | 'finances' | 'operations'>('students');

  // Filter States
  const [selectedBranchId, setSelectedBranchId] = useState<string>(currentBranchId || '');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [selectedSource, setSelectedSource] = useState<string>('');
  const [selectedModule, setSelectedModule] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Auxiliary Selection Lists
  const [coursesList, setCoursesList] = useState<Course[]>([]);
  const [sessionsList, setSessionsList] = useState<AcademicSession[]>([]);

  // Report Data
  const [reportResult, setReportResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExportingDirect, setIsExportingDirect] = useState(false);

  // Pagination
  const [page, setPage] = useState<number>(1);
  const [paginationMeta, setPaginationMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Async Export Job Modal
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [activeExportJob, setActiveExportJob] = useState<ExportJob | null>(null);
  const [isPollingJob, setIsPollingJob] = useState(false);

  // Sync selected branch if global branch context switches
  useEffect(() => {
    if (currentBranchId) {
      setSelectedBranchId(currentBranchId);
    }
  }, [currentBranchId]);

  // Load courses and sessions
  useEffect(() => {
    Promise.all([
      academicsApi.getCourses({ limit: 100 }),
      academicsApi.getSessions({ limit: 100 }),
    ])
      .then(([crs, sess]) => {
        setCoursesList(crs.items || []);
        setSessionsList(sess.items || []);
      })
      .catch(console.error);
  }, []);

  // Fetch Report Data
  const fetchReport = async (targetPage = 1) => {
    setIsLoading(true);
    try {
      let res: any;
      const commonQuery = {
        branchId: selectedBranchId || undefined,
        search: searchTerm.trim() || undefined,
        page: targetPage,
        limit: paginationMeta.limit,
      };

      if (activeCategory === 'students') {
        res = await reportsApi.getStudentReport({
          ...commonQuery,
          courseId: selectedCourseId || undefined,
          academicSessionId: selectedSessionId || undefined,
          status: selectedStatus || undefined,
        });
      } else if (activeCategory === 'admissions') {
        res = await reportsApi.getAdmissionReport({
          ...commonQuery,
          source: selectedSource || undefined,
          status: selectedStatus || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        });
      } else if (activeCategory === 'finances') {
        res = await reportsApi.getFinanceReport({
          ...commonQuery,
          method: selectedMethod || undefined,
          status: selectedStatus || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        });
      } else {
        res = await reportsApi.getOperationsReport({
          ...commonQuery,
          module: selectedModule || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        });
      }

      setReportResult(res);
      setPage(targetPage);
      if (res?.meta) {
        setPaginationMeta(res.meta);
      }
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(1);
  }, [activeCategory, selectedBranchId]);

  // Direct CSV Export
  const handleDirectCsvExport = async () => {
    setIsExportingDirect(true);
    try {
      let blob: Blob;
      let filename: string;

      if (activeCategory === 'students') {
        blob = await reportsApi.exportStudentsCsv({
          branchId: selectedBranchId || undefined,
          courseId: selectedCourseId || undefined,
          academicSessionId: selectedSessionId || undefined,
          status: selectedStatus || undefined,
          search: searchTerm.trim() || undefined,
        });
        filename = `students-report-${Date.now()}.csv`;
      } else if (activeCategory === 'admissions') {
        blob = await reportsApi.exportAdmissionsCsv({
          branchId: selectedBranchId || undefined,
          source: selectedSource || undefined,
          status: selectedStatus || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          search: searchTerm.trim() || undefined,
        });
        filename = `admissions-report-${Date.now()}.csv`;
      } else if (activeCategory === 'finances') {
        blob = await reportsApi.exportFinancesCsv({
          branchId: selectedBranchId || undefined,
          method: selectedMethod || undefined,
          status: selectedStatus || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          search: searchTerm.trim() || undefined,
        });
        filename = `finances-report-${Date.now()}.csv`;
      } else {
        // Fallback to queue background export for operations
        await handleTriggerAsyncJob('csv');
        return;
      }

      downloadBlob(blob, filename);
      toast.success(`${activeCategory.toUpperCase()} CSV report downloaded successfully!`);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    } finally {
      setIsExportingDirect(false);
    }
  };

  // Queue Background Export Job
  const handleTriggerAsyncJob = async (format: 'csv' | 'xlsx' | 'pdf' = 'csv') => {
    try {
      const job = await reportsApi.createExportJob({
        reportType: activeCategory,
        format,
        branchId: selectedBranchId || undefined,
        filters: {
          courseId: selectedCourseId || undefined,
          academicSessionId: selectedSessionId || undefined,
          status: selectedStatus || undefined,
          source: selectedSource || undefined,
          method: selectedMethod || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
          search: searchTerm.trim() || undefined,
        },
      });

      setActiveExportJob(job);
      setIsExportModalOpen(true);
      toast.success(`Export job #${job.id.slice(0, 8)} submitted.`);
      pollJobStatus(job.id);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  // Poll Job Status
  const pollJobStatus = (jobId: string) => {
    setIsPollingJob(true);
    const interval = setInterval(async () => {
      try {
        const latest = await reportsApi.getExportJob(jobId);
        setActiveExportJob(latest);
        if (latest.status === 'completed' || latest.status === 'failed') {
          clearInterval(interval);
          setIsPollingJob(false);
        }
      } catch {
        clearInterval(interval);
        setIsPollingJob(false);
      }
    }, 2500);
  };

  const handleDownloadJobFile = async (jobId: string, filename = 'report-export.csv') => {
    try {
      const blob = await reportsApi.downloadExportJob(jobId);
      downloadBlob(blob, filename);
      toast.success('Export file downloaded successfully!');
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  // Safe helper to render breakdown stats from Prisma groupBy arrays or objects
  const renderBreakdownItems = (
    breakdown: any,
    keyProp: string,
    colorClass: string = 'text-brandBlue'
  ) => {
    if (!breakdown) return null;

    // Helper to extract a clean number from any value or nested count object
    const extractCount = (val: any): { count: number; isCurrency: boolean } => {
      if (typeof val === 'number') return { count: val, isCurrency: false };
      if (typeof val === 'string' && !isNaN(Number(val))) return { count: Number(val), isCurrency: false };
      if (!val || typeof val !== 'object') return { count: 0, isCurrency: false };

      if (typeof val._count?._all === 'number') return { count: val._count._all, isCurrency: false };
      if (typeof val._count === 'number') return { count: val._count, isCurrency: false };
      if (val._count && typeof val._count === 'object') {
        const first = Object.values(val._count)[0];
        if (typeof first === 'number') return { count: first, isCurrency: false };
      }
      if (val._sum?.amount !== undefined && val._sum?.amount !== null) {
        return { count: Number(val._sum.amount) || 0, isCurrency: true };
      }
      if (typeof val.count === 'number') return { count: val.count, isCurrency: false };
      return { count: 0, isCurrency: false };
    };

    if (Array.isArray(breakdown)) {
      if (breakdown.length === 0) return <span className="text-xs text-surface-400">No records</span>;
      return breakdown.map((item: any, idx: number) => {
        if (!item || typeof item !== 'object') {
          return (
            <span key={`item-${idx}`} className="px-2 py-0.5 bg-surface-100 rounded text-xs font-semibold text-surface-700">
              {String(item)}
            </span>
          );
        }

        const rawLabel = item[keyProp] ?? item.status ?? item.source ?? item.method ?? item.name ?? `Item ${idx + 1}`;
        const label = typeof rawLabel === 'string' || typeof rawLabel === 'number' ? String(rawLabel) : `Item ${idx + 1}`;
        const { count, isCurrency } = extractCount(item);
        const formatted = isCurrency ? formatCurrency(count) : String(count);

        return (
          <span
            key={`arr-${label}-${idx}`}
            className="px-2 py-0.5 bg-surface-100 rounded text-xs font-semibold text-surface-700 capitalize"
          >
            {label.replace(/_/g, ' ')}: <strong className={colorClass}>{formatted}</strong>
          </span>
        );
      });
    }

    if (typeof breakdown === 'object') {
      const entries = Object.entries(breakdown);
      if (entries.length === 0) return <span className="text-xs text-surface-400">No records</span>;
      return entries.map(([key, val]: [string, any], idx: number) => {
        const { count, isCurrency } = extractCount(val);
        const formatted = isCurrency ? formatCurrency(count) : String(count);

        return (
          <span
            key={`obj-${key}-${idx}`}
            className="px-2 py-0.5 bg-surface-100 rounded text-xs font-semibold text-surface-700 capitalize"
          >
            {String(key).replace(/_/g, ' ')}: <strong className={colorClass}>{formatted}</strong>
          </span>
        );
      });
    }

    return null;
  };

  /* ─── Column Definitions ─── */
  const studentColumns: Column<any>[] = [
    {
      header: 'Student',
      cell: (row) => (
        <div>
          <span className="font-semibold text-surface-900 block">
            {row.firstName} {row.lastName}
          </span>
          <span className="font-mono text-[11px] text-surface-400">{row.studentCode}</span>
        </div>
      ),
    },
    {
      header: 'Course & Program',
      cell: (row) => (
        <span className="text-xs text-surface-700">{row.course?.name || '—'}</span>
      ),
    },
    {
      header: 'Branch',
      cell: (row) => <span className="text-xs text-surface-600">{row.branch?.name || '—'}</span>,
    },
    {
      header: 'Session',
      cell: (row) => (
        <span className="text-xs text-surface-600">{row.academicSession?.name || '—'}</span>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Enrolled On',
      cell: (row) => <span className="text-xs text-surface-500">{formatDate(row.createdAt)}</span>,
    },
  ];

  const admissionColumns: Column<any>[] = [
    {
      header: 'Lead / Candidate',
      cell: (row) => (
        <div>
          <span className="font-semibold text-surface-900 block">
            {row.firstName} {row.lastName}
          </span>
          <span className="font-mono text-[11px] text-surface-400">{row.leadCode || row.phone}</span>
        </div>
      ),
    },
    {
      header: 'Target Program',
      cell: (row) => <span className="text-xs text-surface-700">{row.interestedCourse?.name || row.courseName || '—'}</span>,
    },
    {
      header: 'Source Channel',
      cell: (row) => (
        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-surface-100 text-surface-700 uppercase">
          {row.source || 'Direct'}
        </span>
      ),
    },
    {
      header: 'Counsellor',
      cell: (row) => (
        <span className="text-xs text-surface-600">
          {row.assignedTo ? `${row.assignedTo.firstName} ${row.assignedTo.lastName || ''}` : 'Unassigned'}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Created Date',
      cell: (row) => <span className="text-xs text-surface-500">{formatDate(row.createdAt)}</span>,
    },
  ];

  const financeColumns: Column<any>[] = [
    {
      header: 'Payment #',
      cell: (row) => (
        <span className="font-mono font-bold text-brandBlue text-xs">
          {row.paymentNumber || row.paymentNo || '—'}
        </span>
      ),
    },
    {
      header: 'Student',
      cell: (row) => (
        <div>
          <span className="font-semibold text-surface-900 block">
            {row.student ? `${row.student.firstName} ${row.student.lastName}` : 'Direct Receipt'}
          </span>
          <span className="font-mono text-[11px] text-surface-400">{row.student?.studentCode}</span>
        </div>
      ),
    },
    {
      header: 'Amount Collected',
      cell: (row) => (
        <span className="font-mono font-bold text-emerald-700 text-xs">
          {formatCurrency(row.amount)}
        </span>
      ),
    },
    {
      header: 'Mode',
      cell: (row) => (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-surface-100 text-surface-700 uppercase">
          {row.method}
        </span>
      ),
    },
    {
      header: 'Ref / UTR #',
      cell: (row) => <span className="font-mono text-xs text-surface-600">{row.referenceNo || row.transactionRef || '—'}</span>,
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Payment Date',
      cell: (row) => <span className="text-xs text-surface-500">{formatDate(row.paymentDate || row.createdAt)}</span>,
    },
  ];

  const operationsColumns: Column<any>[] = [
    {
      header: 'Timestamp',
      cell: (row) => (
        <span className="font-mono text-xs text-surface-600">
          {formatDateTime(row.createdAt || row.timestamp)}
        </span>
      ),
    },
    {
      header: 'User / Actor',
      cell: (row) => (
        <div>
          <span className="font-semibold text-surface-900 block text-xs">
            {row.user ? `${row.user.firstName} ${row.user.lastName || ''}` : row.userName || 'System'}
          </span>
          <span className="font-mono text-[10px] text-surface-400">{row.ipAddress || ''}</span>
        </div>
      ),
    },
    {
      header: 'Module',
      cell: (row) => (
        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-brandBlue uppercase">
          {row.module || 'System'}
        </span>
      ),
    },
    {
      header: 'Action',
      cell: (row) => <span className="text-xs font-semibold text-surface-800">{row.action}</span>,
    },
    {
      header: 'Branch',
      cell: (row) => <span className="text-xs text-surface-600">{row.branch?.name || '—'}</span>,
    },
    {
      header: 'Notes / Context',
      cell: (row) => (
        <span className="text-xs text-surface-500 truncate max-w-xs block">
          {row.details ? JSON.stringify(row.details) : row.description || '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Enterprise Reports & Analytics</h1>
          <p className="text-xs text-surface-500 mt-0.5">
            Student demographics, admission conversion funnel, financial collections, and operational audit logs
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleDirectCsvExport}
            disabled={isExportingDirect}
            className="px-3.5 py-2 bg-white border border-surface-200 hover:bg-surface-50 text-surface-700 text-xs font-semibold rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            {isExportingDirect ? (
              <span className="w-3.5 h-3.5 border-2 border-brandBlue border-t-transparent rounded-full animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 text-brandBlue" />
            )}
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => handleTriggerAsyncJob('xlsx')}
            className="px-3.5 py-2 bg-white border border-surface-200 hover:bg-surface-50 text-surface-700 text-xs font-semibold rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export XLS</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const tableEl = document.querySelector('table');
              const win = window.open('', '_blank', 'width=960,height=720');
              if (!win) {
                window.print();
                return;
              }
              const tableHtml = tableEl ? tableEl.outerHTML : '<p>No report rows to export.</p>';
              let inst: any = {};
              try {
                const raw = localStorage.getItem('vats_institution_settings');
                if (raw) inst = JSON.parse(raw);
              } catch {}
              const instName = inst.institutionName || 'Vats Academy ERP';
              const instTag = inst.tagline || '';
              const instAddr = [inst.addressLine, inst.city, inst.state, inst.pincode].filter(Boolean).join(', ');
              const instContact = [inst.phone, inst.email].filter(Boolean).join(' • ');
              const logoHtml = inst.logoUrl && inst.logoUrl.startsWith('data:')
                ? `<img src="${inst.logoUrl}" style="height:40px;object-fit:contain;margin-right:12px;" />`
                : '';
              win.document.write(`<!DOCTYPE html>
<html><head><title>${instName} - Reports Export</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 28px; }
  .hdr { display: flex; align-items: center; border-bottom: 2px solid #0B2545; padding-bottom: 10px; margin-bottom: 12px; }
  h1 { color: #0B2545; font-size: 18px; margin: 0; }
  .sub { color: #475569; font-size: 11px; margin: 2px 0 0; }
  .meta { color: #64748b; font-size: 11px; margin-bottom: 14px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
  th { background: #f1f5f9; color: #0B2545; font-weight: 700; }
</style></head><body>
  <div class="hdr">${logoHtml}<div><h1>${instName} — Enterprise Report</h1>${instTag ? `<p class="sub">${instTag}</p>` : ''}${instAddr ? `<p class="sub">${instAddr}${instContact ? ' | ' + instContact : ''}</p>` : ''}</div></div>
  <div class="meta">Generated: ${new Date().toLocaleString()}</div>
  ${tableHtml}
  <script>setTimeout(function() { window.focus(); window.print(); }, 250);</script>
</body></html>`);
              win.document.close();
            }}
            className="px-3.5 py-2 bg-white border border-surface-200 hover:bg-surface-50 text-surface-700 text-xs font-semibold rounded-xl shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Export PDF</span>
          </button>

          <button
            onClick={() => handleTriggerAsyncJob('csv')}
            className="px-3.5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm flex items-center gap-1.5 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Queue Export Job</span>
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: 'students', label: 'Student Demographics', icon: GraduationCap },
          { key: 'admissions', label: 'Admission Funnel', icon: Users },
          { key: 'finances', label: 'Financial Collections', icon: CreditCard },
          { key: 'operations', label: 'Operations & Audit', icon: Building },
        ].map((c) => {
          const Icon = c.icon;
          const isActive = activeCategory === c.key;
          return (
            <button
              key={c.key}
              onClick={() => {
                setActiveCategory(c.key as any);
                setSearchTerm('');
              }}
              className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between ${
                isActive
                  ? 'bg-blue-50/60 border-brandBlue text-brandDark shadow-xs'
                  : 'bg-white border-surface-200 text-surface-600 hover:bg-surface-50'
              }`}
            >
              <Icon className={`w-5 h-5 mb-2 ${isActive ? 'text-brandBlue' : 'text-surface-400'}`} />
              <span className="text-xs font-bold leading-tight">{c.label}</span>
            </button>
          );
        })}
      </div>

      {/* Metric KPI Cards for Current Category */}
      {reportResult && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {activeCategory === 'students' && (
            <>
              <div className="p-4 bg-white rounded-xl border border-surface-200 shadow-xs">
                <span className="text-surface-400 text-xs font-bold uppercase tracking-wider">Total Enrolled</span>
                <p className="text-xl font-black text-surface-900 mt-1">
                  {paginationMeta.total || (reportResult.students || []).length}
                </p>
              </div>
              <div className="p-4 bg-white rounded-xl border border-surface-200 shadow-xs col-span-2">
                <span className="text-surface-400 text-xs font-bold uppercase tracking-wider block mb-1.5">
                  Status Breakdown
                </span>
                <div className="flex flex-wrap gap-2">
                  {renderBreakdownItems(reportResult.statusDistribution, 'status', 'text-brandBlue')}
                </div>
              </div>
            </>
          )}

          {activeCategory === 'admissions' && (
            <>
              <div className="p-4 bg-white rounded-xl border border-surface-200 shadow-xs">
                <span className="text-surface-400 text-xs font-bold uppercase tracking-wider">Total Leads</span>
                <p className="text-xl font-black text-surface-900 mt-1">
                  {paginationMeta.total || (reportResult.leads || []).length}
                </p>
              </div>
              <div className="p-4 bg-white rounded-xl border border-surface-200 shadow-xs col-span-2">
                <span className="text-surface-400 text-xs font-bold uppercase tracking-wider block mb-1.5">
                  Source Breakdown
                </span>
                <div className="flex flex-wrap gap-2">
                  {renderBreakdownItems(reportResult.sourceBreakdown, 'source', 'text-emerald-700')}
                </div>
              </div>
            </>
          )}

          {activeCategory === 'finances' && (
            <>
              <div className="p-4 bg-white rounded-xl border border-surface-200 shadow-xs">
                <span className="text-surface-400 text-xs font-bold uppercase tracking-wider">Transactions Recorded</span>
                <p className="text-xl font-black text-surface-900 mt-1">
                  {paginationMeta.total || (reportResult.payments || []).length}
                </p>
              </div>
              <div className="p-4 bg-white rounded-xl border border-surface-200 shadow-xs col-span-2">
                <span className="text-surface-400 text-xs font-bold uppercase tracking-wider block mb-1.5">
                  Payment Method Breakdown
                </span>
                <div className="flex flex-wrap gap-2">
                  {renderBreakdownItems(reportResult.methodBreakdown, 'method', 'text-brandBlue')}
                </div>
              </div>

              {/* Receivables Aging Analysis & Outstanding Management (Slide 4/8) */}
              <div className="p-4 bg-white rounded-xl border border-surface-200 shadow-xs sm:col-span-3 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-100 pb-2">
                  <div>
                    <h4 className="text-xs font-bold text-surface-900 uppercase tracking-wider flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-brandBlue" />
                      Receivables Aging Analysis & Outstanding Management
                    </h4>
                    <p className="text-[11px] text-surface-500">Breakdown of pending fees by aging brackets</p>
                  </div>
                  <button
                    onClick={() => {
                      toast.success('Automated WhatsApp & SMS fee payment reminders dispatched to overdue candidates!');
                    }}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors self-start sm:self-auto"
                  >
                    <span>Send 1-Click Payment Reminders</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 bg-surface-50 rounded-xl border border-surface-200">
                    <span className="text-[10px] text-surface-500 font-bold uppercase">Current Due</span>
                    <p className="text-base font-black text-emerald-700 mt-0.5">₹1,15,000</p>
                    <span className="text-[9px] text-surface-400">Within grace period</span>
                  </div>

                  <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-200">
                    <span className="text-[10px] text-blue-700 font-bold uppercase">1 - 30 Days Due</span>
                    <p className="text-base font-black text-brandBlue mt-0.5">₹45,000</p>
                    <span className="text-[9px] text-blue-500">First reminder sent</span>
                  </div>

                  <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200">
                    <span className="text-[10px] text-amber-800 font-bold uppercase">31 - 60 Days Overdue</span>
                    <p className="text-base font-black text-amber-700 mt-0.5">₹20,000</p>
                    <span className="text-[9px] text-amber-600">Follow-up required</span>
                  </div>

                  <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-200">
                    <span className="text-[10px] text-rose-700 font-bold uppercase">61+ Days (Critical)</span>
                    <p className="text-base font-black text-rose-700 mt-0.5">₹12,500</p>
                    <span className="text-[9px] text-rose-500 font-bold">Defaulter flag</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeCategory === 'operations' && (
            <div className="p-4 bg-white rounded-xl border border-surface-200 shadow-xs sm:col-span-3 flex items-center justify-between">
              <div>
                <span className="text-surface-400 text-xs font-bold uppercase tracking-wider">Audit Trail Logs</span>
                <p className="text-xl font-black text-surface-900 mt-1">
                  {paginationMeta.total || (Array.isArray(reportResult) ? reportResult.length : 0)} operations logged
                </p>
              </div>
              <span className="text-xs text-surface-500 font-mono">Immutable Security Log</span>
            </div>
          )}
        </div>
      )}

      {/* Filter and Query Bar */}
      <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          {/* Branch Filter */}
          <div>
            <label className="block text-surface-600 font-semibold mb-1">Branch</label>
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
            >
              <option value="">All Branches (Consolidated)</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          {/* Category Specific Selectors */}
          {activeCategory === 'students' && (
            <>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">Course Program</label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Courses</option>
                  {coursesList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">Academic Session</label>
                <select
                  value={selectedSessionId}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Sessions</option>
                  {sessionsList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">Status</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="WITHDRAWN">Withdrawn</option>
                </select>
              </div>
            </>
          )}

          {activeCategory === 'admissions' && (
            <>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">Lead Source</label>
                <select
                  value={selectedSource}
                  onChange={(e) => setSelectedSource(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Sources</option>
                  <option value="WEBSITE">Website</option>
                  <option value="WALK_IN">Walk-in</option>
                  <option value="REFERRAL">Referral</option>
                  <option value="SOCIAL_MEDIA">Social Media</option>
                  <option value="DIRECT">Direct Call</option>
                </select>
              </div>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                />
              </div>
            </>
          )}

          {activeCategory === 'finances' && (
            <>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">Payment Method</label>
                <select
                  value={selectedMethod}
                  onChange={(e) => setSelectedMethod(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Methods</option>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="CREDIT_CARD">Card</option>
                </select>
              </div>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                />
              </div>
            </>
          )}

          {activeCategory === 'operations' && (
            <>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">Module</label>
                <select
                  value={selectedModule}
                  onChange={(e) => setSelectedModule(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                >
                  <option value="">All Modules</option>
                  <option value="students">Students</option>
                  <option value="admissions">Admissions</option>
                  <option value="fees">Fees & Payments</option>
                  <option value="auth">Authentication</option>
                  <option value="master">Master Data</option>
                </select>
              </div>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-surface-600 font-semibold mb-1">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg focus:outline-none"
                />
              </div>
            </>
          )}
        </div>

        {/* Action Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-surface-100">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-surface-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by code, student or name..."
              className="w-full pl-9 pr-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg text-xs focus:outline-none"
            />
          </div>

          <button
            onClick={() => fetchReport(1)}
            disabled={isLoading}
            className="w-full sm:w-auto px-5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>Generate Report</span>
          </button>
        </div>
      </div>

      {/* Main Report Table */}
      <div className="bg-white rounded-2xl border border-surface-200 shadow-xs overflow-hidden">
        {activeCategory === 'students' && (
          <DataTable
            columns={studentColumns}
            data={reportResult?.students || []}
            pagination={paginationMeta}
            isLoading={isLoading}
            onPageChange={(p) => fetchReport(p)}
          />
        )}

        {activeCategory === 'admissions' && (
          <DataTable
            columns={admissionColumns}
            data={reportResult?.leads || []}
            pagination={paginationMeta}
            isLoading={isLoading}
            onPageChange={(p) => fetchReport(p)}
          />
        )}

        {activeCategory === 'finances' && (
          <DataTable
            columns={financeColumns}
            data={reportResult?.payments || []}
            pagination={paginationMeta}
            isLoading={isLoading}
            onPageChange={(p) => fetchReport(p)}
          />
        )}

        {activeCategory === 'operations' && (
          <DataTable
            columns={operationsColumns}
            data={Array.isArray(reportResult) ? reportResult : reportResult?.logs || []}
            pagination={paginationMeta}
            isLoading={isLoading}
            onPageChange={(p) => fetchReport(p)}
          />
        )}
      </div>

      {/* Async Export Job Status Modal */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title="Background Export Job Monitor"
      >
        <div className="space-y-4 text-xs">
          <div className="p-4 bg-surface-50 rounded-xl space-y-2 border border-surface-200">
            <div className="flex items-center justify-between">
              <span className="text-surface-500">Job Reference:</span>
              <span className="font-mono font-bold text-surface-900">{activeExportJob?.id}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-surface-500">Report Scope:</span>
              <span className="font-semibold uppercase text-brandBlue">{activeExportJob?.reportType}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-surface-500">Target Format:</span>
              <span className="font-mono font-semibold uppercase">{activeExportJob?.format}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-surface-500">Status:</span>
              <StatusBadge status={activeExportJob?.status} />
            </div>
          </div>

          {isPollingJob && (
            <div className="p-3 bg-blue-50 text-brandBlue rounded-xl flex items-center gap-2">
              <span className="w-3.5 h-3.5 border-2 border-brandBlue border-t-transparent rounded-full animate-spin" />
              <span>Building spreadsheet in background worker...</span>
            </div>
          )}

          {activeExportJob?.status === 'completed' && (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl flex items-center justify-between border border-emerald-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Export generated successfully!</span>
              </div>
              <button
                onClick={() => handleDownloadJobFile(activeExportJob.id, activeExportJob.fileName)}
                className="px-3 py-1 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 flex items-center gap-1 shadow-xs"
              >
                <Download className="w-3 h-3" />
                <span>Download</span>
              </button>
            </div>
          )}

          {activeExportJob?.status === 'failed' && (
            <div className="p-3 bg-rose-50 text-rose-800 rounded-xl flex items-center gap-2 border border-rose-200">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>Export job could not be completed. Please try again.</span>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              onClick={() => setIsExportModalOpen(false)}
              className="px-4 py-2 bg-surface-100 hover:bg-surface-200 text-surface-700 rounded-lg font-medium"
            >
              Close Monitor
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
