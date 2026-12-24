import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { admissionsApi, LeadsFilterParams } from '../../api/admissions.api';
import { academicsApi } from '../../api/academics.api';
import { branchesApi } from '../../api/branches.api';
import {
  Lead,
  LeadStatus,
  Course,
  University,
  College,
  AcademicSession,
  Intake,
  AdmissionDashboardMetrics,
} from '../../types/models.types';
import { Branch, SanitizedUser } from '../../types/auth.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { useBranchStore } from '../../stores/branchStore';
import { useAuthStore } from '../../stores/authStore';
import { usersApi } from '../../api/users.api';
import { filterMasterByBranch } from '../../utils/branchScope';
import { useUIStore } from '../../stores/uiStore';
import {
  Plus,
  Users,
  LayoutGrid,
  List,
  Phone,
  Mail,
  UserCheck,
  Calendar,
  Sparkles,
  RotateCcw,
  BookOpen,
  Building,
  Clock,
  ArrowRight,
  TrendingUp,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  UserPlus,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';

export const LeadsPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentBranchId, currentBranchName, branches: storeBranches } = useBranchStore();
  const { openQuickAdmissionWithLead } = useUIStore();

  // Data & Views
  const [leads, setLeads] = useState<Lead[]>([]);
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [isLoading, setIsLoading] = useState(false);
  const [metrics, setMetrics] = useState<AdmissionDashboardMetrics | null>(null);

  // Pagination
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [sessionFilter, setSessionFilter] = useState('');

  // Dropdown reference data
  const [courses, setCourses] = useState<Course[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [intakes, setIntakes] = useState<Intake[]>([]);
  const [branchStaff, setBranchStaff] = useState<SanitizedUser[]>([]);

  const loadBranchStaff = async (bId: string) => {
    try {
      const res = await branchesApi.getBranchUsers(bId);
      const list = res.items || (Array.isArray(res) ? res : []);
      if (list.length > 0) {
        setBranchStaff(list);
        return;
      }
    } catch {}
    try {
      const uRes = await usersApi.getAll({ branchId: bId, limit: 100 } as any);
      const uList = (uRes.items || []).filter((u: any) => (u.branchId || u.branch?.id) === bId);
      if (uList.length > 0) {
        setBranchStaff(uList as any);
        return;
      }
    } catch {}
    const me = useAuthStore.getState().user as any;
    setBranchStaff(me?.id ? [{ userId: me.id, user: me } as any] : []);
  };

  // Capture Lead Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, reset, watch, setValue } = useForm<any>({
    defaultValues: {
      firstName: '',
      lastName: '',
      phone: '',
      alternatePhone: '',
      email: '',
      gender: 'male',
      dateOfBirth: '',
      city: '',
      state: 'Delhi',
      pincode: '',
      source: 'walk_in',
      priority: 'medium',
      branchId: '',
      universityId: '',
      collegeId: '',
      courseId: '',
      academicSessionId: '',
      intakeId: '',
      assignedToId: '',
      notes: '',
    },
  });

  const formValues = watch();

  // Load Reference Data
  useEffect(() => {
    branchesApi.getAll({ limit: 100, isActive: true }).then((res) => {
      const items = res.items || [];
      setBranches(items);
      if (!currentBranchId && items.length > 0) {
        setValue('branchId', items[0].id);
        loadBranchStaff(items[0].id);
      }
    }).catch(console.error);
    const branchList = branches.length > 0 ? branches : storeBranches;
    academicsApi.getCourses({ limit: 100, isActive: true }).then((res) => {
      setCourses(filterMasterByBranch(res.items || [], 'course', currentBranchId, branchList));
    }).catch(console.error);
    academicsApi.getSessions({ limit: 50 }).then((res) => {
      setSessions(filterMasterByBranch(res.items || [], 'session', currentBranchId, branchList));
    }).catch(console.error);
    academicsApi.getUniversities({ limit: 100, isActive: true }).then((res) => {
      setUniversities(filterMasterByBranch(res.items || [], 'univ', currentBranchId, branchList));
    }).catch(console.error);
  }, [currentBranchId]);

  // Fetch Dashboard Metrics (strictly scoped to currentBranchId when selected)
  const fetchMetrics = async () => {
    try {
      if (currentBranchId) {
        const res = await admissionsApi.getLeads({ branchId: currentBranchId, limit: 100 });
        let branchLeads = (res.items || []).filter((l: any) => l.branchId === currentBranchId);
        const currentUser = useAuthStore.getState().user;
        const rawRoles = (currentUser as any)?.roles || (currentUser?.role ? [currentUser.role] : []);
      const roles = rawRoles.map((r: any) => (typeof r === 'string' ? r : r?.name || r?.slug || '')).map((s: string) => s.toLowerCase());
        const counsellorOnly = roles.includes('counsellor') && !roles.some((r: string) => ['super_admin', 'superadmin', 'admin', 'branch_manager'].includes(r));
        if (counsellorOnly && currentUser?.id) {
          branchLeads = branchLeads.filter((l: any) => (l.assignedToId || l.assignedTo?.id) === currentUser.id);
        }
        const total = branchLeads.length;
        const newCount = branchLeads.filter((l: any) => (l.status || '').toLowerCase() === 'new').length;
        const counsellingCount = branchLeads.filter((l: any) => (l.status || '').toLowerCase() === 'counselling').length;
        const appCount = branchLeads.filter((l: any) => ['applied', 'under_review', 'approved', 'admitted'].includes((l.status || '').toLowerCase())).length;
        const pendingReview = branchLeads.filter((l: any) => (l.status || '').toLowerCase() === 'under_review').length;
        const admittedCount = branchLeads.filter((l: any) => ['admitted', 'enrolled'].includes((l.status || '').toLowerCase())).length;
        setMetrics({
          totalLeads: total,
          newLeads: newCount,
          inCounselling: counsellingCount,
          totalApplications: appCount,
          pendingReview,
          conversionRate: total > 0 ? Number(((admittedCount / total) * 100).toFixed(2)) : 0,
          admittedCount,
        } as any);
      } else {
        const data = await admissionsApi.getDashboardMetrics();
        setMetrics(data);
      }
    } catch (err) {
      console.warn('Could not load admissions dashboard metrics:', err);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, [currentBranchId]);

  // Sync Branch Filter
  useEffect(() => {
    if (currentBranchId) {
      setBranchFilter(currentBranchId);
      setValue('branchId', currentBranchId);
      loadBranchStaff(currentBranchId);
    }
  }, [currentBranchId]);

  // Dependent dropdowns for Create Modal
  useEffect(() => {
    if (formValues.universityId) {
      academicsApi.getColleges({ universityId: formValues.universityId, limit: 50, isActive: true })
        .then((res) => setColleges(res.items))
        .catch(() => setColleges([]));
    } else {
      setColleges([]);
    }
  }, [formValues.universityId]);

  useEffect(() => {
    if (formValues.academicSessionId) {
      academicsApi.getIntakes({ sessionId: formValues.academicSessionId, limit: 50 })
        .then((res) => setIntakes(res.items))
        .catch(() => setIntakes([]));
    } else {
      setIntakes([]);
    }
  }, [formValues.academicSessionId]);

  useEffect(() => {
    if (formValues.branchId && formValues.branchId !== currentBranchId) {
      loadBranchStaff(formValues.branchId);
    }
  }, [formValues.branchId]);

  // Fetch Leads List
  const fetchLeads = async (page = 1) => {
    setIsLoading(true);
    try {
      const effectiveBranchId = currentBranchId || branchFilter || undefined;
      const res = await admissionsApi.getLeads({
        page,
        limit: viewMode === 'kanban' ? 60 : pagination.limit,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        source: sourceFilter || undefined,
        branchId: effectiveBranchId,
        courseId: courseFilter || undefined,
        academicSessionId: sessionFilter || undefined,
      });
      const currentUser = useAuthStore.getState().user;
      const rawRoles = (currentUser as any)?.roles || (currentUser?.role ? [currentUser.role] : []);
      const roles = rawRoles.map((r: any) => (typeof r === 'string' ? r : r?.name || r?.slug || '')).map((s: string) => s.toLowerCase());
      const counsellorOnly = roles.includes('counsellor') && !roles.some((r: string) => ['super_admin', 'superadmin', 'admin', 'branch_manager'].includes(r));
      const finalItems = counsellorOnly && currentUser?.id
        ? (res.items || []).filter((l: any) => (l.assignedToId || l.assignedTo?.id) === currentUser.id)
        : (res.items || []);
      setLeads(finalItems);
      setPagination(res.pagination);
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, statusFilter, priorityFilter, sourceFilter, branchFilter, courseFilter, sessionFilter, currentBranchId, viewMode]);

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setSourceFilter('');
    setBranchFilter(currentBranchId || '');
    setCourseFilter('');
    setSessionFilter('');
  };

  const hasActiveFilters = Boolean(
    search || statusFilter || priorityFilter || sourceFilter || (branchFilter && branchFilter !== currentBranchId) || courseFilter || sessionFilter
  );

  // Create Lead
  const onAddLead = async (data: any) => {
    if (!data.phone?.trim() || !/^\d{10}$/.test(data.phone.trim())) {
      toast.error('Valid 10-digit mobile number is required');
      return;
    }
    if (data.alternatePhone?.trim() && !/^\d{10}$/.test(data.alternatePhone.trim())) {
      toast.error('Alternate phone must be a valid 10-digit number');
      return;
    }
    if (data.pincode?.trim() && !/^\d{6}$/.test(data.pincode.trim())) {
      toast.error('Pincode must be a valid 6-digit number');
      return;
    }
    if (data.assignedToId) {
      const targetStaff = (Array.isArray(branchStaff) ? branchStaff : []).find(
        (s: any) => (s.userId || s.user?.id || s.id) === data.assignedToId,
      ) as any;
      const u = targetStaff?.user || targetStaff;
      let dailyLimit = 10;
      const match = (u?.notes || '').match(/\[EXPERTISE:(.*?)\]/);
      if (match) {
        try {
          dailyLimit = Number(JSON.parse(match[1]).dailyLimit) || 10;
        } catch {}
      }
      const todayStr = new Date().toISOString().split('T')[0];
      const todayCount = leads.filter(
        (l: any) => l.assignedToId === data.assignedToId && String(l.createdAt || '').startsWith(todayStr),
      ).length;
      if (todayCount >= dailyLimit) {
        toast.error(`Selected counsellor has reached their daily enquiry limit (${todayCount}/${dailyLimit})`);
        return;
      }
    }
    setIsSubmitting(true);
    try {
      const payload: any = {
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        phone: data.phone.trim(),
        alternatePhone: data.alternatePhone?.trim() || null,
        email: data.email?.trim() || null,
        gender: data.gender || null,
        dateOfBirth: data.dateOfBirth || null,
        city: data.city?.trim() || null,
        state: data.state?.trim() || null,
        pincode: data.pincode?.trim() || null,
        source: data.source || 'walk_in',
        priority: data.priority || 'medium',
        branchId: data.branchId || currentBranchId || branches[0]?.id,
        universityId: data.universityId || null,
        collegeId: data.collegeId || null,
        courseId: data.courseId || null,
        academicSessionId: data.academicSessionId || null,
        intakeId: data.intakeId || null,
        assignedToId: (() => {
          if (data.assignedToId) return data.assignedToId;
          if (!data.courseId) return null;
          const map = (() => {
            try { return JSON.parse(localStorage.getItem('vats_counsellor_expertise') || '{}'); } catch { return {}; }
          })();
          const todayStr = new Date().toISOString().split('T')[0];
          const match = (Array.isArray(branchStaff) ? branchStaff : []).find((s: any) => {
            const u = s.user || s;
            if (u.role?.slug && u.role.slug !== 'counsellor') return false;
            const uid = s.userId || u.id;
            const saved = map[uid] || (u.email ? map[String(u.email).toLowerCase()] : null);
            const courses: string[] = saved?.courses || [];
            const limit = Number(saved?.dailyLimit) || 10;
            const count = leads.filter((l: any) => l.assignedToId === uid && String(l.createdAt || '').startsWith(todayStr)).length;
            return courses.includes(data.courseId) && count < limit;
          }) as any;
          return match ? (match.userId || match.user?.id || match.id) : null;
        })(),
        notes: data.notes?.trim() || null,
      };

      const created = await admissionsApi.createLead(payload);
      toast.success(`Enquiry captured successfully for ${created.firstName} ${created.lastName} (${created.leadNo || (created as any).leadCode})`);
      setIsModalOpen(false);
      reset();
      fetchLeads(1);
      fetchMetrics();
    } catch (err: any) {
      toast.error(extractApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: Column<Lead>[] = [
    {
      header: 'Enquiry Code',
      accessorKey: 'leadNo',
      cell: (row) => (
        <span className="font-mono font-bold text-brandBlue hover:underline cursor-pointer">
          {row.leadNo || row.leadCode}
        </span>
      ),
    },
    {
      header: 'Prospective Student',
      cell: (row) => (
        <div>
          <span className="font-semibold text-surface-900 block">
            {row.firstName} {row.lastName}
          </span>
          <span className="text-[11px] text-surface-400 block capitalize">
            Source: {row.source ? row.source.replace(/_/g, ' ') : 'Other'}
          </span>
        </div>
      ),
    },
    {
      header: 'Contact Details',
      cell: (row) => (
        <div className="space-y-0.5 text-xs">
          <div className="flex items-center gap-1.5 text-surface-700">
            <Phone className="w-3 h-3 text-surface-400 shrink-0" />
            <span>{row.phone}</span>
          </div>
          {row.email && (
            <div className="flex items-center gap-1.5 text-surface-500">
              <Mail className="w-3 h-3 text-surface-400 shrink-0" />
              <span className="truncate max-w-[140px]">{row.email}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Interested Course',
      cell: (row) => (
        <div className="text-xs">
          <span className="font-medium text-surface-800 block truncate max-w-[170px]">
            {row.course?.name || row.interestedCourse?.name || 'Inquiry Only'}
          </span>
          {row.academicSession?.name && (
            <span className="text-[10px] text-surface-400 block">{row.academicSession.name}</span>
          )}
        </div>
      ),
    },
    {
      header: 'Assigned Counsellor',
      cell: (row) => {
        const staff = row.assignedTo || row.assignedCounsellor;
        return staff ? (
          <div className="flex items-center gap-1.5 text-xs text-surface-700">
            <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate max-w-[120px]">
              {staff.firstName} {staff.lastName}
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-amber-600 font-medium px-2 py-0.5 bg-amber-50 rounded border border-amber-200">
            Unassigned
          </span>
        );
      },
    },
    {
      header: 'Priority',
      cell: (row) => {
        const p = (row.priority || 'medium').toLowerCase();
        const colors =
          p === 'urgent'
            ? 'bg-rose-50 text-rose-700 border-rose-200'
            : p === 'high'
            ? 'bg-amber-50 text-amber-700 border-amber-200'
            : p === 'low'
            ? 'bg-surface-100 text-surface-600 border-surface-200'
            : 'bg-blue-50 text-brandBlue border-blue-200';
        return (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${colors}`}>
            {p}
          </span>
        );
      },
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Enquiry Date',
      cell: (row) => (
        <span className="text-xs text-surface-500 font-mono">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      header: 'Action',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          {row.status !== 'admitted' && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                openQuickAdmissionWithLead(row);
              }}
              className="px-2 py-1 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
              title="1-Click Convert Lead to Student Admission"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Admit</span>
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/crm/leads/${row.id}`);
            }}
            className="px-2.5 py-1 text-xs font-semibold text-brandBlue hover:bg-brandBlue/10 rounded-lg transition-colors flex items-center gap-1"
          >
            <span>Lead 360</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      ),
    },
  ];

  const kanbanStages: string[] = [
    'new',
    'assigned',
    'contacted',
    'counselling_scheduled',
    'counselled',
    'application_created',
    'admitted',
    'lost',
  ];

  return (
    <div className="space-y-6">
      {/* ─── Top Header ────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-surface-900">Admission CRM — Enquiries Pipeline</h1>
            {currentBranchName && (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-brandBlue border border-blue-200">
                {currentBranchName}
              </span>
            )}
          </div>
          <p className="text-xs text-surface-500 mt-0.5">
            Capture prospective student enquiries, assign counsellors, schedule follow-ups, and convert to admissions
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* View switcher */}
          <div className="flex bg-surface-100 p-1 rounded-xl border border-surface-200">
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'table' ? 'bg-white text-surface-900 shadow-2xs' : 'text-surface-600 hover:text-surface-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                viewMode === 'kanban' ? 'bg-white text-surface-900 shadow-2xs' : 'text-surface-600 hover:text-surface-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Capture Enquiry</span>
          </button>
        </div>
      </div>

      {/* ─── 1. CRM Dashboard Metrics KPI Bar ─────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Enquiries */}
        <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-surface-400 block">Total Enquiries</span>
            <span className="text-xl font-black text-surface-900 mt-0.5 block">
              {metrics ? (metrics.totalLeads ?? 0).toLocaleString() : '—'}
            </span>
            <span className="text-[10px] text-surface-400">Captured in pipeline</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-brandBlue flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
        </div>

        {/* New Enquiries */}
        <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-surface-400 block">New Enquiries</span>
            <span className="text-xl font-black text-sky-600 mt-0.5 block">
              {metrics ? (metrics.newLeads ?? 0).toLocaleString() : '—'}
            </span>
            <span className="text-[10px] text-sky-600 font-medium">Awaiting contact</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
        </div>

        {/* Counselled / Follow-ups */}
        <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-surface-400 block">In Counselling</span>
            <span className="text-xl font-black text-purple-600 mt-0.5 block">
              {metrics ? (metrics.counselledLeads ?? 0).toLocaleString() : '—'}
            </span>
            <span className="text-[10px] text-purple-600 font-medium">Active guidance</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
        </div>

        {/* Applications Created */}
        <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-surface-400 block">Applications</span>
            <span className="text-xl font-black text-indigo-600 mt-0.5 block">
              {metrics ? (metrics.totalApplications ?? 0).toLocaleString() : '—'}
            </span>
            <span className="text-[10px] text-indigo-600 font-medium">Forms submitted</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-4 h-4" />
          </div>
        </div>

        {/* Pending Review */}
        <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-surface-400 block">Pending Review</span>
            <span className="text-xl font-black text-amber-600 mt-0.5 block">
              {metrics ? (metrics.pendingReviewApplications ?? 0).toLocaleString() : '—'}
            </span>
            <span className="text-[10px] text-amber-600 font-medium">Verification queue</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-surface-400 block">Conversion Rate</span>
            <span className="text-xl font-black text-emerald-600 mt-0.5 block">
              {metrics ? `${metrics.conversionRate}%` : '—'}
            </span>
            <span className="text-[10px] text-emerald-600 font-medium">
              {metrics ? `${metrics.convertedStudents} admitted` : 'Enquiry to student'}
            </span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* ─── 2. Multi-Filter Toolbar ──────────────────────────────── */}
      <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Status Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-surface-400 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-brandBlue focus:outline-none capitalize"
            >
              <option value="">All Statuses</option>
              {kanbanStages.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-surface-400 mb-1">
              Priority
            </label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-brandBlue focus:outline-none capitalize"
            >
              <option value="">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Source Filter */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-surface-400 mb-1">
              Lead Source
            </label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full text-xs bg-surface-50 border border-surface-200 rounded-xl px-3 py-2 focus:ring-1 focus:ring-brandBlue focus:outline-none capitalize"
            >
              <option value="">All Sources</option>
              <option value="website">Website</option>
              <option value="walk_in">Walk-In</option>
              <option value="referral">Referral</option>
              <option value="call">Phone Call</option>
              <option value="social_media">Social Media</option>
              <option value="campaign">Campaign</option>
              <option value="education_fair">Education Fair</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Branch Filter */}
          <div>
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

          {/* Course Filter */}
          <div>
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
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Filters */}
          <div className="flex items-end">
            {hasActiveFilters ? (
              <button
                onClick={handleResetFilters}
                className="w-full px-3 py-2 text-xs font-semibold text-surface-600 hover:text-rose-600 hover:bg-rose-50 border border-surface-200 rounded-xl flex items-center justify-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Filters</span>
              </button>
            ) : (
              <div className="text-[11px] text-surface-400 py-2">No active filters</div>
            )}
          </div>
        </div>
      </div>

      {/* ─── 3. Main Views: Table vs Kanban ───────────────────────── */}
      {viewMode === 'table' ? (
        <DataTable
          columns={columns}
          data={leads}
          pagination={pagination}
          isLoading={isLoading}
          onPageChange={(p) => fetchLeads(p)}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search enquiries by code, student name, mobile, email..."
          onRowClick={(row) => navigate(`/crm/leads/${row.id}`)}
        />
      ) : (
        /* Kanban Pipeline Board */
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-8 gap-3 overflow-x-auto pb-4">
          {kanbanStages.map((stage) => {
            const stageLeads = leads.filter((l) => (l.status || '').toLowerCase() === stage.toLowerCase());
            return (
              <div
                key={stage}
                className="bg-surface-50 rounded-2xl p-3 border border-surface-200 flex flex-col min-w-[210px] space-y-2"
              >
                <div className="flex items-center justify-between pb-2 border-b border-surface-200">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-surface-700 capitalize">
                    {stage.replace(/_/g, ' ')}
                  </span>
                  <span className="w-5 h-5 rounded-full bg-white border border-surface-200 flex items-center justify-center text-[10px] font-bold text-surface-700">
                    {stageLeads.length}
                  </span>
                </div>

                <div className="space-y-2 flex-1 overflow-y-auto max-h-[calc(100vh-320px)] pr-0.5">
                  {stageLeads.length === 0 ? (
                    <div className="p-4 text-center text-[10px] text-surface-400 italic">No enquiries</div>
                  ) : (
                    stageLeads.map((lead) => (
                      <div
                        key={lead.id}
                        onClick={() => navigate(`/crm/leads/${lead.id}`)}
                        className="p-3 bg-white rounded-xl border border-surface-200 shadow-2xs hover:shadow-sm cursor-pointer transition-all space-y-1.5"
                      >
                        <div className="flex justify-between items-start">
                          <span className="font-mono text-[10px] font-bold text-brandBlue">
                            {lead.leadNo || lead.leadCode}
                          </span>
                          <span className="text-[10px] text-surface-400">{formatDate(lead.createdAt)}</span>
                        </div>
                        <h4 className="text-xs font-semibold text-surface-900 leading-tight">
                          {lead.firstName} {lead.lastName}
                        </h4>
                        <p className="text-[11px] text-surface-500 truncate">
                          {lead.course?.name || lead.interestedCourse?.name || lead.phone}
                        </p>
                        {lead.assignedTo && (
                          <div className="pt-1 border-t border-surface-100 text-[10px] text-surface-600 flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-emerald-600" />
                            <span className="truncate">{lead.assignedTo.firstName}</span>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── 4. Capture Lead Modal ─────────────────────────────────── */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Capture New Admission Enquiry">
        <form onSubmit={handleSubmit(onAddLead)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                First Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                {...register('firstName', { required: true })}
                placeholder="Candidate First Name"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Last Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                {...register('lastName', { required: true })}
                placeholder="Candidate Last Name"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Mobile Phone <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                {...register('phone', {
                  required: true,
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                  },
                })}
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Alternate Phone</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                {...register('alternatePhone', {
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                  },
                })}
                placeholder="10-digit alternate number"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Email Address</label>
              <input
                type="email"
                {...register('email')}
                placeholder="candidate@example.com"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Gender</label>
              <select
                {...register('gender')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Date of Birth</label>
              <input
                type="date"
                {...register('dateOfBirth')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">City</label>
              <input
                type="text"
                {...register('city')}
                placeholder="New Delhi"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">State</label>
              <input
                type="text"
                {...register('state')}
                placeholder="Delhi"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">PIN Code</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                {...register('pincode', {
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
                  },
                })}
                placeholder="110001"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Lead Source <span className="text-rose-500">*</span>
              </label>
              <select
                {...register('source', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none capitalize"
              >
                <option value="walk_in">Walk-in Inquiry</option>
                <option value="website">Website Form</option>
                <option value="referral">Student Referral</option>
                <option value="call">Phone Call</option>
                <option value="social_media">Social Media</option>
                <option value="campaign">Marketing Campaign</option>
                <option value="education_fair">Education Fair</option>
                <option value="other">Other Source</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Priority
              </label>
              <select
                {...register('priority')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none capitalize"
              >
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Enrolling Branch <span className="text-rose-500">*</span>
              </label>
              <select
                {...register('branchId', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                {(() => {
                  const u = useAuthStore.getState().user as any;
                  const fallbackBranch = u?.branchId ? [{ id: u.branchId, name: u.branch?.name || 'Assigned Branch', code: u.branch?.code || 'BR' }] : [];
                  const list = branches.length > 0 ? branches : (storeBranches.length > 0 ? storeBranches : fallbackBranch);
                  return list.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ));
                })()}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Interested Program / Course</label>
              <select
                {...register('courseId')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Select Course (Optional)</option>
                {filterMasterByBranch(courses, 'course', watch('branchId') || currentBranchId, branches.length > 0 ? branches : storeBranches).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Academic Session</label>
              <select
                {...register('academicSessionId')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Select Academic Session (Optional)</option>
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.isCurrent ? '(Current)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Assign Counsellor</label>
              <select
                {...register('assignedToId')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Leave Unassigned (Queue)</option>
                {(Array.isArray(branchStaff) ? branchStaff : [])
                  .filter((s: any) => {
                    const u = s.user || s;
                    return !u.role?.slug || u.role.slug === 'counsellor';
                  })
                  .map((s: any) => {
                    const u = s.user || s;
                    const uid = s.userId || u.id;
                    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || 'Staff';
                    const roleLabel = u.role?.name ? ` [${u.role.name}]` : '';
                    let expertiseCourses: string[] = [];
                    let dailyLimit = 10;
                    try {
                      const map = JSON.parse(localStorage.getItem('vats_counsellor_expertise') || '{}');
                      const saved = map[uid] || (u.email ? map[String(u.email).toLowerCase()] : null);
                      if (saved) {
                        expertiseCourses = saved.courses || [];
                        dailyLimit = Number(saved.dailyLimit) || 10;
                      }
                    } catch {}
                    const match = (u.notes || '').match(/\[EXPERTISE:(.*?)\]/);
                    if (match && expertiseCourses.length === 0) {
                      try {
                        const parsed = JSON.parse(match[1]);
                        expertiseCourses = parsed.courses || [];
                        dailyLimit = Number(parsed.dailyLimit) || 10;
                      } catch {}
                    }
                    const todayStr = new Date().toISOString().split('T')[0];
                    const todayCount = leads.filter(
                      (l: any) => l.assignedToId === uid && String(l.createdAt || '').startsWith(todayStr),
                    ).length;
                    const selectedCourse = watch('courseId');
                    const isRecommended = Boolean(selectedCourse && expertiseCourses.includes(selectedCourse));
                    const isFull = todayCount >= dailyLimit;
                    return { uid, fullName, roleLabel, email: u.email, isRecommended, isFull, todayCount, dailyLimit, expertiseCourses, selectedCourse };
                  })
                  .filter((c) => !c.selectedCourse || c.expertiseCourses.includes(c.selectedCourse))
                  .sort((a, b) => Number(b.isRecommended) - Number(a.isRecommended))
                  .map((c) => (
                    <option key={c.uid} value={c.uid} disabled={c.isFull}>
                      {c.isRecommended ? '⭐ Recommended: ' : ''}
                      {c.fullName}{c.roleLabel} {c.isFull ? `(Full ${c.todayCount}/${c.dailyLimit} Today)` : `(${c.todayCount}/${c.dailyLimit} Today)`}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Initial Discussion Notes</label>
              <input
                type="text"
                {...register('notes')}
                placeholder="Initial student aspirations, inquiries..."
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-surface-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? 'Capturing...' : 'Capture Enquiry'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};