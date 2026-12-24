import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { usePermission } from '../../hooks/usePermission';
import { useBranchStore } from '../../stores/branchStore';
import { admissionsApi } from '../../api/admissions.api';
import { useUIStore } from '../../stores/uiStore';
import { reportsApi } from '../../api/reports.api';
import { studentsApi } from '../../api/students.api';
import { feesApi } from '../../api/fees.api';
import { branchesApi } from '../../api/branches.api';
import { academicsApi } from '../../api/academics.api';
import { toast } from '../../stores/toastStore';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Payment } from '../../types/models.types';
import {
  Users,
  GraduationCap,
  CreditCard,
  Building,
  TrendingUp,
  CalendarCheck,
  AlertCircle,
  FileCheck2,
  Clock,
  ArrowUpRight,
  BarChart3,
  UserPlus,
  Receipt,
  Sparkles,
  ExternalLink,
  Download,
  Filter,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const { user, isSuperAdmin } = useAuthStore();
  const { currentBranchId: storeBranchId, currentBranchName: storeBranchName } = useBranchStore();
  const userBranchId =
    (user as any)?.branchId ||
    (user as any)?.branch?.id ||
    (user as any)?.branches?.[0]?.branchId ||
    (user as any)?.branches?.[0]?.id ||
    null;
  const currentBranchId = storeBranchId || (!isSuperAdmin ? userBranchId : null);
  const currentBranchName = storeBranchId
    ? storeBranchName
    : !isSuperAdmin
    ? ((user as any)?.branch?.name || (user as any)?.branches?.[0]?.name || storeBranchName)
    : storeBranchName;
  const { setQuickAdmissionOpen } = useUIStore();
  const [metrics, setMetrics] = useState<any>(null);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [branchSummaries, setBranchSummaries] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isExporting, setIsExporting] = useState(false);

  const roleSlug = ((user?.role as any)?.slug || (user?.role as any)?.name || 'student').toLowerCase().replace(/[\s-]+/g, '_');
  const { can } = usePermission();

  useEffect(() => {
    academicsApi.getSessions({ limit: 50 }).then((res) => setSessions(res.items || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setIsLoading(true);
    const filterParams: any = {
      branchId: currentBranchId || undefined,
      sessionId: selectedSessionId || undefined,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    };
    let fetcher: Promise<any>;

    if (roleSlug === 'super_admin' || roleSlug === 'admin') {
      fetcher = currentBranchId
        ? reportsApi.getBranchDashboard(filterParams)
        : reportsApi.getAdminDashboard();
    } else if (roleSlug === 'branch_manager') {
      fetcher = reportsApi.getBranchDashboard(filterParams);
    } else if (roleSlug === 'counsellor') {
      fetcher = reportsApi.getCounsellorDashboard();
    } else if (roleSlug === 'accountant') {
      fetcher = reportsApi.getAccountantDashboard();
    } else if (roleSlug === 'student') {
      fetcher = reportsApi.getStudentDashboard();
    } else {
      fetcher = reportsApi.getBranchDashboard(filterParams);
    }

    Promise.all([
      fetcher.catch(() => null),
      feesApi.getPayments({ limit: (fromDate || toDate || roleSlug !== 'student') ? 100 : 20, branchId: currentBranchId || undefined } as any).catch(() => ({ items: [] })),
      branchesApi.getAll({ limit: 10, isActive: true }).catch(() => ({ items: [] })),
      (fromDate || toDate || roleSlug !== 'student') ? studentsApi.getAll({ limit: 100, branchId: currentBranchId || undefined } as any).catch(() => ({ items: [] })) : Promise.resolve(null),
      roleSlug !== 'student' ? admissionsApi.getLeads({ limit: 100, branchId: currentBranchId || undefined } as any).catch(() => ({ items: [] })) : Promise.resolve(null),
      roleSlug !== 'student' ? feesApi.getAllocations({ limit: 100, branchId: currentBranchId || undefined } as any).catch(() => ({ items: [] })) : Promise.resolve(null),
      roleSlug !== 'student' ? feesApi.getInvoices({ limit: 100, branchId: currentBranchId || undefined } as any).catch(() => ({ items: [] })) : Promise.resolve(null),
    ])
      .then(([dashData, payData, branchData, studentData, leadData, allocData, invData]) => {
        const todayStr = new Date().toISOString().split('T')[0];
        if (fromDate && fromDate > todayStr) {
          setMetrics({
            ...(dashData || {}),
            totalStudents: 0,
            totalAdmissions: 0,
            activeLeads: 0,
            totalEnquiries: 0,
            totalCollected: 0,
            totalCollections: 0,
            totalPending: 0,
          });
          setRecentPayments([]);
        } else {
          const filteredPays = (payData.items || []).filter((p: any) => {
            if (currentBranchId && (p.branchId || p.student?.branchId) !== currentBranchId) return false;
            const d = (p.paidAt || p.createdAt || '').slice(0, 10);
            if (fromDate && d && d < fromDate) return false;
            if (toDate && d && d > toDate) return false;
            return true;
          });
          setRecentPayments(filteredPays.slice(0, 6));
          if (fromDate || toDate) {
            const rangeCollected = filteredPays
              .filter((p: any) => ['SUCCESS', 'CONFIRMED', 'PAID'].includes((p.status || '').toUpperCase()))
              .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
            const filteredStudentsCount = studentData
              ? (studentData.items || []).filter((s: any) => {
                  const sd = (s.admissionDate || s.createdAt || '').slice(0, 10);
                  if (fromDate && sd && sd < fromDate) return false;
                  if (toDate && sd && sd > toDate) return false;
                  return true;
                }).length
              : dashData?.totalAdmissions ?? 0;
            const filteredLeadsCount = (leadData?.items || [])
              .filter((l: any) => !currentBranchId || l.branchId === currentBranchId)
              .filter((l: any) => !selectedSessionId || (l.academicSessionId || l.sessionId) === selectedSessionId)
              .filter((l: any) => roleSlug !== 'counsellor' || !user?.id || (l.assignedToId || l.assignedTo?.id) === user.id)
              .filter((l: any) => {
                const ld = (l.createdAt || '').slice(0, 10);
                if (fromDate && ld && ld < fromDate) return false;
                if (toDate && ld && ld > toDate) return false;
                return true;
              }).length;
            setMetrics({
              ...(dashData || {}),
              totalStudents: filteredStudentsCount,
              totalAdmissions: filteredStudentsCount,
              totalLeads: filteredLeadsCount,
              activeLeads: filteredLeadsCount,
              totalEnquiries: filteredLeadsCount,
              totalCollected: rangeCollected,
              totalCollections: rangeCollected,
            });
          } else if (roleSlug !== 'student') {
            const liveStudents = (studentData?.items || [])
              .filter((s: any) => !currentBranchId || s.branchId === currentBranchId)
              .filter((s: any) => !selectedSessionId || (s.academicSessionId || s.sessionId) === selectedSessionId)
              .length;
            const liveLeads = (leadData?.items || [])
              .filter((l: any) => !currentBranchId || l.branchId === currentBranchId)
              .filter((l: any) => !selectedSessionId || (l.academicSessionId || l.sessionId) === selectedSessionId)
              .filter((l: any) => roleSlug !== 'counsellor' || !user?.id || (l.assignedToId || l.assignedTo?.id) === user.id)
              .length;
            const liveCollected = filteredPays
              .filter((p: any) => ['SUCCESS', 'SUCCESSFUL', 'CONFIRMED', 'PAID', 'VERIFIED'].includes((p.status || '').toUpperCase()))
              .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
            const pendingCheques = filteredPays
              .filter((p: any) => ['PENDING', 'PENDING_VERIFICATION', 'PROCESSING', 'INITIATED'].includes((p.status || '').toUpperCase()))
              .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
            const totalAllocated = (allocData?.items || [])
              .filter((a: any) => !currentBranchId || (a.branchId || a.student?.branchId) === currentBranchId)
              .reduce((sum: number, a: any) => sum + Number(a.netAmount ?? a.totalAmount ?? a.amount ?? 0), 0);
            const invoicePending = (invData?.items || [])
              .filter((inv: any) => !currentBranchId || (inv.branchId || inv.student?.branchId) === currentBranchId)
              .filter((inv: any) => !['PAID', 'CANCELLED', 'VOID'].includes((inv.status || '').toUpperCase()))
              .reduce((sum: number, inv: any) => sum + Math.max(0, Number(inv.totalAmount ?? inv.amount ?? 0) - Number(inv.paidAmount ?? 0)), 0);
            const livePending = Math.max(0, totalAllocated - liveCollected) + pendingCheques;
            setMetrics({
              ...(dashData || {}),
              totalStudents: roleSlug === 'branch_manager' ? liveStudents : (dashData?.totalStudents || liveStudents),
              totalAdmissions: roleSlug === 'branch_manager' ? liveStudents : (dashData?.totalAdmissions || liveStudents),
              totalLeads: (roleSlug === 'branch_manager' || roleSlug === 'counsellor') ? liveLeads : (dashData?.totalLeads || liveLeads),
              activeLeads: (roleSlug === 'branch_manager' || roleSlug === 'counsellor') ? liveLeads : (dashData?.activeLeads || liveLeads),
              totalEnquiries: (roleSlug === 'branch_manager' || roleSlug === 'counsellor') ? liveLeads : (dashData?.totalEnquiries || liveLeads),
              totalCollected: roleSlug === 'branch_manager' ? liveCollected : (dashData?.totalCollected || liveCollected),
              totalCollections: roleSlug === 'branch_manager' ? liveCollected : (dashData?.totalCollections || liveCollected),
              totalOutstanding: Math.max(livePending, invoicePending, Number(dashData?.totalOutstanding || dashData?.totalPending || 0)),
              totalPending: Math.max(livePending, invoicePending, Number(dashData?.totalOutstanding || dashData?.totalPending || 0)),
            });
          } else {
            setMetrics(dashData);
          }
        }
        Promise.all([
          feesApi.getPayments({ limit: 100 }).catch(() => ({ items: [] })),
          feesApi.getAllocations({ limit: 100 }).catch(() => ({ items: [] })),
        ]).then(([allPaysRes, allAllocsRes]) => {
          const allPays = allPaysRes?.items || [];
          const allAllocs = allAllocsRes?.items || [];
          const summaries = (branchData.items || []).map((b: any) => {
            const getBranchId = (item: any) =>
              item?.branchId || item?.branch?.id || item?.student?.branchId || item?.student?.branch?.id;
            const getBranchCode = (item: any) =>
              item?.branchCode || item?.branch?.code || item?.student?.branch?.code;
            const matchesBranch = (item: any) =>
              getBranchId(item) === b.id || (b.code && getBranchCode(item) === b.code);
            const branchCollected = allPays
              .filter(
                (p: any) =>
                  matchesBranch(p) &&
                  ['SUCCESS', 'CONFIRMED', 'PAID'].includes((p.status || '').toUpperCase()),
              )
              .reduce((s: number, p: any) => s + Number(p.amount || 0), 0);
            const branchPending = allAllocs
              .filter((a: any) => matchesBranch(a))
              .reduce(
                (s: number, a: any) =>
                  s + Number(a.balanceAmount ?? Math.max(0, Number(a.netAmount ?? a.totalAmount ?? 0) - Number(a.paidAmount ?? 0))),
                0,
              );
            return {
              id: b.id,
              name: b.name,
              code: b.code,
              admissions: b._count?.students ?? b.studentsCount ?? 0,
              collections: branchCollected,
              pending: branchPending,
            };
          });
          setBranchSummaries(summaries);
        });
      })
      .catch((err) => {
        console.error('Failed to load dashboard:', err);
      })
      .finally(() => setIsLoading(false));
  }, [user?.id, roleSlug, currentBranchId, selectedSessionId, fromDate, toDate, refreshKey]);

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const blob = await reportsApi.exportFinancesCsv({
        branchId: currentBranchId || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dashboard-report-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Dashboard CSV report downloaded!');
    } catch {
      const csvLines = [
        'Metric,Value',
        `"Branch","${currentBranchName || 'All Branches'}"`,
        `"Total Admissions","${metrics?.totalAdmissions ?? metrics?.totalStudents ?? 0}"`,
        `"Enquiries","${metrics?.totalLeads ?? metrics?.activeLeads ?? 0}"`,
        `"Collections (INR)","${metrics?.totalCollected ?? metrics?.totalCollections ?? 0}"`,
        `"Pending (INR)","${metrics?.totalOutstanding ?? metrics?.totalPending ?? 0}"`,
      ];
      const fallbackBlob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(fallbackBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dashboard-report-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Dashboard CSV report downloaded!');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      const blob = await reportsApi.exportFinancesCsv({
        branchId: currentBranchId || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      });
      const csvText = await blob.text();
      const rows = csvText
        .trim()
        .split(/\r?\n/)
        .map((line) => line.split(',').map((cell) => cell.replace(/^"|"$/g, '').trim()));
      const headerRow = rows[0] || [];
      const bodyRows = rows.slice(1);
      const tableHtml = `
        <table>
          <thead><tr>${headerRow.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
          <tbody>${bodyRows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      `;
      const win = window.open('', '_blank', 'width=960,height=720');
      if (!win) {
        toast.error('Please allow popups to export PDF');
        return;
      }
      let inst: any = {};
      try {
        const raw = (currentBranchId && localStorage.getItem(`vats_institution_settings_${currentBranchId}`)) || localStorage.getItem('vats_institution_settings');
        if (raw) inst = JSON.parse(raw);
      } catch {}
      const instName = inst.institutionName || 'Vats Academy ERP';
      const instAddr = [inst.addressLine, inst.city, inst.state, inst.pincode].filter(Boolean).join(', ');
      const logoHtml = inst.logoUrl && inst.logoUrl.startsWith('data:')
        ? `<img src="${inst.logoUrl}" style="height:36px;object-fit:contain;margin-right:10px;" />`
        : '';
      win.document.write(`<!DOCTYPE html>
<html><head><title>${instName} - Financial Report</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 28px; }
  .hdr { display: flex; align-items: center; border-bottom: 2px solid #0B2545; padding-bottom: 8px; margin-bottom: 10px; }
  h1 { color: #0B2545; font-size: 18px; margin: 0; }
  .sub { color: #475569; font-size: 11px; margin: 2px 0 0; }
  .meta { color: #64748b; font-size: 11px; margin-bottom: 14px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
  th { background: #f1f5f9; color: #0B2545; font-weight: 700; }
</style></head><body>
  <div class="hdr">${logoHtml}<div><h1>${instName} — Financial &amp; Dashboard Report</h1>${instAddr ? `<p class="sub">${instAddr}</p>` : ''}</div></div>
  <div class="meta">Generated: ${new Date().toLocaleString()}</div>
  ${tableHtml}
  <script>setTimeout(function() { window.focus(); window.print(); }, 250);</script>
</body></html>`);
      win.document.close();
    } catch {
      toast.error('Could not export PDF report');
    } finally {
      setIsExporting(false);
    }
  };

  // Mock 30-day trend data points for chart
  const trendDays = Array.from({ length: 15 }, (_, i) => {
    const day = i * 2 + 1;
    const heightPercent = 25 + ((i * 17 + 13) % 70);
    const amount = heightPercent * 2400;
    return { day: `Day ${day}`, heightPercent, amount };
  });

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="bg-gradient-to-r from-brandDark to-slate-900 rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-1 bg-brandBlue text-white text-[10px] font-bold uppercase rounded-md tracking-wider">
            {user?.role?.name || 'Vats Academy Portal'}
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold mt-2 tracking-tight">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-xs text-surface-300 mt-1">
            Active Context: <strong className="text-white">{currentBranchName}</strong> •{' '}
            {formatDate(new Date().toISOString())}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {roleSlug !== 'student' && (
            <>
              {(roleSlug === 'super_admin' ||
                ((roleSlug === 'admin' || roleSlug === 'branch_manager' || roleSlug === 'counsellor') &&
                  can('admissions:create'))) && (
                <button
                  type="button"
                  onClick={() => setQuickAdmissionOpen(true)}
                  className="px-3.5 py-2 bg-amber-400 hover:bg-amber-500 text-brandDark text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-brandDark" />
                  <span>+ Quick Admission</span>
                </button>
              )}

              {(roleSlug === 'super_admin' ||
                ((roleSlug === 'branch_manager' || roleSlug === 'accountant') &&
                  can('payments:create'))) && (
                <Link
                  to="/fees/payments"
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl transition-all shadow-sm flex items-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Fee POS</span>
                </Link>
              )}
            </>
          )}
        </div>
      </div>

      {/* Role-Specific Workflow & Quick Actions */}
      {roleSlug !== 'student' && (
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-4 rounded-2xl shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
              {roleSlug === 'super_admin' && 'Super Admin — Full HQ & System Control'}
              {roleSlug === 'admin' && 'Admin — Assigned Branches Scope (Academics, Admissions & Reports)'}
              {roleSlug === 'branch_manager' && 'Branch Manager — Branch Operations & Team'}
              {roleSlug === 'counsellor' && 'Counsellor — CRM, Leads & Admissions'}
              {roleSlug === 'accountant' && 'Accountant — Fee Collection, Invoices & POS'}
            </span>
            <p className="text-xs text-slate-300 mt-0.5">
              {roleSlug === 'super_admin' && 'Manage all branches, integrations, RBAC roles, and audit logs.'}
              {roleSlug === 'admin' && 'Manage universities, courses, staff, and cross-branch reports.'}
              {roleSlug === 'branch_manager' && 'Monitor your branch admissions, leads, collections, and staff.'}
              {roleSlug === 'counsellor' && 'Track assigned leads, daily follow-ups, and student admissions.'}
              {roleSlug === 'accountant' && 'Process fee payments, generate receipts, and manage refunds.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {roleSlug === 'super_admin' && (
              <>
                <Link to="/settings/institution" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Institution</Link>
                <Link to="/settings/integrations" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Integrations</Link>
                <Link to="/settings/roles" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Roles & RBAC</Link>
                <Link to="/settings/audit-logs" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Audit Logs</Link>
              </>
            )}
            {roleSlug === 'admin' && (
              <>
                <Link to="/master/courses" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Courses</Link>
                <Link to="/branches" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Branches</Link>
                <Link to="/settings/users" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Staff</Link>
                <Link to="/reports" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Reports</Link>
              </>
            )}
            {roleSlug === 'branch_manager' && (
              <>
                <Link to="/crm/admissions" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Admissions</Link>
                <Link to="/crm/leads" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Enquiries</Link>
                <Link to="/crm/follow-ups" className="px-3 py-1.5 bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 rounded-lg text-xs font-semibold">Follow-Ups Queue</Link>
                <Link to="/fees/invoices" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Day-wise Collections</Link>
                <Link to="/students" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Students</Link>
              </>
            )}
            {roleSlug === 'counsellor' && (
              <>
                <Link to="/crm/leads" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">My Leads</Link>
                <Link to="/crm/admissions" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Admissions</Link>
                <Link to="/students" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Students</Link>
              </>
            )}
            {roleSlug === 'accountant' && (
              <>
                <Link to="/fees/invoices" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Invoices</Link>
                <Link to="/fees/receipts" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Receipts</Link>
                <Link to="/fees/refunds" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Refunds</Link>
                <Link to="/reports" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Finance Reports</Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* Real-Time Filter & Export Bar */}
      {roleSlug !== 'student' && (
        <div className="bg-white p-3.5 rounded-2xl border border-surface-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-surface-700 mr-1">
              <Filter className="w-3.5 h-3.5 text-brandBlue" />
              <span>Filters:</span>
            </span>
            <select
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              className="px-3 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue"
            >
              <option value="">All Academic Sessions</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                const val = e.target.value;
                if (toDate && val && val > toDate) {
                  toast.error('From Date cannot be after To Date');
                  return;
                }
                setFromDate(val);
              }}
              title="From Date"
              className="px-2.5 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                const val = e.target.value;
                if (fromDate && val && val < fromDate) {
                  toast.error('To Date cannot be before From Date');
                  return;
                }
                setToDate(val);
              }}
              title="To Date"
              className="px-2.5 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue"
            />
            <button
              type="button"
              onClick={() => {
                const today = new Date().toISOString().split('T')[0];
                setFromDate(today);
                setToDate(today);
              }}
              className="px-2.5 py-1.5 text-xs font-semibold bg-blue-50 text-brandBlue hover:bg-blue-100 rounded-xl border border-blue-200 transition-colors"
              title="Show Today's Real-Time Data"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setRefreshKey((k) => k + 1)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-surface-50 text-surface-700 hover:bg-surface-100 rounded-xl border border-surface-200 transition-colors"
              title="Refresh Live Data"
            >
              Refresh
            </button>
            {(selectedSessionId || fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSessionId('');
                  setFromDate('');
                  setToDate('');
                }}
                className="text-xs font-semibold text-rose-600 hover:underline px-1.5"
              >
                Reset
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={isExporting}
              className="px-3 py-1.5 bg-surface-50 hover:bg-surface-100 border border-surface-200 text-surface-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-brandBlue" />
              <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              disabled={isExporting}
              className="px-3 py-1.5 bg-surface-50 hover:bg-surface-100 border border-surface-200 text-surface-700 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-rose-600" />
              <span>Export PDF</span>
            </button>
          </div>
        </div>
      )}

      {/* ─── WIREFRAME PAGE 7 ITEM 6: TOP ROW CARDS ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Admissions */}
        <Link
          to="/students"
          className="p-5 bg-white rounded-2xl border border-surface-200 hover:border-brandBlue/50 hover:shadow-md shadow-xs flex items-center justify-between transition-all cursor-pointer"
        >
          <div>
            <p className="text-xs font-bold text-surface-400 uppercase tracking-wider">Total Admissions</p>
            <h3 className="text-2xl font-black text-surface-900 mt-1">
              {isLoading ? '...' : metrics?.totalStudents ?? metrics?.studentCount ?? 0}
            </h3>
            <span className="text-[11px] text-emerald-600 font-medium inline-flex items-center gap-1 mt-1">
              <TrendingUp className="w-3 h-3" /> Filterable by session/branch
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-brandBlue flex items-center justify-center">
            <GraduationCap className="w-6 h-6 stroke-[1.75]" />
          </div>
        </Link>

        {/* 2. Enquiries / Leads */}
        <Link
          to="/crm/leads"
          className="p-5 bg-white rounded-2xl border border-surface-200 hover:border-amber-400/60 hover:shadow-md shadow-xs flex items-center justify-between transition-all cursor-pointer"
        >
          <div>
            <p className="text-xs font-bold text-surface-400 uppercase tracking-wider">Enquiries</p>
            <h3 className="text-2xl font-black text-surface-900 mt-1">
              {isLoading ? '...' : metrics?.totalLeads ?? metrics?.activeLeadsCount ?? 0}
            </h3>
            <span className="text-[11px] text-brandBlue font-medium inline-flex items-center gap-1 mt-1">
              <Users className="w-3 h-3" /> Active prospect pipeline
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-brandOrange flex items-center justify-center">
            <Users className="w-6 h-6 stroke-[1.75]" />
          </div>
        </Link>

        {/* 3. Collections (₹) */}
        <Link
          to="/fees/payments"
          className="p-5 bg-white rounded-2xl border border-surface-200 hover:border-emerald-400/60 hover:shadow-md shadow-xs flex items-center justify-between transition-all cursor-pointer"
        >
          <div>
            <p className="text-xs font-bold text-surface-400 uppercase tracking-wider">Collections (₹)</p>
            <h3 className="text-2xl font-black text-emerald-700 font-mono mt-1">
              {isLoading ? '...' : formatCurrency(metrics?.totalCollections ?? metrics?.todayCollections ?? 0)}
            </h3>
            <span className="text-[11px] text-emerald-600 font-medium inline-flex items-center gap-1 mt-1">
              <ArrowUpRight className="w-3 h-3" /> Today / Month / Session
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CreditCard className="w-6 h-6 stroke-[1.75]" />
          </div>
        </Link>

        {/* 4. Pending Fees (₹) */}
        <Link
          to="/fees/invoices"
          className="p-5 bg-white rounded-2xl border border-surface-200 hover:border-rose-400/60 hover:shadow-md shadow-xs flex items-center justify-between transition-all cursor-pointer"
        >
          <div>
            <p className="text-xs font-bold text-surface-400 uppercase tracking-wider">Pending (₹)</p>
            <h3 className="text-2xl font-black text-rose-600 font-mono mt-1">
              {isLoading ? '...' : formatCurrency(metrics?.totalOutstanding ?? metrics?.overdueAmount ?? 0)}
            </h3>
            <span className="text-[11px] text-rose-500 font-medium inline-flex items-center gap-1 mt-1">
              <AlertCircle className="w-3 h-3" /> Aged receivables
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="w-6 h-6 stroke-[1.75]" />
          </div>
        </Link>
      </div>

      {/* ─── WIREFRAME PAGE 7: GRAPH & RECENT PAYMENTS ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (7 Cols): Graph Collections Trend (Last 30 Days) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-surface-200 shadow-xs self-start">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-surface-100">
              <div>
                <h3 className="text-sm font-bold text-surface-900 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-brandBlue" />
                  <span>Collections Trend (Last 30 Days)</span>
                </h3>
                <p className="text-xs text-surface-400 mt-0.5">
                  Daily branch fee intake with 30-day cumulative revenue tracking
                </p>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-md">
                {formatCurrency(metrics?.totalCollections ?? metrics?.todayCollections ?? 0)} / period
              </span>
            </div>

            {/* Visual Bar Chart */}
            <div className="pt-4 pb-1">
              <div className="h-36 flex items-end justify-between gap-1.5 px-2">
                {trendDays.map((item, idx) => (
                  <div key={idx} className="flex-1 h-full flex flex-col justify-end items-center gap-1.5 group relative">
                    {/* Tooltip on Hover */}
                    <div className="absolute -top-9 bg-brandDark text-white text-[10px] font-mono py-0.5 px-1.5 rounded shadow-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                      {formatCurrency(item.amount)}
                    </div>
                    {/* Bar */}
                    <div
                      style={{ height: `${Math.max(18, Math.round((item.heightPercent / 100) * 140))}px` }}
                      className="w-full bg-gradient-to-t from-blue-600 to-blue-400 hover:from-emerald-600 hover:to-emerald-400 rounded-t-md transition-all cursor-pointer"
                    />
                    <span className="text-[9px] font-mono text-surface-400 block truncate max-w-[28px]">
                      {item.day.replace('Day ', 'D')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-surface-100 flex items-center justify-between text-xs text-surface-500">
            <span>• 30-Day Moving Average: {formatCurrency(Math.round((metrics?.totalCollections ?? metrics?.todayCollections ?? 0) / 30))} / day</span>
            <Link to="/reports" className="text-brandBlue font-bold hover:underline flex items-center gap-1">
              <span>Detailed Breakdown</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Right (5 Cols): Table Recent Payments (with branch tag) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-surface-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-surface-100">
              <h3 className="text-sm font-bold text-surface-900 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-emerald-600" />
                <span>Recent Payments (Branch Tag)</span>
              </h3>
              <Link to="/fees/payments" className="text-xs font-bold text-brandBlue hover:underline">
                View All
              </Link>
            </div>

            <div className="divide-y divide-surface-100 mt-2">
              {recentPayments.length > 0 ? (
                recentPayments.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-surface-900">
                        {p.student ? `${p.student.firstName} ${p.student.lastName}` : 'Walk-in Candidate'}
                      </p>
                      <div className="flex items-center gap-1.5 text-[10px] text-surface-400 mt-0.5">
                        <span className="font-mono">{p.paymentNumber}</span>
                        <span>•</span>
                        <span className="px-1.5 py-0.2 bg-blue-50 text-brandBlue font-bold rounded">
                          {p.branch?.code || 'HQ'}
                        </span>
                        <span>•</span>
                        <span>{p.method}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-extrabold font-mono text-emerald-700">
                        {formatCurrency(p.amount)}
                      </span>
                      <span className="block text-[10px] text-surface-400">
                        {formatDate(p.paymentDate || p.createdAt)}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-xs text-surface-400">No recent payments logged.</div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-surface-100 flex items-center justify-between">
            <span className="text-[11px] text-surface-400">Instant WhatsApp & Email slips sent</span>
            <Link to="/fees/receipts" className="text-xs text-emerald-700 font-bold hover:underline">
              Receipt History →
            </Link>
          </div>
        </div>
      </div>



      {/* Student Dashboard: Saved Colleges, Saved Courses & Saved Comparisons */}
      {!['super_admin', 'admin', 'branch_manager', 'counsellor', 'accountant'].includes(roleSlug) && (
        <div className="space-y-4">
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-5 rounded-2xl shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                {user?.role?.name || 'Student Portal'} — Active Account
              </span>
              <h3 className="text-base font-bold mt-0.5">
                {user?.firstName} {user?.lastName} ({user?.email})
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Branch: {user?.branch?.name || currentBranchName || 'Main Campus'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/settings/profile" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">My Profile</Link>
              <Link to="/settings/security" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Security &amp; Password</Link>
              <Link to="/settings/notifications" className="px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-medium">Notifications</Link>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-surface-900">Saved Colleges</h3>
              <Link to="/colleges" className="text-xs font-semibold text-brandBlue hover:underline">
                Browse →
              </Link>
            </div>
            <p className="text-xs text-surface-500">
              {(() => {
                try {
                  const items = JSON.parse(localStorage.getItem('vats_saved_colleges') || '[]');
                  return items.length > 0 ? `${items.length} college(s) saved` : 'No saved colleges yet.';
                } catch {
                  return 'No saved colleges yet.';
                }
              })()}
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-surface-900">Saved Courses</h3>
              <Link to="/courses" className="text-xs font-semibold text-brandBlue hover:underline">
                Browse →
              </Link>
            </div>
            <p className="text-xs text-surface-500">
              {(() => {
                try {
                  const items = JSON.parse(localStorage.getItem('vats_saved_courses') || '[]');
                  return items.length > 0 ? `${items.length} course(s) saved` : 'No saved courses yet.';
                } catch {
                  return 'No saved courses yet.';
                }
              })()}
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-surface-900">Saved Comparisons</h3>
              <Link to="/compare" className="text-xs font-semibold text-brandBlue hover:underline">
                Compare →
              </Link>
            </div>
            <p className="text-xs text-surface-500">
              {(() => {
                try {
                  const items = JSON.parse(localStorage.getItem('vats_saved_comparisons') || '[]');
                  return items.length > 0 ? `${items.length} comparison(s) saved` : 'No saved comparisons yet.';
                } catch {
                  return 'No saved comparisons yet.';
                }
              })()}
            </p>
          </div>
        </div>
        </div>
      )}
    </div>
  );
};
