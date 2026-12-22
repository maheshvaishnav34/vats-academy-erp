import React, { useEffect, useState } from 'react';
import { academicsApi } from '../../api/academics.api';
import { useBranchStore } from '../../stores/branchStore';
import { University } from '../../types/models.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { formatDate } from '../../utils/formatters';
import { Plus, Edit2, Trash2, RotateCcw, ExternalLink, Mail, MapPin, Image as ImageIcon, Phone, Upload, Building2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';
import { usePermission } from '../../hooks/usePermission';

export const UniversitiesPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const { can } = usePermission();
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

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUniv, setEditingUniv] = useState<University | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<University | null>(null);

  const { register, handleSubmit, reset, setValue, watch } = useForm<Partial<University>>();
  const watchedLogo = watch('logo');
  const watchedImage = watch('image');

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, field: 'logo' | 'image') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image size must be less than 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setValue(field, reader.result, { shouldDirty: true, shouldValidate: true });
        toast.success(`${field === 'logo' ? 'Logo' : 'Campus Image'} attached successfully`);
      }
    };
    reader.readAsDataURL(file);
  };

  const fetchUniversities = async (page = 1, query = search) => {
    setIsLoading(true);
    try {
      const res = await academicsApi.getUniversities({
        page,
        limit: pagination.limit,
        search: query || undefined,
      });
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const filtered = currentBranchId
        ? (res.items || []).filter((item: any) => scopeMap[`univ_${item.id}`] === currentBranchId)
        : (res.items || []);
      setUniversities(filtered);
      setPagination(res.pagination);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUniversities(1, search);
  }, [search, currentBranchId]);

  const handleOpenAdd = () => {
    setEditingUniv(null);
    reset({
      name: '',
      code: '',
      city: '',
      state: '',
      website: '',
      logo: '',
      image: '',
      email: '',
      phone: '',
      about: '',
      latitude: undefined,
      longitude: undefined,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (univ: University) => {
    setEditingUniv(univ);
    reset({
      name: univ.name,
      code: univ.code,
      city: univ.city,
      state: univ.state,
      website: univ.website || '',
      logo: univ.logo || '',
      image: univ.image || '',
      email: univ.email || '',
      phone: univ.phone || '',
      about: univ.about || '',
      latitude: univ.latitude ?? undefined,
      longitude: univ.longitude ?? undefined,
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data: Partial<University>) => {
    try {
      const notesVal = (data as any).notes?.trim() || '';
      try {
        const stored = JSON.parse(localStorage.getItem('vats_university_notes') || '{}');
        if (notesVal) stored[data.code?.trim() || data.name?.trim() || ''] = notesVal;
        localStorage.setItem('vats_university_notes', JSON.stringify(stored));
      } catch {}
      if (editingUniv) {
        await academicsApi.updateUniversity(editingUniv.id, data);
        toast.success('University updated successfully');
      } else {
        const created: any = await academicsApi.createUniversity(data);
        if (currentBranchId && created?.id) {
          try {
            const scopeMap = JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}');
            scopeMap[`univ_${created.id}`] = currentBranchId;
            localStorage.setItem('vats_branch_master_scope', JSON.stringify(scopeMap));
          } catch {}
        }
        toast.success('University created successfully');
      }
      setIsModalOpen(false);
      fetchUniversities(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await academicsApi.deleteUniversity(deleteTarget.id);
      toast.success('University deleted successfully');
      setDeleteTarget(null);
      fetchUniversities(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await academicsApi.restoreUniversity(id);
      toast.success('University restored successfully');
      fetchUniversities(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const columns: Column<University>[] = [
    {
      header: 'Code',
      accessorKey: 'code',
      cell: (row) => <span className="font-mono font-bold text-brandBlue">{row.code}</span>,
    },
    {
      header: 'University & Details',
      accessorKey: 'name',
      cell: (row) => (
        <div className="flex items-start gap-3 py-1">
          {row.logo ? (
            <img
              src={row.logo}
              alt={row.name}
              className="w-10 h-10 object-contain rounded-lg border border-surface-200 bg-white p-0.5 flex-shrink-0"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-brandBlue/10 text-brandBlue flex items-center justify-center font-bold text-xs flex-shrink-0">
              {row.code.slice(0, 3)}
            </div>
          )}
          <div>
            <div className="font-semibold text-surface-900">{row.name}</div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-surface-400 mt-0.5">
              {row.email && (
                <span className="flex items-center gap-1 text-surface-600">
                  <Mail className="w-3 h-3 text-surface-400" />
                  {row.email}
                </span>
              )}
              {row.phone && (
                <span className="flex items-center gap-1 text-surface-600">
                  <Phone className="w-3 h-3 text-surface-400" />
                  {row.phone}
                </span>
              )}
              {row.website && (
                <a
                  href={row.website}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 hover:text-brandBlue"
                >
                  <span>Website</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {row.image && (
                <a
                  href={row.image}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-indigo-600 hover:text-indigo-700 font-medium"
                >
                  <Building2 className="w-3 h-3 text-indigo-500" />
                  <span>Campus Photo</span>
                </a>
              )}
              {row.latitude != null && row.longitude != null && (
                <a
                  href={`https://www.google.com/maps?q=${row.latitude},${row.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-emerald-600 hover:underline font-mono"
                  title={`Coordinates: ${row.latitude}, ${row.longitude}`}
                >
                  <MapPin className="w-3 h-3" />
                  <span>{Number(row.latitude).toFixed(4)}, {Number(row.longitude).toFixed(4)}</span>
                </a>
              )}
            </div>
            {row.about && (
              <p className="text-[11px] text-surface-500 line-clamp-1 max-w-md mt-0.5">
                {row.about}
              </p>
            )}
          </div>
        </div>
      ),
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
      header: 'Notes',
      cell: (row) => {
        let localNote = '';
        try {
          const stored = JSON.parse(localStorage.getItem('vats_university_notes') || '{}');
          localNote = stored[row.code || ''] || stored[row.name || ''] || '';
        } catch {}
        return <span className="text-xs text-surface-500">{(row as any).notes || localNote || '—'}</span>;
      },
    },
    {
      header: 'Created On',
      cell: (row) => formatDate(row.createdAt),
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 rounded hover:bg-surface-100 text-surface-600 hover:text-brandBlue"
            title="Edit University"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {row.isActive ? (
            <button
              onClick={() => setDeleteTarget(row)}
              className="p-1.5 rounded hover:bg-surface-100 text-surface-600 hover:text-rose-600"
              title="Deactivate University"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => handleRestore(row.id)}
              className="p-1.5 rounded hover:bg-surface-100 text-surface-600 hover:text-emerald-600"
              title="Restore University"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Universities Directory</h1>
          <p className="text-xs text-surface-500 mt-0.5">
            Manage affiliated state, central, and private universities
          </p>
        </div>

        {can('universities:create') && (
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add University</span>
          </button>
        )}
      </div>

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={universities}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchUniversities(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name, code or location..."
        emptyTitle="No universities found"
      />

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingUniv ? 'Edit University' : 'Add New University'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-surface-700 mb-1">University Name *</label>
              <input
                type="text"
                {...register('name', { required: true })}
                placeholder="e.g. Delhi University"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Code *</label>
              <input
                type="text"
                {...register('code', { required: true })}
                placeholder="e.g. DU-01"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none uppercase font-mono"
              />
            </div>
          </div>

          {/* Image & Logo Row with Upload & Previews */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Logo */}
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-surface-400" />
                  <span>Logo (URL / Upload)</span>
                </span>
                {watchedLogo && (
                  <span className="text-[10px] text-emerald-600 font-medium">Preview ready</span>
                )}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  {...register('logo')}
                  placeholder="https://.../logo.png"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
                <label className="cursor-pointer px-2.5 py-2 bg-surface-100 hover:bg-surface-200 text-surface-700 text-xs font-medium rounded-xl border border-surface-200 flex items-center gap-1 shrink-0 transition-colors" title="Upload Logo Image">
                  <Upload className="w-3.5 h-3.5 text-surface-500" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, 'logo')}
                  />
                </label>
                {watchedLogo && (
                  <img
                    src={watchedLogo}
                    alt="Logo preview"
                    className="w-9 h-9 object-contain rounded-lg border border-surface-200 bg-white p-0.5 shrink-0 shadow-xs"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                )}
              </div>
            </div>

            {/* University / Campus Image */}
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-surface-400" />
                  <span>University / Campus Image</span>
                </span>
                {watchedImage && (
                  <span className="text-[10px] text-emerald-600 font-medium">Preview ready</span>
                )}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  {...register('image')}
                  placeholder="https://.../campus.jpg"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
                <label className="cursor-pointer px-2.5 py-2 bg-surface-100 hover:bg-surface-200 text-surface-700 text-xs font-medium rounded-xl border border-surface-200 flex items-center gap-1 shrink-0 transition-colors" title="Upload Campus Image">
                  <Upload className="w-3.5 h-3.5 text-surface-500" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e, 'image')}
                  />
                </label>
                {watchedImage && (
                  <img
                    src={watchedImage}
                    alt="Campus preview"
                    className="w-9 h-9 object-cover rounded-lg border border-surface-200 bg-white shrink-0 shadow-xs"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Email & Phone Number Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-surface-400" />
                <span>Official Email</span>
              </label>
              <input
                type="email"
                {...register('email')}
                placeholder="admissions@university.edu.in"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-surface-400" />
                <span>Contact / Phone Number</span>
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                {...register('phone', {
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                  },
                })}
                placeholder="10-digit contact number"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Website URL</label>
              <input
                type="url"
                {...register('website')}
                placeholder="https://..."
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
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
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">State *</label>
              <input
                type="text"
                {...register('state', { required: true })}
                placeholder="e.g. Delhi"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          {/* Geographic Coordinates */}
          <div className="bg-surface-50/70 p-3 rounded-xl border border-surface-200/80">
            <label className="block text-xs font-semibold text-surface-700 mb-2 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              <span>Geographic Coordinates (Map Location)</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-surface-500 mb-1">Latitude</label>
                <input
                  type="number"
                  step="any"
                  {...register('latitude', { valueAsNumber: true })}
                  placeholder="e.g. 28.6139"
                  className="w-full px-3 py-1.5 text-sm bg-white border border-surface-200 rounded-lg focus:ring-2 focus:ring-brandBlue focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-surface-500 mb-1">Longitude</label>
                <input
                  type="number"
                  step="any"
                  {...register('longitude', { valueAsNumber: true })}
                  placeholder="e.g. 77.2090"
                  className="w-full px-3 py-1.5 text-sm bg-white border border-surface-200 rounded-lg focus:ring-2 focus:ring-brandBlue focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* About / Description */}
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">About University</label>
            <textarea
              {...register('about')}
              rows={3}
              placeholder="Brief overview, history, campus infrastructure, accreditation highlights..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Notes</label>
            <textarea
              rows={2}
              {...register('notes' as any)}
              placeholder="Optional university notes..."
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
            <span>Set as Active University</span>
          </label>

          <div className="pt-4 flex justify-end gap-2 border-t border-surface-100">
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
              {editingUniv ? 'Save Changes' : 'Create University'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Deactivate University"
        message={`Are you sure you want to deactivate "${deleteTarget?.name}"? Affiliated colleges and courses will remain linked.`}
        confirmLabel="Deactivate"
        isDanger
      />
    </div>
  );
};
