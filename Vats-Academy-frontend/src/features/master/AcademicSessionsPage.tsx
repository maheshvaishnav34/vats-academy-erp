import React, { useEffect, useState } from 'react';
import { academicsApi } from '../../api/academics.api';
import { useBranchStore } from '../../stores/branchStore';
import { AcademicSession, Intake } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { formatDate } from '../../utils/formatters';
import { Plus, Calendar, CheckCircle2, Layers, Edit, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';
import { usePermission } from '../../hooks/usePermission';

export const AcademicSessionsPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const { can } = usePermission();
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [intakes, setIntakes] = useState<Intake[]>([]);
  const [activeTab, setActiveTab] = useState<'sessions' | 'intakes'>('sessions');
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(false);

  // Modal states
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [isIntakeModalOpen, setIsIntakeModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<AcademicSession | null>(null);
  const [deleteSessionTarget, setDeleteSessionTarget] = useState<AcademicSession | null>(null);

  const { register: regSession, handleSubmit: handleSessionSubmit, reset: resetSession } = useForm<Partial<AcademicSession>>();
  const { register: regIntake, handleSubmit: handleIntakeSubmit, reset: resetIntake } = useForm<Partial<Intake>>();

  const fetchSessions = async () => {
    setIsLoading(true);
    try {
      const res = await academicsApi.getSessions();
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const filtered = currentBranchId
        ? (res.items || []).filter((item: any) => scopeMap[`session_${item.id}`] === currentBranchId)
        : (res.items || []);
      setSessions(filtered);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchIntakes = async () => {
    setIsLoading(true);
    try {
      const res = await academicsApi.getIntakes();
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const filtered = currentBranchId
        ? (res.items || []).filter((item: any) => scopeMap[`intake_${item.id}`] === currentBranchId)
        : (res.items || []);
      setIntakes(filtered);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'sessions') {
      fetchSessions();
      fetchIntakes();
    } else {
      fetchIntakes();
      fetchSessions();
    }
  }, [activeTab, currentBranchId]);

  const onSessionSubmit = async (data: Partial<AcademicSession>) => {
    if (!data.name?.trim()) {
      toast.error('Session Name is required');
      return;
    }
    if (!data.startDate || !data.endDate) {
      toast.error('Start Date and End Date are required');
      return;
    }
    if (new Date(data.endDate) <= new Date(data.startDate)) {
      toast.error('End Date must be after Start Date');
      return;
    }
    try {
      const startYear = data.startDate ? new Date(data.startDate).getFullYear() : new Date().getFullYear();
      const rawSlug = (data.name || 'SESS')
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 18);
      const uniqueSuffix = Date.now().toString().slice(-4);
      const generatedCode = data.code?.trim()
        ? data.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_')
        : `${rawSlug || 'SESS'}_${uniqueSuffix}`;

      const notesVal = (data as any).notes?.trim() || '';
      try {
        const stored = JSON.parse(localStorage.getItem('vats_session_notes') || '{}');
        if (notesVal) stored[data.name?.trim() || ''] = notesVal;
        localStorage.setItem('vats_session_notes', JSON.stringify(stored));
      } catch {}

      if (editingSession) {
        await academicsApi.updateSession(editingSession.id, {
          name: data.name?.trim(),
          year: Number(data.year) || startYear,
          startDate: data.startDate,
          endDate: data.endDate,
          isActive: Boolean(data.isCurrent ?? data.isActive ?? true),
          ...(notesVal ? { notes: notesVal } : {}),
        } as any);
        toast.success('Academic session updated successfully');
      } else {
        const created: any = await academicsApi.createSession({
          name: data.name?.trim(),
          code: generatedCode,
          year: Number(data.year) || startYear,
          startDate: data.startDate,
          endDate: data.endDate,
          isActive: Boolean(data.isCurrent ?? data.isActive ?? true),
          ...(notesVal ? { notes: notesVal } : {}),
        } as any);
        if (currentBranchId && created?.id) {
          try {
            const scopeMap = JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}');
            scopeMap[`session_${created.id}`] = currentBranchId;
            localStorage.setItem('vats_branch_master_scope', JSON.stringify(scopeMap));
          } catch {}
        }
        toast.success('Academic session created successfully');
      }
      setEditingSession(null);
      setIsSessionModalOpen(false);
      resetSession();
      fetchSessions();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onIntakeSubmit = async (data: any) => {
    try {
      const createdIntake: any = await academicsApi.createIntake({
        name: data.name,
        academicSessionId: data.academicSessionId || data.sessionId,
        startDate: data.startDate,
        admissionStartDate: data.startDate,
        admissionEndDate: data.endDate,
        capacity: Number(data.capacity) || undefined,
      } as any);
      if (currentBranchId && createdIntake?.id) {
        try {
          const scopeMap = JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}');
          scopeMap[`intake_${createdIntake.id}`] = currentBranchId;
          localStorage.setItem('vats_branch_master_scope', JSON.stringify(scopeMap));
        } catch {}
      }
      toast.success('Intake created successfully');
      setIsIntakeModalOpen(false);
      resetIntake();
      fetchIntakes();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleToggleIntakeStatus = async (intake: Intake) => {
    const isCurrentlyOpen = intake.status?.toLowerCase() === 'open';
    const nextStatus = isCurrentlyOpen ? 'closed' : 'open';

    setIntakes((prev) =>
      prev.map((item) => (item.id === intake.id ? { ...item, status: nextStatus } : item))
    );

    try {
      await academicsApi.updateIntakeStatus(intake.id, nextStatus);
      toast.success(`Intake status transitioned to ${nextStatus.toUpperCase()}`);
      fetchIntakes();
    } catch (err) {
      setIntakes((prev) =>
        prev.map((item) => (item.id === intake.id ? { ...item, status: intake.status } : item))
      );
      toast.error(extractApiError(err));
    }
  };

  const sessionColumns: Column<AcademicSession>[] = [
    {
      header: 'Academic Session',
      accessorKey: 'name',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-brandBlue" />
          <span className="font-bold text-surface-900">{row.name}</span>
          {(row.isActive ?? row.isCurrent) && (
            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
              ACTIVE
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Start Date',
      cell: (row) => formatDate(row.startDate),
    },
    {
      header: 'End Date',
      cell: (row) => formatDate(row.endDate),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={(row.isActive ?? row.isCurrent) ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      header: 'Notes',
      cell: (row) => {
        let localNote = '';
        try {
          const stored = JSON.parse(localStorage.getItem('vats_session_notes') || '{}');
          localNote = stored[row.name] || '';
        } catch {}
        return <span className="text-xs text-surface-500">{(row as any).notes || localNote || '—'}</span>;
      },
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setEditingSession(row);
              resetSession({
                name: row.name,
                code: row.code,
                year: row.year,
                startDate: row.startDate ? String(row.startDate).slice(0, 10) : '',
                endDate: row.endDate ? String(row.endDate).slice(0, 10) : '',
                isCurrent: row.isActive ?? row.isCurrent,
              });
              setIsSessionModalOpen(true);
            }}
            className="p-1.5 text-surface-500 hover:text-brandBlue hover:bg-surface-100 rounded-lg transition-colors"
            title="Edit Session"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteSessionTarget(row)}
            className="p-1.5 text-surface-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
            title="Delete Session"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  const intakeColumns: Column<Intake>[] = [
    {
      header: 'Intake Name',
      accessorKey: 'name',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-brandOrange" />
          <span className="font-bold text-surface-900">{row.name}</span>
        </div>
      ),
    },
    {
      header: 'Academic Session',
      cell: (row) => row.session?.name || '—',
    },
    {
      header: 'Duration Range',
      cell: (row) => `${formatDate(row.startDate)} to ${formatDate(row.endDate)}`,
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
      header: 'Actions',
      cell: (row) => (
        <button
          onClick={() => handleToggleIntakeStatus(row)}
          className={`text-xs font-semibold px-2.5 py-1 rounded-lg border transition-all cursor-pointer shadow-xs ${row.status?.toLowerCase() === 'open'
              ? 'border-rose-200 text-rose-600 bg-rose-50/50 hover:bg-rose-100 hover:border-rose-300'
              : 'border-emerald-200 text-emerald-600 bg-emerald-50/50 hover:bg-emerald-100 hover:border-emerald-300'
            }`}
        >
          {row.status?.toLowerCase() === 'open' ? 'Close Intake' : 'Open Intake'}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Academic Sessions & Intakes</h1>
          <p className="text-xs text-surface-500 mt-0.5">Manage batch calendars and intake application windows</p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'sessions'
            ? can('academic-sessions:create') && (
                <button
                  onClick={() => setIsSessionModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Session</span>
                </button>
              )
            : can('intakes:create') && (
                <button
                  onClick={() => setIsIntakeModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-brandOrange hover:bg-brandOrangeDark text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Intake Batch</span>
                </button>
              )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-surface-200 gap-6 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('sessions')}
          className={`pb-2.5 transition-colors border-b-2 ${activeTab === 'sessions'
              ? 'border-brandBlue text-brandBlue font-bold'
              : 'border-transparent text-surface-500 hover:text-surface-800'
            }`}
        >
          Academic Sessions ({sessions.length})
        </button>
        <button
          onClick={() => setActiveTab('intakes')}
          className={`pb-2.5 transition-colors border-b-2 ${activeTab === 'intakes'
              ? 'border-brandBlue text-brandBlue font-bold'
              : 'border-transparent text-surface-500 hover:text-surface-800'
            }`}
        >
          Intake Batches ({intakes.length})
        </button>
      </div>

      {activeTab === 'sessions' ? (
        <DataTable columns={sessionColumns} data={sessions} isLoading={isLoading} />
      ) : (
        <DataTable columns={intakeColumns} data={intakes} isLoading={isLoading} />
      )}

      {/* Add Session Modal */}
      <Modal
        isOpen={isSessionModalOpen}
        onClose={() => setIsSessionModalOpen(false)}
        title="Add Academic Session"
      >
        <form onSubmit={handleSessionSubmit(onSessionSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Session Name *</label>
            <input
              type="text"
              {...regSession('name', { required: true })}
              placeholder="e.g. 2026-2027"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Start Date *</label>
              <input
                type="date"
                {...regSession('startDate', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">End Date *</label>
              <input
                type="date"
                {...regSession('endDate', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Notes</label>
            <textarea
              rows={2}
              {...regSession('notes' as any)}
              placeholder="Optional session notes..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input type="checkbox" id="isCurrent" {...regSession('isCurrent')} className="rounded text-brandBlue" />
            <label htmlFor="isCurrent" className="text-xs font-medium text-surface-700">
              Set as Current Active Session
            </label>
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsSessionModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg shadow-sm"
            >
              Save Session
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Intake Modal */}
      <Modal
        isOpen={isIntakeModalOpen}
        onClose={() => setIsIntakeModalOpen(false)}
        title="Add Intake Batch"
      >
        <form onSubmit={handleIntakeSubmit(onIntakeSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Parent Academic Session *</label>
            <select
              {...regIntake('academicSessionId' as any, { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.isCurrent ? '(Current)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Intake Name *</label>
            <input
              type="text"
              {...regIntake('name', { required: true })}
              placeholder="e.g. Fall 2026 Batch"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Start Date *</label>
              <input
                type="date"
                {...regIntake('startDate', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">End Date *</label>
              <input
                type="date"
                {...regIntake('endDate', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Target Seat Capacity</label>
            <input
              type="number"
              {...regIntake('capacity')}
              placeholder="e.g. 120"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsIntakeModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandOrange hover:bg-brandOrangeDark rounded-lg shadow-sm"
            >
              Create Intake
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteSessionTarget)}
        onClose={() => setDeleteSessionTarget(null)}
        onConfirm={async () => {
          if (!deleteSessionTarget) return;
          try {
            await academicsApi.deleteSession(deleteSessionTarget.id);
            toast.success('Academic session deleted successfully');
            setDeleteSessionTarget(null);
            fetchSessions();
          } catch (err) {
            toast.error(extractApiError(err));
          }
        }}
        title="Delete Academic Session"
        message={`Are you sure you want to delete "${deleteSessionTarget?.name}"?`}
      />
    </div>
  );
};
