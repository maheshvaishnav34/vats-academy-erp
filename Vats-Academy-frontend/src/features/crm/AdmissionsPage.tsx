import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { admissionsApi } from '../../api/admissions.api';
import { academicsApi } from '../../api/academics.api';
import { branchesApi } from '../../api/branches.api';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { Admission, Course, Intake, ApplicationDocument } from '../../types/models.types';
import { Branch } from '../../types/auth.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { useBranchStore } from '../../stores/branchStore';
import { useAuthStore } from '../../stores/authStore';
import { filterMasterByBranch } from '../../utils/branchScope';
import { useUIStore } from '../../stores/uiStore';
import {
  Plus,
  FileCheck2,
  Check,
  X,
  UserPlus,
  ArrowRight,
  Zap,
  Filter,
  Search,
  CheckCircle,
  AlertTriangle,
  FolderOpen,
  FileText,
  Upload,
  Trash2,
  ShieldCheck,
  Building,
  GraduationCap,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { useForm } from 'react-hook-form';

export const AdmissionsPage: React.FC = () => {
  const { currentBranchId, branches: storeBranches } = useBranchStore();
  const { setQuickAdmissionOpen } = useUIStore();
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [intakes, setIntakes] = useState<Intake[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  // Filter toolbar state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedBranch, setSelectedBranch] = useState(currentBranchId || '');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<Admission | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Admission | null>(null);
  const [convertTarget, setConvertTarget] = useState<Admission | null>(null);
  const [documentsTarget, setDocumentsTarget] = useState<Admission | null>(null);

  // Application Documents inside documentsTarget
  const [appDocuments, setAppDocuments] = useState<ApplicationDocument[]>([]);
  const [isDocsLoading, setIsDocsLoading] = useState(false);
  const [isAddDocOpen, setIsAddDocOpen] = useState(false);
  const [rejectDocTarget, setRejectDocTarget] = useState<ApplicationDocument | null>(null);

  // Forms
  const { register: regCreate, handleSubmit: handleCreateSubmit, reset: resetCreate, watch: watchCreate } = useForm<{
    branchId: string;
    courseId: string;
    intakeId?: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
    dateOfBirth?: string;
    gender?: string;
    notes?: string;
  }>();

  const { register: regReview, handleSubmit: handleReviewSubmit, watch: watchReview, reset: resetReview } = useForm<{
    status: 'approved' | 'rejected' | 'documents_pending' | 'under_review';
    rejectionReason?: string;
    notes?: string;
  }>({
    defaultValues: { status: 'approved' },
  });

  const { register: regConfirm, handleSubmit: handleConfirmSubmit, reset: resetConfirm } = useForm<{
    notes?: string;
  }>();

  const { register: regConvert, handleSubmit: handleConvertSubmit, reset: resetConvert } = useForm<{
    bloodGroup?: string;
    category?: string;
    addressLine1?: string;
    city?: string;
    state?: string;
    pincode?: string;
    notes?: string;
  }>();

  const { register: regAddDoc, handleSubmit: handleAddDocSubmit, reset: resetAddDoc } = useForm<{
    name: string;
    type: string;
    filePath: string;
  }>({
    defaultValues: { type: '10th_marksheet' },
  });

  const { register: regRejectDoc, handleSubmit: handleRejectDocSubmit, reset: resetRejectDoc } = useForm<{
    rejectionReason: string;
  }>();

  const currentReviewStatus = watchReview('status');

  const fetchAdmissions = async (page = 1) => {
    setIsLoading(true);
    try {
      const res = await admissionsApi.getAdmissions({
        page,
        limit: pagination.limit,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        branchId: selectedBranch || undefined,
        courseId: selectedCourse || undefined,
      });
      const currentUser = useAuthStore.getState().user;
      const rawRoles = (currentUser as any)?.roles || (currentUser?.role ? [currentUser.role] : []);
      const roles = rawRoles.map((r: any) => (typeof r === 'string' ? r : r?.name || r?.slug || '')).map((s: string) => s.toLowerCase());
      const counsellorOnly = roles.includes('counsellor') && !roles.some((r: string) => ['super_admin', 'superadmin', 'admin', 'branch_manager'].includes(r));
      const finalItems = counsellorOnly && currentUser?.id
        ? (res.items || []).filter((a: any) => (a.lead?.assignedToId || a.assignedToId) === currentUser.id)
        : (res.items || []);
      setAdmissions(finalItems);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmissions(1);
  }, [search, statusFilter, selectedBranch, selectedCourse, currentBranchId]);

  useEffect(() => {
    const branchList = branches.length > 0 ? branches : storeBranches;
    academicsApi.getCourses({ limit: 100 }).then((res) => {
      setCourses(filterMasterByBranch(res.items || [], 'course', currentBranchId, branchList));
    }).catch(() => {});
    academicsApi.getIntakes({ limit: 100 }).then((res) => {
      setIntakes(filterMasterByBranch(res.items || [], 'intake', currentBranchId, branchList));
    }).catch(() => {});
    branchesApi.getAll({ limit: 100 }).then((res) => setBranches(res.items || [])).catch(() => {});
  }, [currentBranchId]);

  /* ─── Documents Fetching ────────────────────────────────────── */
  const loadDocuments = async (admissionId: string) => {
    setIsDocsLoading(true);
    try {
      const docs = await admissionsApi.getApplicationDocuments(admissionId);
      setAppDocuments(docs || []);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setIsDocsLoading(false);
    }
  };

  const openDocumentsModal = (admission: Admission) => {
    setDocumentsTarget(admission);
    loadDocuments(admission.id);
  };

  /* ─── Handlers ─────────────────────────────────────────────── */
  const onCreateApplication = async (data: {
    branchId: string;
    courseId: string;
    intakeId?: string;
    firstName: string;
    lastName: string;
    phone: string;
    email?: string;
    dateOfBirth?: string;
    gender?: string;
    notes?: string;
  }) => {
    try {
      const app = await admissionsApi.createAdmission({
        branchId: data.branchId || currentBranchId || branches[0]?.id,
        courseId: data.courseId,
        intakeId: data.intakeId || undefined,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        email: data.email || undefined,
        dateOfBirth: data.dateOfBirth || undefined,
        gender: data.gender || undefined,
        notes: data.notes || undefined,
      });
      toast.success(`Application ${app.applicationNo || app.applicationCode || ''} submitted successfully`);
      setIsCreateOpen(false);
      resetCreate();
      fetchAdmissions(1);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onReviewApplication = async (data: {
    status: 'approved' | 'rejected' | 'documents_pending' | 'under_review';
    rejectionReason?: string;
    notes?: string;
  }) => {
    if (!reviewTarget) return;
    try {
      if (data.status === 'rejected' && (!data.rejectionReason || !data.rejectionReason.trim())) {
        toast.error('Rejection reason is mandatory when rejecting an application');
        return;
      }
      await admissionsApi.reviewAdmission(reviewTarget.id, {
        status: data.status,
        rejectionReason: data.rejectionReason || undefined,
        notes: data.notes || undefined,
      });
      toast.success(`Application marked as ${data.status.replace('_', ' ').toUpperCase()}`);
      setReviewTarget(null);
      resetReview();
      fetchAdmissions(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onConfirmAdmission = async (data: { notes?: string }) => {
    if (!confirmTarget) return;
    try {
      const confirmed = await admissionsApi.confirmAdmission(confirmTarget.id, {
        notes: data.notes || 'Admission confirmed',
      });
      toast.success(`Admission confirmed! Generated ID: ${confirmed.admissionNo || 'CONFIRMED'}`);
      setConfirmTarget(null);
      resetConfirm();
      fetchAdmissions(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onConvertToStudent = async (data: {
    bloodGroup?: string;
    category?: string;
    addressLine1?: string;
    city?: string;
    state?: string;
    pincode?: string;
    notes?: string;
  }) => {
    if (!convertTarget) return;
    try {
      const student = await admissionsApi.convertToStudent(convertTarget.id, {
        bloodGroup: data.bloodGroup || undefined,
        category: data.category || undefined,
        addressLine1: data.addressLine1 || undefined,
        city: data.city || undefined,
        state: data.state || undefined,
        pincode: data.pincode || undefined,
        notes: data.notes || undefined,
      });
      toast.success(`Candidate successfully enrolled! Student Code: ${student.studentCode}`);
      setConvertTarget(null);
      resetConvert();
      fetchAdmissions(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onAddDocument = async (data: { name: string; type: string; filePath: string }) => {
    if (!documentsTarget) return;
    try {
      await admissionsApi.addApplicationDocument(documentsTarget.id, {
        name: data.name,
        type: data.type,
        filePath: data.filePath,
        mimeType: 'application/pdf',
        size: 1024 * 250, // default placeholder size
      });
      toast.success('Document attached to application');
      setIsAddDocOpen(false);
      resetAddDoc();
      loadDocuments(documentsTarget.id);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onVerifyDocument = async (docId: string) => {
    if (!documentsTarget) return;
    try {
      await admissionsApi.verifyApplicationDocument(documentsTarget.id, docId, {
        status: 'verified',
      });
      toast.success('Document marked as verified');
      loadDocuments(documentsTarget.id);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onRejectDocumentSubmit = async (data: { rejectionReason: string }) => {
    if (!documentsTarget || !rejectDocTarget) return;
    try {
      await admissionsApi.verifyApplicationDocument(documentsTarget.id, rejectDocTarget.id, {
        status: 'rejected',
        rejectionReason: data.rejectionReason,
      });
      toast.success('Document marked as rejected');
      setRejectDocTarget(null);
      resetRejectDoc();
      loadDocuments(documentsTarget.id);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onDeleteDocument = async (docId: string) => {
    if (!documentsTarget) return;
    if (!window.confirm('Are you sure you want to delete this document from the application?')) return;
    try {
      await admissionsApi.deleteApplicationDocument(documentsTarget.id, docId);
      toast.success('Document removed');
      loadDocuments(documentsTarget.id);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  /* ─── Table Columns ────────────────────────────────────────── */
  const columns: Column<Admission>[] = [
    {
      header: 'Application & Admission',
      cell: (row) => (
        <div>
          <span className="font-mono font-bold text-brandBlue block text-xs">
            {row.applicationNo || row.applicationCode || 'APP'}
          </span>
          {row.admissionNo && (
            <span className="font-mono text-[11px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 mt-0.5 inline-block">
              {row.admissionNo}
            </span>
          )}
          {row.lead && (
            <span className="text-[10px] text-surface-400 block mt-0.5">
              From Enquiry: {(row.lead as any).leadNo || (row.lead as any).leadCode || 'LEAD'}
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Applicant / Contact',
      cell: (row) => (
        <div>
          <span className="font-bold text-surface-900 block text-xs">
            {(row as any).firstName} {(row as any).lastName}
          </span>
          <span className="text-[11px] text-surface-600 block">{(row as any).phone}</span>
          {(row as any).email && (
            <span className="text-[10px] text-surface-400 block truncate max-w-[140px]">{(row as any).email}</span>
          )}
        </div>
      ),
    },
    {
      header: 'Program & Intake',
      cell: (row) => (
        <div>
          <span className="font-semibold text-brandBlue block text-xs">{row.course?.name || '—'}</span>
          <span className="block text-[11px] text-surface-500">
            Intake: {row.intake?.name || 'Standard'} • {row.branch?.name || 'Branch'}
          </span>
        </div>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Created On',
      cell: (row) => (
        <div>
          <span className="text-surface-700 text-xs block">{formatDate(row.createdAt)}</span>
          <span className="text-[10px] text-surface-400">
            {row.approvedAt ? `Approved: ${formatDate(row.approvedAt)}` : 'Pending Review'}
          </span>
        </div>
      ),
    },
    {
      header: 'Lifecycle Actions',
      cell: (row) => {
        const s = (row.status || '').toLowerCase();
        return (
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Documents Button */}
            <button
              onClick={() => openDocumentsModal(row)}
              className="px-2 py-1 bg-surface-100 hover:bg-surface-200 text-surface-700 text-[11px] font-semibold rounded-lg flex items-center gap-1"
              title="View & manage application documents"
            >
              <FolderOpen className="w-3 h-3 text-surface-500" />
              <span>Docs</span>
            </button>

            {/* Stage 1: Review */}
            {(s === 'submitted' || s === 'under_review' || s === 'documents_pending') && (
              <button
                onClick={() => {
                  setReviewTarget(row);
                  resetReview({ status: 'approved' });
                }}
                className="px-2.5 py-1 bg-brandBlue hover:bg-brandBlueHover text-white text-[11px] font-semibold rounded-lg shadow-2xs"
              >
                Review
              </button>
            )}

            {/* Stage 2: Confirm */}
            {s === 'approved' && (
              <button
                onClick={() => {
                  setConfirmTarget(row);
                  resetConfirm();
                }}
                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-semibold rounded-lg shadow-2xs"
              >
                Confirm
              </button>
            )}

            {/* Stage 3: Convert to Official Student */}
            {s === 'confirmed' && (
              <button
                onClick={() => {
                  setConvertTarget(row);
                  resetConvert();
                }}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded-lg shadow-2xs flex items-center gap-1"
              >
                <UserPlus className="w-3 h-3" />
                <span>Enroll</span>
              </button>
            )}

            {/* Enrolled View */}
            {s === 'converted' && (
              <span className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
                <Check className="w-3 h-3" />
                <span>{row.student ? (row.student as any).studentCode : 'Enrolled'}</span>
              </span>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* ─── Top Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Admission Applications & Enrolment</h1>
          <p className="text-xs text-surface-500 mt-0.5">
            Process candidate applications, document packages, review approval, confirm admissions, and convert to students
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setQuickAdmissionOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-400 hover:bg-amber-500 text-brandDark text-xs font-bold rounded-xl shadow-2xs transition-all cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-brandDark" />
            <span>+ Quick Admission</span>
          </button>

          <button
            onClick={() => {
              setIsCreateOpen(true);
              resetCreate();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>New Application</span>
          </button>
        </div>
      </div>

      {/* ─── Filter Toolbar ─────────────────────────────────────── */}
      <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs space-y-3">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {[
            { label: 'All Applications', value: '' },
            { label: 'Submitted', value: 'submitted' },
            { label: 'Under Review', value: 'under_review' },
            { label: 'Docs Pending', value: 'documents_pending' },
            { label: 'Approved', value: 'approved' },
            { label: 'Confirmed', value: 'confirmed' },
            { label: 'Enrolled', value: 'converted' },
            { label: 'Rejected', value: 'rejected' },
          ].map((t) => (
            <button
              key={t.value}
              onClick={() => setStatusFilter(t.value)}
              className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition-all ${
                statusFilter === t.value
                  ? 'bg-brandBlue text-white shadow-2xs'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Dropdowns & Reset */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-surface-100 text-xs">
          <div className="flex items-center gap-1.5 text-surface-500">
            <Filter className="w-3.5 h-3.5" />
            <span className="font-medium">Filter By:</span>
          </div>

          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="px-2.5 py-1.5 bg-surface-50 border border-surface-200 rounded-lg text-surface-700 focus:outline-none focus:ring-1 focus:ring-brandBlue"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>

          <select
            value={selectedCourse}
            onChange={(e) => setSelectedCourse(e.target.value)}
            className="px-2.5 py-1.5 bg-surface-50 border border-surface-200 rounded-lg text-surface-700 focus:outline-none focus:ring-1 focus:ring-brandBlue"
          >
            <option value="">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>

          {(selectedBranch || selectedCourse || statusFilter || search) && (
            <button
              onClick={() => {
                setSelectedBranch('');
                setSelectedCourse('');
                setStatusFilter('');
                setSearch('');
              }}
              className="text-rose-600 hover:underline font-semibold ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* ─── Applications Data Table ───────────────────────────── */}
      <DataTable
        columns={columns}
        data={admissions}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchAdmissions(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search application code (APP-...), admission ID, or student name..."
      />

      {/* ─── 1. Create Application Modal ───────────────────────── */}
      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Submit New Admission Application">
        <form onSubmit={handleCreateSubmit(onCreateApplication)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">First Name *</label>
              <input
                type="text"
                {...regCreate('firstName', { required: true })}
                placeholder="e.g. Rahul"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Last Name *</label>
              <input
                type="text"
                {...regCreate('lastName', { required: true })}
                placeholder="e.g. Sharma"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                onInput={(e) => {
                  e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '').slice(0, 10);
                }}
                {...regCreate('phone', {
                  required: 'Phone number is required',
                  pattern: { value: /^\d{10}$/, message: 'Enter valid 10-digit mobile number' },
                })}
                placeholder="e.g. 9876543210"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Email Address</label>
              <input
                type="email"
                {...regCreate('email')}
                placeholder="e.g. rahul@example.com"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Branch *</label>
              <select
                {...regCreate('branchId', { required: true })}
                defaultValue={currentBranchId || branches[0]?.id || ''}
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

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Target Course *</label>
              <select
                {...regCreate('courseId', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Select course...</option>
                {filterMasterByBranch(courses, 'course', watchCreate('branchId') || currentBranchId, branches.length > 0 ? branches : storeBranches).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Intake Batch</label>
              <select
                {...regCreate('intakeId')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Standard Intake</option>
                {intakes.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Date of Birth</label>
              <input
                type="date"
                {...regCreate('dateOfBirth')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Gender</label>
              <select
                {...regCreate('gender')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Select...</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Application Notes / Remarks</label>
            <textarea
              {...regCreate('notes')}
              rows={2}
              placeholder="e.g. Walk-in candidate with original marksheet submitted for verification..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setIsCreateOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg shadow-sm"
            >
              Submit Application
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── 2. Review Application Modal ───────────────────────── */}
      <Modal isOpen={Boolean(reviewTarget)} onClose={() => setReviewTarget(null)} title="Review Admission Application">
        <form onSubmit={handleReviewSubmit(onReviewApplication)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Reviewing application code{' '}
            <strong className="font-mono text-brandBlue">
              {reviewTarget?.applicationNo || reviewTarget?.applicationCode}
            </strong>
          </p>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Review Decision *</label>
            <select
              {...regReview('status', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="approved">Approve Application</option>
              <option value="under_review">Mark Under Review</option>
              <option value="documents_pending">Mark Documents Pending</option>
              <option value="rejected">Reject Application</option>
            </select>
          </div>

          {currentReviewStatus === 'rejected' && (
            <div>
              <label className="block text-xs font-semibold text-rose-700 mb-1">
                Rejection Reason * (Mandatory for rejection)
              </label>
              <input
                type="text"
                {...regReview('rejectionReason')}
                placeholder="e.g. Eligibility criteria not fulfilled, minimum 50% marks not met"
                className="w-full px-3 py-2 text-sm bg-rose-50 border border-rose-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Reviewer Remarks / Notes</label>
            <textarea
              {...regReview('notes')}
              rows={3}
              placeholder="Record review feedback, document check results, or instructions..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-4 py-2 text-xs font-semibold text-white rounded-lg shadow-sm ${
                currentReviewStatus === 'rejected'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-brandBlue hover:bg-brandBlueHover'
              }`}
            >
              Confirm Decision
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── 3. Confirm Admission Modal ────────────────────────── */}
      <Modal isOpen={Boolean(confirmTarget)} onClose={() => setConfirmTarget(null)} title="Confirm Admission">
        <form onSubmit={handleConfirmSubmit(onConfirmAdmission)} className="space-y-4">
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
            <p className="font-bold">Confirmation will generate an official Admission ID.</p>
            <p className="text-[11px] text-amber-800">
              Application: <span className="font-mono">{confirmTarget?.applicationNo || confirmTarget?.applicationCode}</span> • Course: {confirmTarget?.course?.name}
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Admission Confirmation Notes</label>
            <textarea
              {...regConfirm('notes')}
              rows={3}
              placeholder="e.g. Fee agreement confirmed, original documents verified..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setConfirmTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-amber-500 hover:bg-amber-600 rounded-lg shadow-sm"
            >
              Confirm Admission
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── 4. Convert to Official Student Modal ───────────────── */}
      <Modal isOpen={Boolean(convertTarget)} onClose={() => setConvertTarget(null)} title="Convert & Enroll Student Profile">
        <form onSubmit={handleConvertSubmit(onConvertToStudent)} className="space-y-4">
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 space-y-1">
            <p className="font-bold">Official Student Registration</p>
            <p className="text-[11px] text-emerald-800">
              Enrolling <strong className="font-semibold">{(convertTarget as any)?.firstName} {(convertTarget as any)?.lastName}</strong> will
              generate a permanent Student Code (VAT-YYYY-BRANCH-XXXX) and transfer admission data into the Student Management module.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Blood Group</label>
              <select
                {...regConvert('bloodGroup')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Select blood group...</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Category</label>
              <select
                {...regConvert('category')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Select category...</option>
                <option value="General">General</option>
                <option value="OBC">OBC</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
                <option value="EWS">EWS</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Permanent Address Line 1</label>
            <input
              type="text"
              {...regConvert('addressLine1')}
              placeholder="House/Flat No., Street, Landmark..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">City</label>
              <input
                type="text"
                {...regConvert('city')}
                placeholder="City"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">State</label>
              <input
                type="text"
                {...regConvert('state')}
                placeholder="State"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Pincode</label>
              <input
                type="text"
                {...regConvert('pincode')}
                placeholder="Pincode"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Enrolment Remarks</label>
            <textarea
              {...regConvert('notes')}
              rows={2}
              placeholder="e.g. Enrolled with hostel facility request..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setConvertTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm"
            >
              Confirm Enrolment
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── 5. Application Documents Drawer / Modal ───────────── */}
      <Modal
        isOpen={Boolean(documentsTarget)}
        onClose={() => setDocumentsTarget(null)}
        title={`Application Documents — ${documentsTarget?.applicationNo || documentsTarget?.applicationCode || ''}`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-surface-100">
            <span className="text-xs text-surface-500">
              Verification portfolio for applicant{' '}
              <strong className="text-surface-800">
                {(documentsTarget as any)?.firstName} {(documentsTarget as any)?.lastName}
              </strong>
            </span>
            <button
              onClick={() => setIsAddDocOpen(true)}
              className="px-2.5 py-1 bg-brandBlue text-white text-xs font-semibold rounded-lg flex items-center gap-1 shadow-2xs hover:bg-brandBlueHover"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Attach Document</span>
            </button>
          </div>

          {/* Document list */}
          {isDocsLoading ? (
            <div className="p-8 text-center text-xs text-surface-400">Loading attached documents...</div>
          ) : appDocuments.length === 0 ? (
            <div className="p-8 text-center bg-surface-50 rounded-xl border border-surface-200 space-y-2">
              <FileText className="w-8 h-8 text-surface-300 mx-auto" />
              <p className="text-xs text-surface-500">No documents attached to this application yet.</p>
              <button
                onClick={() => setIsAddDocOpen(true)}
                className="px-3 py-1 bg-brandBlue text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add First Document</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {appDocuments.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3 bg-surface-50 rounded-xl border border-surface-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <FileCheck2 className="w-4 h-4 text-brandBlue shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-surface-900 block">{doc.name}</span>
                      <span className="text-[10px] text-surface-500 block uppercase">
                        {doc.type.replace('_', ' ')} • Uploaded {formatDate(doc.createdAt)}
                      </span>
                      {doc.rejectionReason && (
                        <span className="text-[10px] text-rose-600 block mt-0.5">
                          Reason: {doc.rejectionReason}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <StatusBadge status={doc.status} />

                    {doc.status !== 'verified' && (
                      <button
                        onClick={() => onVerifyDocument(doc.id)}
                        className="p-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors"
                        title="Mark as Verified"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {doc.status !== 'rejected' && (
                      <button
                        onClick={() => setRejectDocTarget(doc)}
                        className="p-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 transition-colors"
                        title="Reject Document"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      onClick={() => onDeleteDocument(doc.id)}
                      className="p-1 rounded bg-surface-100 hover:bg-surface-200 text-surface-500 hover:text-rose-600 transition-colors"
                      title="Delete Document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end pt-2 border-t border-surface-100">
            <button
              onClick={() => setDocumentsTarget(null)}
              className="px-4 py-2 text-xs font-semibold text-surface-700 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>

      {/* ─── 6. Add Document Modal ─────────────────────────────── */}
      <Modal isOpen={isAddDocOpen} onClose={() => setIsAddDocOpen(false)} title="Attach Application Document">
        <form onSubmit={handleAddDocSubmit(onAddDocument)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Document Title / Name *</label>
            <input
              type="text"
              {...regAddDoc('name', { required: true })}
              placeholder="e.g. 10th Class Marksheet & Certificate"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Document Category *</label>
            <select
              {...regAddDoc('type', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="10th_marksheet">10th Standard Marksheet</option>
              <option value="12th_marksheet">12th Standard Marksheet</option>
              <option value="graduation">Graduation Degree / Marksheets</option>
              <option value="id_proof">Aadhaar / Government ID Proof</option>
              <option value="address_proof">Address Proof</option>
              <option value="photo">Candidate Photograph</option>
              <option value="signature">Candidate Signature</option>
              <option value="other">Other Document</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Document File Path or URI *</label>
            <input
              type="text"
              {...regAddDoc('filePath', { required: true })}
              placeholder="/uploads/applications/doc-101.pdf"
              defaultValue="/uploads/documents/marksheet.pdf"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setIsAddDocOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg shadow-sm"
            >
              Attach Document
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── 7. Reject Document Modal ──────────────────────────── */}
      <Modal isOpen={Boolean(rejectDocTarget)} onClose={() => setRejectDocTarget(null)} title="Reject Application Document">
        <form onSubmit={handleRejectDocSubmit(onRejectDocumentSubmit)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Rejecting document: <strong className="text-rose-600">{rejectDocTarget?.name}</strong>
          </p>

          <div>
            <label className="block text-xs font-semibold text-rose-700 mb-1">
              Rejection Reason * (Mandatory)
            </label>
            <textarea
              {...regRejectDoc('rejectionReason', { required: true })}
              rows={2}
              placeholder="e.g. Scanned copy is illegible / blurry, please upload clear copy"
              className="w-full px-3 py-2 text-sm bg-rose-50 border border-rose-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setRejectDocTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
