import React, { useEffect, useState } from 'react';
import { academicsApi } from '../../api/academics.api';
import { useBranchStore } from '../../stores/branchStore';
import { Course, University } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Plus, Edit2, Trash2, BookOpen } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';
import { usePermission } from '../../hooks/usePermission';

export const CoursesPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const { can } = usePermission();
  const [courses, setCourses] = useState<Course[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);

  const { register, handleSubmit, reset } = useForm<Partial<Course>>();

  const fetchCourses = async (page = 1, query = search) => {
    setIsLoading(true);
    try {
      const res = await academicsApi.getCourses({
        page,
        limit: pagination.limit,
        search: query || undefined,
      });
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const filtered = currentBranchId
        ? (res.items || []).filter((item: any) => scopeMap[`course_${item.id}`] === currentBranchId)
        : (res.items || []);
      setCourses(filtered);
      setPagination(res.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses(1, search);
  }, [search, currentBranchId]);

  useEffect(() => {
    academicsApi.getUniversities({ limit: 100 }).then((res) => {
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const filtered = currentBranchId
        ? (res.items || []).filter((u: any) => scopeMap[`univ_${u.id}`] === currentBranchId)
        : (res.items || []);
      setUniversities(filtered);
    }).catch(() => { });
  }, [currentBranchId]);

  const handleOpenAdd = () => {
    setEditingCourse(null);
    reset({ name: '', code: '', level: 'UNDERGRADUATE', stream: 'ENGINEERING', durationYears: 4 });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (course: Course) => {
    setEditingCourse(course);
    reset({
      name: course.name,
      code: course.code,
      level: (course.level || 'UNDERGRADUATE').toUpperCase(),
      stream: course.category || course.stream || '',
      durationYears: course.duration ?? course.durationYears ?? 3,
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data: Partial<Course>) => {
    try {
      const payload = {
        name: data.name?.trim(),
        code: data.code?.trim().toUpperCase(),
        level: (data.level || 'undergraduate').toLowerCase(),
        category: data.stream?.trim() || data.category?.trim() || undefined,
        duration: Math.max(1, Math.round(Number(data.durationYears ?? data.duration ?? 3))),
      };
      const notesVal = (data as any).notes?.trim() || '';
      try {
        const stored = JSON.parse(localStorage.getItem('vats_course_notes') || '{}');
        if (notesVal) stored[data.code?.trim() || data.name?.trim() || ''] = notesVal;
        localStorage.setItem('vats_course_notes', JSON.stringify(stored));
      } catch { }
      if (editingCourse) {
        await academicsApi.updateCourse(editingCourse.id, payload);
        if ((data as any).universityId) {
          localStorage.setItem(`vats_course_university_${editingCourse.id}`, (data as any).universityId);
        }
        toast.success('Course updated successfully');
      } else {
        const created: any = await academicsApi.createCourse(payload);
        if ((data as any).universityId && created?.id) {
          localStorage.setItem(`vats_course_university_${created.id}`, (data as any).universityId);
        }
        if (currentBranchId && created?.id) {
          try {
            const scopeMap = JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}');
            scopeMap[`course_${created.id}`] = currentBranchId;
            localStorage.setItem('vats_branch_master_scope', JSON.stringify(scopeMap));
          } catch {}
        }
        toast.success('Course created successfully');
      }
      setIsModalOpen(false);
      fetchCourses(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await academicsApi.deleteCourse(deleteTarget.id);
      toast.success('Course deleted successfully');
      setDeleteTarget(null);
      fetchCourses(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const columns: Column<Course>[] = [
    {
      header: 'University Short Code',
      cell: (row: any) => {
        const mappedUnivId = row.universityId || localStorage.getItem(`vats_course_university_${row.id}`);
        const univ = universities.find((u) => u.id === mappedUnivId);
        return (
          <span className="font-mono text-xs font-semibold text-surface-700">
            {row.university?.code || univ?.code || '—'}
          </span>
        );
      },
    },
    {
      header: 'Course Code',
      accessorKey: 'code',
      cell: (row) => <span className="font-mono font-bold text-brandBlue">{row.code}</span>,
    },
    {
      header: 'Course Name',
      accessorKey: 'name',
      cell: (row) => (
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-surface-400" />
          <span className="font-semibold text-surface-900">{row.name}</span>
        </div>
      ),
    },
    {
      header: 'Level',
      accessorKey: 'level',
      cell: (row) => <span className="text-xs font-medium text-surface-600 uppercase">{row.level}</span>,
    },
    {
      header: 'Stream',
      accessorKey: 'stream',
      cell: (row) => <span className="text-xs text-surface-600">{row.category || row.stream || '—'}</span>,
    },
    {
      header: 'Duration',
      cell: (row) => `${row.duration ?? row.durationYears ?? 3} Years`,
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      header: 'Notes',
      cell: (row) => {
        let localNote = '';
        try {
          const stored = JSON.parse(localStorage.getItem('vats_course_notes') || '{}');
          localNote = stored[row.code || ''] || stored[row.name || ''] || '';
        } catch { }
        return <span className="text-xs text-surface-500">{(row as any).notes || localNote || '—'}</span>;
      },
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 rounded hover:bg-surface-100 text-surface-600 hover:text-brandBlue"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDeleteTarget(row)}
            className="p-1.5 rounded hover:bg-surface-100 text-surface-600 hover:text-rose-600"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Academic Courses Directory</h1>
          <p className="text-xs text-surface-500 mt-0.5">Manage degree programs, specializations and durations</p>
        </div>

        {can('courses:create') && (
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Course</span>
          </button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={courses}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchCourses(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search courses by name or stream..."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCourse ? 'Edit Course' : 'Add New Course'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Course Title *</label>
            <input
              type="text"
              {...register('name', { required: true })}
              placeholder="e.g. B.Tech Computer Science & Engineering"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">University Short Code *</label>
            <select
              {...register('universityId' as any)}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="">Select University Short Code</option>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Course Code *</label>
              <input
                type="text"
                {...register('code', { required: true })}
                placeholder="e.g. BTECH-CSE"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none uppercase font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Duration (Years) *</label>
              <input
                type="number"
                min="1"
                step="1"
                {...register('durationYears', { required: true })}
                placeholder="4"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Level *</label>
              <select
                {...register('level')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="UNDERGRADUATE">Undergraduate (UG)</option>
                <option value="POSTGRADUATE">Postgraduate (PG)</option>
                <option value="DIPLOMA">Diploma</option>
                <option value="CERTIFICATE">Certificate</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Stream *</label>
              <input
                type="text"
                {...register('stream', { required: true })}
                placeholder="e.g. Engineering, Management, Medical"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Notes</label>
            <textarea
              rows={2}
              {...register('notes' as any)}
              placeholder="Optional course notes..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-surface-700">
            <input
              type="checkbox"
              defaultChecked={true}
              {...register('isActive')}
              className="w-4 h-4 rounded border-surface-300 text-brandBlue focus:ring-brandBlue"
            />
            <span>Set as Active Course</span>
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
              {editingCourse ? 'Save Changes' : 'Create Course'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Course"
        message={`Are you sure you want to remove"${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        isDanger
      />
    </div>
  );
};
