import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { studentsApi } from '../../api/students.api';
import { branchesApi } from '../../api/branches.api';
import { academicsApi } from '../../api/academics.api';
import {
  Student,
  StudentStatus,
  StudentDashboardMetrics,
  Branch,
  AcademicSession,
  Course,
} from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatDate } from '../../utils/formatters';
import { useBranchStore } from '../../stores/branchStore';
import { Modal } from '../../components/common/Modal';
import { useUIStore } from '../../stores/uiStore';
import { Upload } from 'lucide-react';
import { reportsApi } from '../../api/reports.api';
import { toast } from '../../stores/toastStore';
import {
  UserPlus,
  Download,
  GraduationCap,
  Phone,
  Mail,
  Building,
  CheckCircle2,
  Users,
  AlertCircle,
  Clock,
  Filter,
  RotateCcw,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  BarChart3,
  Sparkles,
} from 'lucide-react';

export const StudentsListPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentBranchId, currentBranchName } = useBranchStore();
  const { setQuickAdmissionOpen } = useUIStore();

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<any[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  // Student list & pagination state
  const [students, setStudents] = useState<Student[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(false);

  // Filters state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [sessionFilter, setSessionFilter] = useState<string>('');
  const [courseFilter, setCourseFilter] = useState<string>('');

  // Dropdown reference options
  const [branches, setBranches] = useState<Branch[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  // Dashboard Metrics state
  const [metrics, setMetrics] = useState<StudentDashboardMetrics | null>(null);
  const [showMetricsDetails, setShowMetricsDetails] = useState(false);
  const [isMetricsLoading, setIsMetricsLoading] = useState(false);

  // Load reference filter data & metrics on mount / branch change
  useEffect(() => {
    branchesApi.getAll({ limit: 100, isActive: true }).then((res) => {
      setBranches(res.items);
    }).catch(console.error);

    academicsApi.getSessions({ limit: 50 }).then((res) => {
      setSessions(res.items);
    }).catch(console.error);

    academicsApi.getCourses({ limit: 100, isActive: true }).then((res) => {
      setCourses(res.items);
    }).catch(console.error);
  }, []);

  const fetchMetrics = async () => {
    setIsMetricsLoading(true);
    try {
      if (currentBranchId) {
        const res = await studentsApi.getAll({ branchId: currentBranchId, limit: 100 });
        const branchStudents = (res.items || []).filter((s: any) => s.branchId === currentBranchId);
        const total = branchStudents.length;
        const active = branchStudents.filter((s: any) => ['active', 'enrolled'].includes((s.status || '').toLowerCase())).length;
        const inactive = branchStudents.filter((s: any) => ['inactive', 'suspended', 'dropped'].includes((s.status || '').toLowerCase())).length;
        const completed = branchStudents.filter((s: any) => ['completed', 'graduated'].includes((s.status || '').toLowerCase())).length;
        setMetrics({
          total,
          totalStudents: total,
          active,
          activeStudents: active,
          inactive,
          inactiveStudents: inactive,
          suspendedStudents: 0,
          completed,
          completedStudents: completed,
          byBranch: total > 0 ? [{ branchId: currentBranchId, count: total }] : [],
        } as any);
      } else {
        const data = await studentsApi.getDashboardMetrics();
        setMetrics(data);
      }
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setIsMetricsLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, [currentBranchId]);

  // Sync branch filter with active global branch store if selected
  useEffect(() => {
    if (currentBranchId) {
      setBranchFilter(currentBranchId);
    }
  }, [currentBranchId]);

  const fetchStudents = async (
    page = 1,
    query = search,
    status = statusFilter,
    branchId = branchFilter,
    sessionId = sessionFilter,
    courseId = courseFilter
  ) => {
    setIsLoading(true);
    try {
      const effectiveBranchId = currentBranchId || branchId || undefined;
      const res = await studentsApi.getAll({
        page,
        limit: pagination.limit,
        search: query.trim() || undefined,
        status: status || undefined,
        branchId: effectiveBranchId,
        academicSessionId: sessionId || undefined,
        courseId: courseId || undefined,
      });
      setStudents(res.items);
      setPagination(res.pagination);
    } catch (err) {
      console.error('Failed to fetch students:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Refetch when filters change
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStudents(1, search, statusFilter, branchFilter, sessionFilter, courseFilter);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, statusFilter, branchFilter, sessionFilter, courseFilter, currentBranchId]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setBranchFilter(currentBranchId || '');
    setSessionFilter('');
    setCourseFilter('');
  };

  const hasActiveFilters = Boolean(
    search || statusFilter || (branchFilter && branchFilter !== currentBranchId) || sessionFilter || courseFilter
  );

  const columns: Column<Student>[] = [
    {
      header: 'Student Code',
      accessorKey: 'studentCode',
      cell: (row) => (
        <span className="font-mono font-bold text-brandBlue hover:underline cursor-pointer">
          {row.studentCode}
        </span>
      ),
    },
    {
      header: 'Full Name',
      cell: (row) => (
        <div>
          <span className="font-semibold text-surface-900 block">
            {row.firstName} {row.lastName}
          </span>
          <span className="block text-[11px] text-surface-400">
            {row.gender ? row.gender.toUpperCase() : 'N/A'} • {row.dateOfBirth ? `Born ${formatDate(row.dateOfBirth)}` : 'DOB —'}
          </span>
        </div>
      ),
    },
    {
      header: 'Contact Details',
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          <div className="flex items-center gap-1.5 text-surface-700">
            <Phone className="w-3.5 h-3.5 text-surface-400 shrink-0" />
            <span>{row.phone}</span>
          </div>
          {row.email && (
            <div className="flex items-center gap-1.5 text-surface-500">
              <Mail className="w-3.5 h-3.5 text-surface-400 shrink-0" />
              <span className="truncate max-w-[150px]">{row.email}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Program & Session',
      cell: (row) => (
        <div className="text-xs">
          <span className="font-medium text-surface-800 block truncate max-w-[180px]">
            {row.course?.name || 'Program Unassigned'}
          </span>
          <span className="text-[11px] text-surface-400 block">
            {row.academicSession?.name || row.academicSession?.year || 'Session —'}
          </span>
        </div>
      ),
    },
    {
      header: 'Branch',
      cell: (row) => (
        <div className="flex items-center gap-1 text-xs text-surface-700">
          <Building className="w-3.5 h-3.5 text-surface-400 shrink-0" />
          <span className="truncate max-w-[130px]">{row.branch?.name || '—'}</span>
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Admitted / Created',
      cell: (row) => (
        <span className="text-xs text-surface-600">
          {formatDate(row.admissionDate || row.registrationDate || row.createdAt)}
        </span>
      ),
    },
    {
      header: 'Action',
      cell: (row) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/students/${row.id}`);
          }}
          className="px-2.5 py-1 text-xs font-semibold text-brandBlue hover:bg-brandBlue/10 rounded-lg transition-colors"
        >
          View Profile
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* ─── Top Header Bar ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-surface-900">Student Management</h1>
            {currentBranchName && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-brandBlue border border-blue-200">
                {currentBranchName}
              </span>
            )}
          </div>
          <p className="text-xs text-surface-500 mt-0.5">
            Manage registrations, fast-track short admission entries, full academic profiles, and branch transfers
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={async () => {
              try {
                const blob = await reportsApi.exportStudentsCsv({
                  branchId: currentBranchId || branchFilter || undefined,
                  status: statusFilter || undefined,
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `students_export_${Date.now()}.csv`;
                a.click();
                URL.revokeObjectURL(url);
                toast.success('Students CSV exported successfully');
              } catch {
                toast.error('Failed to export students CSV');
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-surface-50 text-surface-700 text-xs font-semibold rounded-xl border border-surface-200 shadow-2xs transition-all"
          >
            <Download className="w-3.5 h-3.5 text-surface-500" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setImportRows([]);
              setIsImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-surface-50 text-surface-700 text-xs font-semibold rounded-xl border border-surface-200 shadow-2xs transition-all"
          >
            <Upload className="w-3.5 h-3.5 text-brandBlue" />
            <span>Import CSV</span>
          </button>

          <button
            onClick={() => setQuickAdmissionOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold rounded-xl shadow-2xs transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Fast-Track Admission</span>
          </button>

          <Link
            to="/students/new"
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Student</span>
          </Link>
        </div>
      </div>

      {/* ─── 1. Student Dashboard Metrics KPI Bar ─────────────────── */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {/* Card 1: Total Students */}
          <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-surface-400 block">Total Students</span>
              <span className="text-2xl font-black text-surface-900 mt-0.5 block">
                {metrics ? metrics.total.toLocaleString() : '—'}
              </span>
              <span className="text-[10px] text-surface-400">All registered records</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-brandBlue flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>

          {/* Card 2: Active Students */}
          <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-surface-400 block">Active Status</span>
              <span className="text-2xl font-black text-emerald-600 mt-0.5 block">
                {metrics ? metrics.active.toLocaleString() : '—'}
              </span>
              <span className="text-[10px] text-emerald-600 font-medium">Attending sessions</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          {/* Card 3: Inactive / Suspended */}
          <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-surface-400 block">Inactive / Suspended</span>
              <span className="text-2xl font-black text-amber-600 mt-0.5 block">
                {metrics ? (metrics.inactive + metrics.suspended).toLocaleString() : '—'}
              </span>
              <span className="text-[10px] text-amber-600 font-medium">Awaiting action</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>

          {/* Card 4: Completed / Alumni */}
          <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-surface-400 block">Completed</span>
              <span className="text-2xl font-black text-teal-600 mt-0.5 block">
                {metrics ? metrics.completed.toLocaleString() : '—'}
              </span>
              <span className="text-[10px] text-teal-600 font-medium">Graduated alumni</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>

          {/* Card 5: Branch Coverage */}
          <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between col-span-2 sm:col-span-4 lg:col-span-1">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-surface-400 block">Active Branches</span>
              <span className="text-2xl font-black text-indigo-600 mt-0.5 block">
                {metrics ? metrics.branchDistribution?.length || 0 : '—'}
              </span>
              <button
                onClick={() => setShowMetricsDetails(!showMetricsDetails)}
                className="text-[10px] text-brandBlue font-semibold hover:underline inline-flex items-center gap-1 mt-0.5"
              >
                {showMetricsDetails ? 'Hide Distribution' : 'View Breakdown'}
                {showMetricsDetails ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Expandable Breakdown Drawer */}
        {showMetricsDetails && metrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 bg-surface-50 border border-surface-200 rounded-2xl animate-in fade-in duration-200">
            {/* Branch Distribution */}
            <div className="bg-white p-4 rounded-xl border border-surface-200">
              <h4 className="text-xs font-bold text-surface-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-brandBlue" />
                <span>Branch-Wise Student Distribution</span>
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {metrics.branchDistribution?.map((item) => {
                  const percent = metrics.total > 0 ? Math.round((item.count / metrics.total) * 100) : 0;
                  return (
                    <div key={item.branchId} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-surface-700 truncate">{item.branchName}</span>
                        <span className="font-bold text-surface-900">{item.count} ({percent}%)</span>
                      </div>
                      <div className="w-full h-1.5 bg-surface-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brandBlue rounded-full"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Course Distribution */}
            <div className="bg-white p-4 rounded-xl border border-surface-200">
              <h4 className="text-xs font-bold text-surface-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                <span>Course & Program Distribution</span>
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {(metrics.courseDistribution || []).length === 0 ? (
                  <p className="text-xs text-surface-400 py-4 text-center">No program allocations recorded yet</p>
                ) : (
                  metrics.courseDistribution.map((item) => {
                    const percent = metrics.total > 0 ? Math.round((item.count / metrics.total) * 100) : 0;
                    return (
                      <div key={item.courseId} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-surface-700 truncate">{item.courseName}</span>
                          <span className="font-bold text-surface-900">{item.count} ({percent}%)</span>
                        </div>
                        <div className="w-full h-1.5 bg-surface-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ─── 2. Multi-Filter Toolbar ──────────────────────────────── */}
      <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter */}
          <div className="flex-1 min-w-[140px]">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-surface-400 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-brandBlue focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="registered">Registered</option>
              <option value="admitted">Admitted</option>
              <option value="enrolled">Enrolled</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="transferred">Transferred</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
              <option value="withdrawn">Withdrawn</option>
            </select>
          </div>

          {/* Branch Filter */}
          <div className="flex-1 min-w-[160px]">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-surface-400 mb-1">
              Branch Scope
            </label>
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              disabled={Boolean(currentBranchId)}
              className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-brandBlue focus:outline-none disabled:opacity-60"
            >
              <option value="">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          {/* Academic Session Filter */}
          <div className="flex-1 min-w-[150px]">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-surface-400 mb-1">
              Academic Session
            </label>
            <select
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value)}
              className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-brandBlue focus:outline-none"
            >
              <option value="">All Sessions</option>
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.isCurrent ? '(Current)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Course Filter */}
          <div className="flex-1 min-w-[160px]">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-surface-400 mb-1">
              Program / Course
            </label>
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-brandBlue focus:outline-none"
            >
              <option value="">All Programs</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          {/* Reset Filters */}
          {hasActiveFilters && (
            <div className="flex items-end">
              <button
                onClick={handleResetFilters}
                className="px-3 py-2 text-xs font-semibold text-surface-600 hover:text-rose-600 hover:bg-rose-50 border border-surface-200 rounded-xl flex items-center gap-1.5 transition-colors mt-auto"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ─── 3. Main Data Table ────────────────────────────────────── */}
      <DataTable
        columns={columns}
        data={students}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchStudents(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by student code (VAT-...), full name, mobile, email..."
        onRowClick={(row) => navigate(`/students/${row.id}`)}
      />

      <Modal isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} title="Student Import (Existing Admissions Migration)">
        <div className="space-y-4 text-xs">
          <div className="p-3 bg-surface-50 rounded-xl border border-surface-200 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-surface-800">Download Sample Import Template</p>
              <p className="text-[11px] text-surface-500">
                Includes all 13 columns: Student Name, Mobile, Email, Branch Short Code, Session Name, University, Course, Intake, Fee Version, Source, Profile Status, Paid Amount Already, Notes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const headers = [
                  'Student Name',
                  'Mobile',
                  'Email',
                  'Branch Short Code',
                  'Session Name',
                  'University Short Code',
                  'Course Short Code',
                  'Intake Name',
                  'Fee Version Name',
                  'Source',
                  'Profile Status',
                  'Paid Amount Already',
                  'Notes',
                ].join(',');
                const sample = 'Aarav Sharma,9876543210,aarav@example.com,HQ,2026-27,SU,BCA,July 2026,BCA 2026-27,Walk-In,ACTIVE,15000,Migrated admission';
                const blob = new Blob([`${headers}\n${sample}\n`], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'student_import_template.csv';
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="px-3 py-1.5 bg-white border border-surface-200 hover:bg-surface-100 rounded-lg font-semibold text-brandBlue whitespace-nowrap"
            >
              Download Template
            </button>
          </div>

          <div>
            <label className="block font-semibold text-surface-700 mb-1">Upload Completed CSV File</label>
            <input
              type="file"
              accept=".csv"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = (ev) => {
                  const text = String(ev.target?.result || '');
                  const lines = text.split(/\r?\n/).filter((l) => l.trim());
                  if (lines.length < 2) {
                    toast.error('CSV file must contain headers and at least 1 row');
                    return;
                  }
                  const headers = lines[0].split(',').map((h) => h.trim());
                  const parsed = lines.slice(1).map((line) => {
                    const vals = line.split(',').map((v) => v.trim());
                    const obj: Record<string, string> = {};
                    headers.forEach((h, i) => {
                      obj[h] = vals[i] || '';
                    });
                    return obj;
                  });
                  setImportRows(parsed);
                };
                reader.readAsText(file);
              }}
              className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brandBlue/10 file:text-brandBlue"
            />
          </div>

          {importRows.length > 0 && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800">
              <strong>{importRows.length}</strong> student row(s) ready to import (first: {importRows[0]['Student Name'] || 'N/A'} — {importRows[0]['Mobile'] || 'N/A'}).
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsImportOpen(false)}
              className="px-4 py-2 font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={importRows.length === 0 || isImporting}
              onClick={async () => {
                setIsImporting(true);
                let successCount = 0;
                for (const row of importRows) {
                  try {
                    const parts = (row['Student Name'] || 'Student').trim().split(/\s+/);
                    await studentsApi.create({
                      firstName: parts[0],
                      lastName: parts.slice(1).join(' ') || '-',
                      phone: (row['Mobile'] || '').replace(/\D/g, '').slice(0, 10),
                      email: row['Email'] || undefined,
                      branchCode: row['Branch Short Code'] || undefined,
                      sessionName: row['Session Name'] || undefined,
                      universityCode: row['University Short Code'] || undefined,
                      courseCode: row['Course Short Code'] || undefined,
                      intakeName: row['Intake Name'] || undefined,
                      feeVersionName: row['Fee Version Name'] || undefined,
                      source: row['Source'] || undefined,
                      status: (row['Profile Status'] || 'active').toLowerCase(),
                      paidAmountAlready: row['Paid Amount Already'] ? Number(row['Paid Amount Already']) : undefined,
                      notes: row['Notes'] || undefined,
                    } as any);
                    successCount++;
                  } catch {}
                }
                setIsImporting(false);
                toast.success(`Imported ${successCount} of ${importRows.length} student(s)!`);
                setIsImportOpen(false);
                fetchStudents(1);
              }}
              className="px-4 py-2 font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg disabled:opacity-50"
            >
              {isImporting ? 'Importing...' : `Import ${importRows.length || ''} Students`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};