import React, { useEffect, useState } from 'react';
import { academicsApi } from '../../api/academics.api';
import { useBranchStore } from '../../stores/branchStore';
import { College, University } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';
import { usePermission } from '../../hooks/usePermission';

export const CollegesPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const { can } = usePermission();
  const [colleges, setColleges] = useState<College[]>([]);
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
  const [editingCollege, setEditingCollege] = useState<College | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<College | null>(null);

  const { register, handleSubmit, reset } = useForm<Partial<College>>();

  const fetchColleges = async (page = 1, query = search) => {
    setIsLoading(true);
    try {
      const res = await academicsApi.getColleges({
        page,
        limit: pagination.limit,
        search: query || undefined,
      });
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const filtered = currentBranchId
        ? (res.items || []).filter((item: any) => scopeMap[`college_${item.id}`] === currentBranchId)
        : (res.items || []);
      setColleges(filtered);
      setPagination(res.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchColleges(1, search);
    academicsApi.getUniversities({ limit: 100 }).then((res) => {
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const filtered = currentBranchId
        ? (res.items || []).filter((u: any) => scopeMap[`univ_${u.id}`] === currentBranchId)
        : (res.items || []);
      setUniversities(filtered);
    });
  }, [search, currentBranchId]);

  const handleOpenAdd = () => {
    setEditingCollege(null);
    reset({ name: '', code: '', universityId: universities[0]?.id || '', city: '', state: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (col: College) => {
    setEditingCollege(col);
    reset({
      name: col.name,
      code: col.code,
      universityId: col.universityId,
      city: col.city,
      state: col.state,
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data: Partial<College>) => {
    try {
      if (editingCollege) {
        await academicsApi.updateCollege(editingCollege.id, data);
        toast.success('College updated successfully');
      } else {
        const created: any = await academicsApi.createCollege(data);
        if (currentBranchId && created?.id) {
          try {
            const scopeMap = JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}');
            scopeMap[`college_${created.id}`] = currentBranchId;
            localStorage.setItem('vats_branch_master_scope', JSON.stringify(scopeMap));
          } catch {}
        }
        toast.success('College created successfully');
      }
      setIsModalOpen(false);
      fetchColleges(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await academicsApi.deleteCollege(deleteTarget.id);
      toast.success('College deleted successfully');
      setDeleteTarget(null);
      fetchColleges(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const columns: Column<College>[] = [
    {
      header: 'College Code',
      accessorKey: 'code',
      cell: (row) => <span className="font-mono font-bold text-brandBlue">{row.code}</span>,
    },
    {
      header: 'College Name',
      accessorKey: 'name',
      cell: (row) => <span className="font-semibold text-surface-900">{row.name}</span>,
    },
    {
      header: 'University',
      cell: (row) => row.university?.name || '—',
    },
    {
      header: 'Location',
      cell: (row) => `${row.city}, ${row.state}`,
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} />,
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
          <h1 className="text-xl font-bold text-surface-900">Colleges & Institutions</h1>
          <p className="text-xs text-surface-500 mt-0.5">Manage partner institutions and university colleges</p>
        </div>

        {can('colleges:create') && (
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add College</span>
          </button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={colleges}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchColleges(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search colleges..."
      />

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCollege ? 'Edit College' : 'Add New College'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Affiliated University *</label>
            <select
              {...register('universityId', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              {universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">College Name *</label>
            <input
              type="text"
              {...register('name', { required: true })}
              placeholder="e.g. St. Stephen's College"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Code *</label>
              <input
                type="text"
                {...register('code', { required: true })}
                placeholder="e.g. SSC-01"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none uppercase font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">City *</label>
              <input
                type="text"
                {...register('city', { required: true })}
                placeholder="e.g. New Delhi"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-surface-700">
            <input
              type="checkbox"
              defaultChecked={true}
              {...register('isActive')}
              className="w-4 h-4 rounded border-surface-300 text-brandBlue focus:ring-brandBlue"
            />
            <span>Set as Active College</span>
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
              {editingCollege ? 'Save Changes' : 'Create College'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete College"
        message={`Are you sure you want to remove "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        isDanger
      />
    </div>
  );
};
