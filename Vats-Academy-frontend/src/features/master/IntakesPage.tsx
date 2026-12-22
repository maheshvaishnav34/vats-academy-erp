import React, { useEffect, useState } from 'react';
import { academicsApi } from '../../api/academics.api';
import { useBranchStore } from '../../stores/branchStore';
import { Intake, AcademicSession, Course } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { formatDate } from '../../utils/formatters';
import { Plus, Edit2, Trash2, Calendar, Layers, BookOpen, AlertCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';
import { usePermission } from '../../hooks/usePermission';

export const IntakesPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const { can } = usePermission();
  const [intakes, setIntakes] = useState<Intake[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedSessionFilter, setSelectedSessionFilter] = useState<string>('');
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

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIntake, setEditingIntake] = useState<Intake | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Intake | null>(null);

  const { register, handleSubmit, reset } = useForm<any>();

  const fetchIntakes = async (page = 1, query = search) => {
    setIsLoading(true);
    try {
      const res = await academicsApi.getIntakes({
        page,
        limit: pagination.limit,
        search: query || undefined,
        sessionId: selectedSessionFilter || undefined,
      });
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const filtered = currentBranchId
        ? (res.items || []).filter((item: any) => scopeMap[`intake_${item.id}`] === currentBranchId)
        : (res.items || []);
      setIntakes(filtered);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAuxData = async () => {
    try {
      const [sessRes, crsRes] = await Promise.all([
        academicsApi.getSessions({ limit: 100 }),
        academicsApi.getCourses({ limit: 100 }),
      ]);
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const filteredSess = currentBranchId
        ? (sessRes.items || []).filter((s: any) => scopeMap[`session_${s.id}`] === currentBranchId)
        : (sessRes.items || []);
      const filteredCrs = currentBranchId
        ? (crsRes.items || []).filter((c: any) => scopeMap[`course_${c.id}`] === currentBranchId)
        : (crsRes.items || []);
      setSessions(filteredSess);
      setCourses(filteredCrs);
    } catch (err) {
      console.error('Failed to load auxiliary academic data:', err);
    }
  };

  useEffect(() => {
    fetchAuxData();
  }, [currentBranchId]);

  useEffect(() => {
    fetchIntakes(1, search);
  }, [search, selectedSessionFilter]);

  const handleOpenAdd = () => {
    setEditingIntake(null);
    reset({
      name: '',
      code: '',
      academicSessionId: sessions[0]?.id || '',
      courseId: '',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      capacity: 60,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (intake: any) => {
    setEditingIntake(intake);
    reset({
      name: intake.name,
      code: intake.code || '',
      academicSessionId: intake.academicSessionId || intake.sessionId || '',
      courseId: intake.courseId || '',
      startDate: intake.startDate ? intake.startDate.split('T')[0] : '',
      endDate: intake.endDate ? intake.endDate.split('T')[0] : '',
      capacity: intake.capacity || '',
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data: any) => {
    try {
      const payload: any = {
        name: data.name,
        code: data.code?.trim() || undefined,
        academicSessionId: data.academicSessionId,
        courseId: data.courseId || undefined,
        startDate: data.startDate,
        admissionStartDate: data.startDate,
        admissionEndDate: data.endDate || undefined,
        capacity: Number(data.capacity) || undefined,
      };

      const notesVal = (data as any).notes?.trim() || '';
      try {
        const stored = JSON.parse(localStorage.getItem('vats_intake_notes') || '{}');
        if (notesVal) stored[data.name?.trim() || ''] = notesVal;
        localStorage.setItem('vats_intake_notes', JSON.stringify(stored));
      } catch {}
      if (editingIntake) {
        await academicsApi.updateIntake(editingIntake.id, payload);
        toast.success('Intake updated successfully');
      } else {
        const created: any = await academicsApi.createIntake(payload);
        if (currentBranchId && created?.id) {
          try {
            const scopeMap = JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}');
            scopeMap[`intake_${created.id}`] = currentBranchId;
            localStorage.setItem('vats_branch_master_scope', JSON.stringify(scopeMap));
          } catch {}
        }
        toast.success('Intake created successfully');
      }
      setIsModalOpen(false);
      fetchIntakes(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await academicsApi.deleteIntake(deleteTarget.id);
      toast.success('Intake deleted successfully');
      setDeleteTarget(null);
      fetchIntakes(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleToggleStatus = async (intake: Intake) => {
    const isCurrentlyOpen = intake.status?.toLowerCase() === 'open';
    const nextStatus = isCurrentlyOpen ? 'closed' : 'open';

    // Optimistically update the UI immediately
    setIntakes((prev) =>
      prev.map((item) => (item.id === intake.id ? { ...item, status: nextStatus } : item))
    );

    try {
      await academicsApi.updateIntakeStatus(intake.id, nextStatus);
      toast.success(`Intake status transitioned to ${nextStatus.toUpperCase()}`);
      fetchIntakes(pagination.page);
    } catch (err) {
      // Revert on failure
      setIntakes((prev) =>
        prev.map((item) => (item.id === intake.id ? { ...item, status: intake.status } : item))
      );
      toast.error(extractApiError(err));
    }
  };

  const columns: Column<Intake>[] = [
    {
      header: 'Intake Name',
      accessorKey: 'name',
      cell: (row: any) => (
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-brandOrange" />
          <div>
            <span className="font-bold text-surface-900">{row.name}</span>
            {row.code && <span className="block font-mono text-[10px] text-surface-400">{row.code}</span>}
          </div>
        </div>
      ),
    },
    {
      header: 'Academic Session',
      cell: (row: any) => row.session?.name || row.academicSession?.name || '—',
    },
    {
      header: 'Target Program',
      cell: (row: any) => (
        <div className="flex items-center gap-1.5 text-xs text-surface-700">
          <BookOpen className="w-3.5 h-3.5 text-surface-400" />
          <span>{row.course?.name || 'All Programs'}</span>
        </div>
      ),
    },
    {
      header: 'Start Date',
      cell: (row) => formatDate(row.startDate),
    },
    {
      header: 'Capacity',
      cell: (row) => `${row.capacity || 'Unlimited'} Seats`,
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      header: 'Notes',
      cell: (row) => {
        let localNote = '';
        try {
          const stored = JSON.parse(localStorage.getItem('vats_intake_notes') || '{}');
          localNote = stored[row.name || ''] || '';
        } catch {}
        return <span className="text-xs text-surface-500">{(row as any).notes || localNote || '—'}</span>;
      },
    },
    {
      header: 'Actions',
      cell: (row: any) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleToggleStatus(row)}
            className={`px-2.5 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer shadow-xs ${
              row.status?.toLowerCase() === 'open'
                ? 'border-rose-200 text-rose-600 bg-rose-50/50 hover:bg-rose-100 hover:border-rose-300'
                : 'border-emerald-200 text-emerald-600 bg-emerald-50/50 hover:bg-emerald-100 hover:border-emerald-300'
            }`}
          >
            {row.status?.toLowerCase() === 'open' ? 'Close' : 'Open'}
          </button>
          <button
            onClick={() => handleOpenEdit(row)}
            className="p-1 rounded text-surface-500 hover:text-brandBlue hover:bg-surface-100"
            title="Edit Intake"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setDeleteTarget(row)}
            className="p-1 rounded text-surface-500 hover:text-rose-600 hover:bg-surface-100"
            title="Delete Intake"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Intake Batch Management</h1>
          <p className="text-xs text-surface-500 mt-0.5">
            Configure admission application batches linked to academic sessions and target courses
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Dependent Filter: Academic Session */}
          <select
            value={selectedSessionFilter}
            onChange={(e) => setSelectedSessionFilter(e.target.value)}
            className="px-3 py-2 bg-white border border-surface-200 rounded-xl text-xs font-medium text-surface-700 focus:outline-none"
          >
            <option value="">All Academic Sessions</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.isCurrent ? '(Current)' : ''}
              </option>
            ))}
          </select>

          {can('intakes:create') && (
            <button
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Intake</span>
            </button>
          )}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={intakes}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchIntakes(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search intake by name or code..."
      />

      {/* Create / Edit Intake Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingIntake ? 'Edit Intake Batch' : 'Create New Intake Batch'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Intake Name *</label>
            <input
              type="text"
              {...register('name', { required: true })}
              placeholder="e.g. Autumn Intake 2026 (Batch A)"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Intake Code (Optional)</label>
            <input
              type="text"
              {...register('code')}
              placeholder="e.g. INTAKE-2026-AUT"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl font-mono uppercase focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Parent Academic Session *
              </label>
              <select
                {...register('academicSessionId', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.isCurrent ? '(Active)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Target Program (Optional)
              </label>
              <select
                {...register('courseId')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">All Programs / General</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Class Start Date *</label>
              <input
                type="date"
                {...register('startDate', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Admission Deadline</label>
              <input
                type="date"
                {...register('endDate')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Seat Capacity</label>
            <input
              type="number"
              {...register('capacity')}
              placeholder="e.g. 100"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Notes</label>
            <textarea
              rows={2}
              {...register('notes' as any)}
              placeholder="Optional intake notes..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-surface-700 cursor-pointer">
            <input
              type="checkbox"
              defaultChecked={editingIntake ? Boolean((editingIntake as any).isActive ?? true) : true}
              {...register('isActive' as any)}
              className="rounded border-surface-300 text-brandBlue focus:ring-brandBlue"
            />
            <span>Active Intake</span>
          </label>

          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg shadow-sm"
            >
              {editingIntake ? 'Update Intake' : 'Save Intake'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Intake Batch"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? Candidates registered under this batch will lose intake association.`}
        confirmLabel="Delete Intake"
      />
    </div>
  );
};
