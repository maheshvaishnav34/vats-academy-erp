import React, { useEffect, useState } from 'react';
import { feesApi } from '../../api/fees.api';
import { academicsApi } from '../../api/academics.api';
import { useBranchStore } from '../../stores/branchStore';
import { useAuthStore } from '../../stores/authStore';
import { filterMasterByBranch } from '../../utils/branchScope';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { FeeStructure, FeeCategory, Course, AcademicSession } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Plus, Layers, Trash2, Tag, BookOpen, Calendar, Copy, Edit } from 'lucide-react';
import { useForm, useFieldArray } from 'react-hook-form';

export const FeeStructuresPage: React.FC = () => {
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [categories, setCategories] = useState<FeeCategory[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const { branches, currentBranchId } = useBranchStore();
  const [universities, setUniversities] = useState<any[]>([]);
  const [intakes, setIntakes] = useState<any[]>([]);

  useEffect(() => {
    academicsApi.getUniversities({ limit: 100 }).then((res) => {
      setUniversities(filterMasterByBranch(res.items || [], 'univ', currentBranchId, branches));
    }).catch(() => { });
    academicsApi.getIntakes({ limit: 100 }).then((res) => {
      setIntakes(filterMasterByBranch(res.items || [], 'intake', currentBranchId, branches));
    }).catch(() => { });
  }, [currentBranchId]);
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
  const [isStructModalOpen, setIsStructModalOpen] = useState(false);
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [cloneTarget, setCloneTarget] = useState<FeeStructure | null>(null);
  const [editingStructure, setEditingStructure] = useState<FeeStructure | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FeeStructure | null>(null);

  const { register: regCat, handleSubmit: handleCatSubmit, reset: resetCat } = useForm<Partial<FeeCategory>>();

  const { register: regStruct, control, handleSubmit: handleStructSubmit, reset: resetStruct } = useForm<{
    name: string;
    code: string;
    courseId: string;
    academicSessionId: string;
    items: Array<{ categoryId: string; name: string; amount: number; periodicity: string }>;
  }>({
    defaultValues: {
      name: '',
      code: '',
      courseId: '',
      academicSessionId: '',
      items: [{ categoryId: '', name: 'Tuition Fee', amount: 50000, periodicity: 'ANNUAL' }],
    },
  });

  const { register: regClone, handleSubmit: handleCloneSubmit, reset: resetClone } = useForm<{
    newName: string;
    newCode: string;
    newSessionId: string;
  }>();

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const fetchStructures = async (page = 1, query = search) => {
    setIsLoading(true);
    try {
      const res = await feesApi.getStructures({
        page,
        limit: pagination.limit,
        search: query || undefined,
        branchId: currentBranchId || undefined,
      } as any);
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const currentUser = useAuthStore.getState().user;
      const rawRole = currentUser?.role as any;
      const userRole = (typeof rawRole === 'string' ? rawRole : rawRole?.slug || rawRole?.name || '').toLowerCase();
      const isSuperAdmin = userRole === 'super_admin' || userRole === 'superadmin';
      const effectiveBranchId = currentBranchId || (!isSuperAdmin ? currentUser?.branchId : null);
      const items = effectiveBranchId
        ? (res.items || []).filter((item: any) =>
          item.branchId ? item.branchId === effectiveBranchId : scopeMap[`fee_struct_${item.id}`] === effectiveBranchId,
        )
        : (res.items || []);
      setStructures(items);
      setPagination({ ...res.pagination, total: effectiveBranchId ? items.length : res.pagination.total });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAuxData = async () => {
    try {
      const [cats, crs, sess] = await Promise.all([
        feesApi.getCategories(),
        academicsApi.getCourses({ limit: 100 }),
        academicsApi.getSessions({ limit: 100 }),
      ]);
      setCategories(cats || []);
      setCourses(filterMasterByBranch(crs.items || [], 'course', currentBranchId, branches));
      setSessions(filterMasterByBranch(sess.items || [], 'session', currentBranchId, branches));
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStructures(1, search);
    fetchAuxData();
  }, [search, currentBranchId]);

  const onCategorySubmit = async (data: Partial<FeeCategory>) => {
    try {
      if (!data.name) return;
      await feesApi.createCategory({
        name: data.name,
        code: data.code,
        description: data.description || undefined,
        isActive: data.isActive,
      });
      toast.success('Fee category created successfully');
      setIsCatModalOpen(false);
      resetCat();
      fetchAuxData();
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const onStructureSubmit = async (data: any) => {
    if (!data.name?.trim() || data.name.trim().length < 2) {
      toast.error('Fee Structure Title must be at least 2 characters');
      return;
    }
    if (!data.items || data.items.length === 0) {
      toast.error('Please add at least one Fee Head / Line Item');
      return;
    }
    try {
      let defaultCatId = categories[0]?.id;
      if (!defaultCatId) {
        const createdCat = await feesApi.createCategory({
          name: data.items[0]?.name?.trim() || 'Tuition Fee',
          code: 'TUITION_FEE',
          description: 'Default Academic Tuition Fee Category',
          isActive: true,
        });
        defaultCatId = createdCat.id;
        setCategories((prev) => [createdCat, ...prev]);
      }

      const formattedItems = (data.items || []).map((item: any, idx: number) => ({
        categoryId: item.categoryId || defaultCatId,
        feeCategoryId: item.categoryId || defaultCatId,
        label: item.name?.trim() || `Fee Head ${idx + 1}`,
        name: item.name?.trim() || `Fee Head ${idx + 1}`,
        amount: Math.max(1, Number(item.amount) || 0),
        isMandatory: true,
        sortOrder: idx + 1,
        periodicity: item.periodicity || 'ANNUAL',
      }));

      const currentUser = useAuthStore.getState().user;
      const rawRole = currentUser?.role as any;
      const userRole = (typeof rawRole === 'string' ? rawRole : rawRole?.slug || rawRole?.name || '').toLowerCase();
      const isSuperAdmin = userRole === 'super_admin' || userRole === 'superadmin';
      const effectiveBranchId = currentBranchId || (!isSuperAdmin ? currentUser?.branchId : null);

      const payload = {
        name: data.name.trim(),
        code: data.code?.trim() || `${data.name.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase().slice(0, 20)}_${Date.now().toString().slice(-4)}`,
        courseId: data.courseId || courses[0]?.id,
        academicSessionId: data.academicSessionId || sessions[0]?.id,
        branchId: effectiveBranchId || undefined,
        version: Number((data as any).version) || 1,
        isActive: (data as any).isActive !== undefined ? Boolean((data as any).isActive) : true,
        items: formattedItems,
      } as any;

      if (editingStructure) {
        await feesApi.updateStructure(editingStructure.id, payload);
        toast.success('Fee structure updated successfully');
      } else {
        await feesApi.createStructure(payload);
        toast.success('Fee structure created successfully');
      }

      setIsStructModalOpen(false);
      setEditingStructure(null);
      resetStruct();
      fetchStructures(1);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const onCloneSubmit = async (data: { newName: string; newCode: string; newSessionId: string }) => {
    if (!cloneTarget) return;
    try {
      await feesApi.cloneStructure(cloneTarget.id, {
        newName: data.newName,
        newCode: data.newCode,
        newSessionId: data.newSessionId,
      });
      toast.success('Fee structure cloned successfully');
      setCloneTarget(null);
      resetClone();
      fetchStructures(1);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await feesApi.deleteStructure(deleteTarget.id);
      toast.success('Fee structure deleted successfully');
      setDeleteTarget(null);
      fetchStructures(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  const columns: Column<FeeStructure>[] = [
    {
      header: 'Structure Title & Code',
      accessorKey: 'name',
      cell: (row) => (
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-brandBlue" />
            <span className="font-semibold text-surface-900">{row.name}</span>
          </div>
          {row.code && <span className="block font-mono text-[11px] text-surface-400 mt-0.5">{row.code}</span>}
        </div>
      ),
    },
    {
      header: 'Course Program',
      cell: (row) => (
        <div className="flex items-center gap-1.5 text-xs text-surface-700">
          <BookOpen className="w-3.5 h-3.5 text-surface-400" />
          <span>{row.course?.name || '—'}</span>
        </div>
      ),
    },
    {
      header: 'Session',
      cell: (row) => (
        <div className="flex items-center gap-1.5 text-xs text-surface-600">
          <Calendar className="w-3.5 h-3.5 text-surface-400" />
          <span>{row.academicSession?.name || '—'}</span>
        </div>
      ),
    },
    {
      header: 'Total Package Fee',
      cell: (row) => <span className="font-mono font-bold text-emerald-700">{formatCurrency(row.totalAmount)}</span>,
    },
    {
      header: 'Line Items',
      cell: (row) => <span className="text-xs text-surface-500">{(row.items || []).length} heads</span>,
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
            type="button"
            onClick={() => {
              setEditingStructure(row);
              resetStruct({
                name: row.name,
                code: row.code,
                courseId: row.courseId,
                academicSessionId: row.academicSessionId,
                notes: (row as any).notes || '',
              } as any);
              setIsStructModalOpen(true);
            }}
            className="p-1.5 rounded hover:bg-surface-100 text-surface-600 hover:text-brandBlue"
            title="Edit Fee Structure"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setCloneTarget(row);
              resetClone({
                newName: `${row.name} (Copy)`,
                newCode: `${row.code || 'FS'}_COPY_${Date.now().toString().slice(-4)}`,
                newSessionId: row.academicSessionId || sessions[0]?.id || '',
              });
            }}
            className="p-1.5 rounded hover:bg-surface-100 text-surface-600 hover:text-brandBlue"
            title="Copy from Previous Session/Version"
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDeleteTarget(row)}
            className="p-1.5 rounded hover:bg-surface-100 text-surface-600 hover:text-rose-600"
            title="Delete Structure"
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
          <h1 className="text-xl font-bold text-surface-900">Fee Structures & Packages</h1>
          <p className="text-xs text-surface-500 mt-0.5">Define course fees, tuition installments and category breakdowns</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCatModalOpen(true)}
            className="px-3.5 py-2 bg-white border border-surface-200 hover:bg-surface-50 text-surface-700 text-xs font-semibold rounded-xl shadow-2xs flex items-center gap-1.5"
          >
            <Tag className="w-3.5 h-3.5 text-surface-400" />
            <span>Manage Categories</span>
          </button>
          <button
            onClick={() => setIsStructModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Fee Structure</span>
          </button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={structures}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchStructures(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search fee structures by course or name..."
      />

      {/* Create Fee Structure Modal */}
      <Modal
        isOpen={isStructModalOpen}
        onClose={() => setIsStructModalOpen(false)}
        title="Create Course Fee Structure"
        maxWidth="xl"
      >
        <form onSubmit={handleStructSubmit(onStructureSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Fee Structure Title *</label>
              <input
                type="text"
                {...regStruct('name', { required: true })}
                placeholder="e.g. B.Tech Standard Package 2026-2027"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Structure Code *</label>
              <input
                type="text"
                {...regStruct('code', { required: true })}
                placeholder="e.g. BTECH_STD_2026"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none uppercase font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Target Course *</label>
              <select
                {...regStruct('courseId', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Academic Session *</label>
              <select
                {...regStruct('academicSessionId', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.isCurrent ? '(Current)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Affiliated University (Optional)</label>
              <select
                {...regStruct('universityId' as any)}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">All / Any University</option>
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} {u.code ? `(${u.code})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Intake Batch (Optional)</label>
              <select
                {...regStruct('intakeId' as any)}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">All / Any Intake</option>
                {intakes.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Branch (Optional)</label>
            <select
              {...regStruct('branchId' as any)}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Fee Version</label>
            <input
              type="number"
              min={1}
              defaultValue={editingStructure?.version || 1}
              {...regStruct('version' as any)}
              placeholder="e.g. 1"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          {/* Dynamic Line Items */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-surface-800">Fee Heads / Line Items</label>
              <button
                type="button"
                onClick={() =>
                  append({
                    categoryId: categories[0]?.id || '',
                    name: 'Tuition Fee',
                    amount: 10000,
                    periodicity: 'ANNUAL',
                  })
                }
                className="text-xs text-brandBlue hover:underline font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Head</span>
              </button>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {fields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-12 gap-2 items-center bg-surface-50 p-2 rounded-xl">
                  <div className="col-span-3">
                    <select
                      {...regStruct(`items.${index}.categoryId` as const)}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-surface-200 rounded-lg focus:outline-none"
                    >
                      {categories.length === 0 ? (
                        <option value="">Tuition Fee (Default)</option>
                      ) : (
                        categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>
                  <div className="col-span-4">
                    <input
                      type="text"
                      {...regStruct(`items.${index}.name` as const, { required: true })}
                      placeholder="Head Label (e.g. Tuition)"
                      className="w-full px-2 py-1.5 text-xs bg-white border border-surface-200 rounded-lg focus:outline-none"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      {...regStruct(`items.${index}.amount` as const, { required: true })}
                      placeholder="Amount ₹"
                      className="w-full px-2 py-1.5 text-xs bg-white border border-surface-200 rounded-lg focus:outline-none"
                    />
                  </div>
                  <div className="col-span-2">
                    <select
                      {...regStruct(`items.${index}.periodicity` as const)}
                      className="w-full px-2 py-1.5 text-xs bg-white border border-surface-200 rounded-lg focus:outline-none"
                    >
                      <option value="ANNUAL">Annual</option>
                      <option value="SEMESTER">Semester</option>
                      <option value="ONE_TIME">One Time</option>
                      <option value="MONTHLY">Monthly</option>
                    </select>
                  </div>
                  <div className="col-span-1 text-center">
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="p-1 text-surface-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Notes</label>
            <textarea
              rows={2}
              {...regStruct('notes' as any)}
              placeholder="Optional fee version notes..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-surface-700 cursor-pointer">
            <input
              type="checkbox"
              defaultChecked={editingStructure ? editingStructure.isActive : true}
              {...regStruct('isActive' as any)}
              className="rounded border-surface-300 text-brandBlue focus:ring-brandBlue"
            />
            <span>Active Fee Structure (Available for Admissions)</span>
          </label>

          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsStructModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg"
            >
              Save Structure
            </button>
          </div>
        </form>
      </Modal>

      {/* Clone Fee Structure Modal */}
      <Modal
        isOpen={Boolean(cloneTarget)}
        onClose={() => setCloneTarget(null)}
        title="Clone Fee Structure Template"
      >
        <form onSubmit={handleCloneSubmit(onCloneSubmit)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Duplicate package <strong className="font-semibold text-surface-900">{cloneTarget?.name}</strong> into a new academic session.
          </p>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">New Structure Title *</label>
            <input
              type="text"
              {...regClone('newName', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">New Structure Code *</label>
            <input
              type="text"
              {...regClone('newCode', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none uppercase font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Target Academic Session *</label>
            <select
              {...regClone('newSessionId', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.isCurrent ? '(Current)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCloneTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg"
            >
              Clone Structure
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Category Modal */}
      <Modal isOpen={isCatModalOpen} onClose={() => setIsCatModalOpen(false)} title="Add Fee Category">
        <form onSubmit={handleCatSubmit(onCategorySubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Category Name *</label>
            <input
              type="text"
              {...regCat('name', { required: true })}
              placeholder="e.g. Examination Fee, Library Deposit"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Code *</label>
            <input
              type="text"
              {...regCat('code', { required: true })}
              placeholder="e.g. EXAM_FEE"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none uppercase font-mono"
            />
          </div>
          <div className="flex items-center gap-2 pt-1">
            <input type="checkbox" id="isTaxable" {...regCat('isTaxable')} className="rounded text-brandBlue" />
            <label htmlFor="isTaxable" className="text-xs text-surface-700 font-medium">
              Applicable for GST / Taxes
            </label>
          </div>
          <div className="pt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsCatModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg"
            >
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Fee Structure"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        isDanger
      />
    </div>
  );
};
