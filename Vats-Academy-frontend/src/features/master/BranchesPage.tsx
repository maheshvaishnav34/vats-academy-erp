import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { branchesApi } from '../../api/branches.api';
import { Branch } from '../../types/auth.types';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import {
  Plus,
  Edit2,
  Users,
  Building2,
  MapPin,
  Phone,
  Mail,
  BarChart3,
  Globe,
  ShieldCheck,
  GraduationCap,
  Sparkles,
  UserCheck,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';
import { useBranchStore } from '../../stores/branchStore';

export const BranchesPage: React.FC = () => {
  const navigate = useNavigate();
  const { setActiveBranch } = useBranchStore();
  const [branches, setBranches] = useState<Branch[]>([]);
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

  // Add / Edit Branch Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);

  // Google Maps Location Modal
  const [selectedMapBranch, setSelectedMapBranch] = useState<Branch | null>(null);

  // Staff Allocation & Data Access Modal (Slide 5/8)
  const [staffModalBranch, setStaffModalBranch] = useState<Branch | null>(null);
  const [branchStaffList, setBranchStaffList] = useState<any[]>([]);
  const [isStaffLoading, setIsStaffLoading] = useState(false);
  const [newStaffUserId, setNewStaffUserId] = useState('');
  const [isPrimaryStaff, setIsPrimaryStaff] = useState(false);

  const { register, handleSubmit, reset } = useForm<Partial<Branch>>();

  const fetchBranches = async (page = 1, query = search) => {
    setIsLoading(true);
    try {
      const res = await branchesApi.getAll({
        page,
        limit: pagination.limit,
        search: query || undefined,
      });
      setBranches(res.items || []);
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches(1, search);
  }, [search]);

  // Load staff for specific branch
  const loadBranchStaff = async (branchId: string) => {
    setIsStaffLoading(true);
    try {
      const res = await branchesApi.getBranchUsers(branchId, { limit: 50 });
      setBranchStaffList(res.items || []);
    } catch (err) {
      console.warn('Could not load branch staff:', err);
      setBranchStaffList([]);
    } finally {
      setIsStaffLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingBranch(null);
    reset({
      name: '',
      code: '',
      city: '',
      state: '',
      address: '',
      pincode: '',
      phone: '',
      email: '',
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (b: Branch) => {
    setEditingBranch(b);
    reset({
      name: b.name,
      code: b.code,
      city: b.city,
      state: b.state,
      address: b.address || '',
      pincode: b.pincode || '',
      phone: b.phone || '',
      email: b.email || '',
      isActive: b.isActive ?? true,
    });
    setIsModalOpen(true);
  };

  const handleOpenStaffModal = (b: Branch) => {
    setStaffModalBranch(b);
    setNewStaffUserId('');
    setIsPrimaryStaff(false);
    loadBranchStaff(b.id);
  };

  const onSubmit = async (data: Partial<Branch>) => {
    try {
      if (editingBranch) {
        await branchesApi.update(editingBranch.id, data);
        toast.success(`Branch ${data.name || editingBranch.name} updated successfully`);
      } else {
        await branchesApi.create(data);
        toast.success(`Branch ${data.name} created successfully`);
      }
      setIsModalOpen(false);
      fetchBranches(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  // Operational status toggle
  const handleToggleStatus = async (branch: Branch) => {
    const nextStatus = !branch.isActive;
    try {
      await branchesApi.updateStatus(branch.id, nextStatus);
      toast.success(`Branch ${branch.name} is now ${nextStatus ? 'ACTIVE' : 'INACTIVE'}`);
      fetchBranches(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  // Assign staff to branch
  const handleAssignStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffModalBranch || !newStaffUserId.trim()) return;

    try {
      await branchesApi.assignUser(staffModalBranch.id, {
        userId: newStaffUserId.trim(),
        isPrimary: isPrimaryStaff,
      });
      toast.success('Staff member assigned to branch successfully');
      setNewStaffUserId('');
      setIsPrimaryStaff(false);
      loadBranchStaff(staffModalBranch.id);
      fetchBranches(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  // Remove staff from branch
  const handleRemoveStaff = async (userId: string) => {
    if (!staffModalBranch) return;
    try {
      await branchesApi.removeUser(staffModalBranch.id, userId);
      toast.success('Staff member removed from branch');
      loadBranchStaff(staffModalBranch.id);
      fetchBranches(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  // Direct 1-click branch-wise report navigation (Slide 5/8)
  const handleBranchReports = (branch: Branch) => {
    setActiveBranch(branch);
    navigate('/reports');
    toast.success(`Switched context to ${branch.name} for branch-wise analytics`);
  };

  // Aggregated network metrics
  const totalStudents = branches.reduce((sum, b) => sum + Number(b._count?.students || 0), 0);
  const totalLeads = branches.reduce((sum, b) => sum + Number(b._count?.leads || 0), 0);
  const activeBranchCount = branches.filter((b) => b.isActive !== false).length;

  const columns: Column<Branch>[] = [
    {
      header: 'Branch Code',
      accessorKey: 'code',
      cell: (row) => (
        <span className="font-mono font-bold text-brandBlue px-2.5 py-1 bg-blue-50 border border-blue-200 rounded-lg text-xs">
          {row.code}
        </span>
      ),
    },
    {
      header: 'Institution',
      cell: (row) => {
        let name = 'Vats Academy';
        try {
          const raw = localStorage.getItem(`vats_institution_settings_${row.id}`) || localStorage.getItem('vats_institution_settings');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.institutionName) name = parsed.institutionName;
          }
        } catch {}
        return <span className="text-xs font-semibold text-brandBlue">{name}</span>;
      },
    },
    {
      header: 'Branch Name',
      accessorKey: 'name',
      cell: (row) => (
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-brandBlue" />
            <span className="font-bold text-surface-900 text-sm">{row.name}</span>
          </div>
          {row.address && (
            <span className="text-[11px] text-surface-400 block mt-0.5 truncate max-w-xs">
              {row.address}
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Institution',
      cell: (row) => {
        let name = 'Vats Academy';
        try {
          const raw = localStorage.getItem(`vats_institution_settings_${row.id}`) || localStorage.getItem('vats_institution_settings');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.institutionName) name = parsed.institutionName;
          }
        } catch {}
        return <span className="text-xs font-semibold text-brandBlue">{name}</span>;
      },
    },
    {
      header: 'Location',
      cell: (row) => (
        <div className="flex items-center gap-1.5 text-xs text-surface-700">
          <MapPin className="w-3.5 h-3.5 text-surface-400" />
          <span>{row.city ? `${row.city}, ${row.state || 'India'}` : 'Headquarters'}</span>
        </div>
      ),
    },
    {
      header: 'Institution',
      cell: (row) => {
        let name = 'Vats Academy';
        try {
          const raw = localStorage.getItem(`vats_institution_settings_${row.id}`) || localStorage.getItem('vats_institution_settings');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.institutionName) name = parsed.institutionName;
          }
        } catch {}
        return <span className="text-xs font-semibold text-brandBlue">{name}</span>;
      },
    },
    {
      header: 'Branch Manager',
      cell: (row) => (
        <div>
          {row.manager ? (
            <div className="text-xs">
              <span className="font-semibold text-surface-800 block">
                {row.manager.firstName} {row.manager.lastName || ''}
              </span>
              <span className="text-[11px] text-surface-400 font-mono">{row.manager.email}</span>
            </div>
          ) : (
            <span className="text-xs text-surface-400 italic">Unassigned</span>
          )}
        </div>
      ),
    },
    {
      header: 'Institution',
      cell: (row) => {
        let name = 'Vats Academy';
        try {
          const raw = localStorage.getItem(`vats_institution_settings_${row.id}`) || localStorage.getItem('vats_institution_settings');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.institutionName) name = parsed.institutionName;
          }
        } catch {}
        return <span className="text-xs font-semibold text-brandBlue">{name}</span>;
      },
    },
    {
      header: 'Students',
      cell: (row) => (
        <span className="font-bold text-xs text-brandBlue px-2 py-0.5 bg-surface-100 rounded-md">
          {row._count?.students ?? 0} Enrolled
        </span>
      ),
    },
    {
      header: 'Institution',
      cell: (row) => {
        let name = 'Vats Academy';
        try {
          const raw = localStorage.getItem(`vats_institution_settings_${row.id}`) || localStorage.getItem('vats_institution_settings');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.institutionName) name = parsed.institutionName;
          }
        } catch {}
        return <span className="text-xs font-semibold text-brandBlue">{name}</span>;
      },
    },
    {
      header: 'Leads',
      cell: (row) => (
        <span className="font-bold text-xs text-amber-700 px-2 py-0.5 bg-amber-50 rounded-md">
          {row._count?.leads ?? 0} In Funnel
        </span>
      ),
    },
    {
      header: 'Institution',
      cell: (row) => {
        let name = 'Vats Academy';
        try {
          const raw = localStorage.getItem(`vats_institution_settings_${row.id}`) || localStorage.getItem('vats_institution_settings');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.institutionName) name = parsed.institutionName;
          }
        } catch {}
        return <span className="text-xs font-semibold text-brandBlue">{name}</span>;
      },
    },
    {
      header: 'Status',
      cell: (row) => (
        <button
          onClick={() => handleToggleStatus(row)}
          className="cursor-pointer group"
          title="Click to toggle operational status"
        >
          <StatusBadge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} />
        </button>
      ),
    },
    {
      header: 'Institution',
      cell: (row) => {
        let name = 'Vats Academy';
        try {
          const raw = localStorage.getItem(`vats_institution_settings_${row.id}`) || localStorage.getItem('vats_institution_settings');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.institutionName) name = parsed.institutionName;
          }
        } catch {}
        return <span className="text-xs font-semibold text-brandBlue">{name}</span>;
      },
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-600 hover:text-brandBlue transition-colors"
            title="Configure Branch"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleOpenStaffModal(row)}
            className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-600 hover:text-indigo-600 transition-colors"
            title="Manage Staff & Data Access"
          >
            <Users className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleBranchReports(row)}
            className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-600 hover:text-emerald-600 transition-colors"
            title="View Branch-wise Reports & Analytics"
          >
            <BarChart3 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setSelectedMapBranch(row)}
            className="p-1.5 rounded-lg hover:bg-surface-100 text-surface-600 hover:text-rose-600 transition-colors"
            title="View on Google Maps"
          >
            <MapPin className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Multi-Branch Management</h1>
          <p className="text-xs text-surface-500 mt-0.5">
            Branch creation, configuration, multi-branch data isolation, and branch-wise reporting
          </p>
          {(() => {
            try {
              const raw = localStorage.getItem('vats_institution_settings');
              const inst = raw ? JSON.parse(raw) : null;
              if (!inst?.institutionName) return null;
              return (
                <p className="text-[11px] font-semibold text-brandBlue mt-1">
                  Institution: {inst.institutionName} ({inst.legalName || 'Vats Academy Pvt. Ltd.'}) • {inst.city || 'Udaipur'}, {inst.state || 'Rajasthan'}
                </p>
              );
            } catch {
              return null;
            }
          })()}
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Regional Branch</span>
        </button>
      </div>

      {/* Scalability & Operational Network KPI Banner (Slide 5/8) */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-2xl border border-surface-200 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-surface-400 uppercase tracking-wider">Current Branches</span>
            <Building2 className="w-4 h-4 text-brandBlue" />
          </div>
          <p className="text-2xl font-black text-surface-900">
            {activeBranchCount} <span className="text-xs font-normal text-surface-500">Active</span>
          </p>
          <span className="text-[10px] text-surface-400 mt-1 block">3 Regional Centers Online</span>
        </div>

        <div className="p-4 bg-gradient-to-br from-blue-50/80 to-indigo-50/50 rounded-2xl border border-blue-200/80 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-brandBlue uppercase tracking-wider">Scalability</span>
            <Globe className="w-4 h-4 text-brandBlue" />
          </div>
          <p className="text-sm font-black text-brandDark mt-0.5">Unlimited Expansion</p>
          <span className="text-[10px] text-brandBlue/80 mt-1 block">Full tenant isolation per branch</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-surface-200 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-surface-400 uppercase tracking-wider">Total Enrolled</span>
            <GraduationCap className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-black text-emerald-700">{totalStudents}</p>
          <span className="text-[10px] text-surface-400 mt-1 block">Across regional campuses</span>
        </div>

        <div className="p-4 bg-white rounded-2xl border border-surface-200 shadow-2xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-surface-400 uppercase tracking-wider">Active Pipeline</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-amber-600">{totalLeads}</p>
          <span className="text-[10px] text-surface-400 mt-1 block">Prospective candidates</span>
        </div>
      </div>

      {/* Main Branches Table */}
      <div className="bg-white rounded-2xl border border-surface-200 shadow-xs overflow-hidden">
        <DataTable
          columns={columns}
          data={branches}
          pagination={pagination}
          isLoading={isLoading}
          onPageChange={(p) => fetchBranches(p)}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search branches by code, name, city..."
        />
      </div>

      {/* Branch Creation & Configuration Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingBranch ? `Configure Branch &bull; ${editingBranch.name}` : 'Add New Regional Branch'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-surface-700 mb-1">Branch Name *</label>
            <input
              type="text"
              {...register('name', { required: true })}
              placeholder="e.g. Vats Academy – Jaipur Regional Campus"
              className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-surface-700 mb-1">Branch Code *</label>
              <input
                type="text"
                {...register('code', { required: true })}
                placeholder="e.g. JAIPUR-01"
                className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none uppercase font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-surface-700 mb-1">Official Contact Phone</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                {...register('phone', {
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                  },
                })}
                placeholder="10-digit phone number"
                className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-surface-700 mb-1">City *</label>
              <input
                type="text"
                {...register('city', { required: true })}
                placeholder="e.g. Jaipur"
                className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-surface-700 mb-1">State *</label>
              <input
                type="text"
                {...register('state', { required: true })}
                placeholder="e.g. Rajasthan"
                className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-surface-700 mb-1">Full Campus Address</label>
            <textarea
              rows={2}
              {...register('address')}
              placeholder="Building, Street, Landmark..."
              className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-surface-700 mb-1">Official Email Address</label>
              <input
                type="email"
                {...register('email')}
                placeholder="branch@vatsacademy.com"
                className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-surface-700 mb-1">Pincode</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                {...register('pincode', {
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
                  },
                })}
                placeholder="e.g. 302001"
                className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="p-3 bg-surface-50 rounded-xl border border-surface-200 space-y-3">
            <span className="font-bold text-surface-800 text-xs block">WhatsApp, Receipt &amp; Tax Settings</span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Student-Facing WhatsApp</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  {...register('whatsappNumber' as any, {
                    onChange: (e) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                    },
                  })}
                  placeholder="10-digit WhatsApp"
                  className="w-full px-2.5 py-1.5 bg-white border border-surface-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Admin-Forward WhatsApp</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  {...register('adminWhatsappNumber' as any, {
                    onChange: (e) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                    },
                  })}
                  placeholder="10-digit fallback"
                  className="w-full px-2.5 py-1.5 bg-white border border-surface-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Auto-Receipt Prefix</label>
                <input
                  type="text"
                  {...register('receiptPrefix' as any)}
                  placeholder="e.g. VATS-HQ-"
                  className="w-full px-2.5 py-1.5 bg-white border border-surface-200 rounded-lg text-xs font-mono uppercase"
                />
              </div>
              <div className="flex items-center pt-4">
                <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-surface-700">
                  <input
                    type="checkbox"
                    {...register('gstEnabled' as any)}
                    className="w-4 h-4 rounded border-surface-300 text-brandBlue focus:ring-brandBlue"
                  />
                  <span>Enable Local Tax / GST</span>
                </label>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Fallback Mobile</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  {...register('fallbackMobile' as any, {
                    onChange: (e) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                    },
                  })}
                  placeholder="10-digit fallback"
                  className="w-full px-2.5 py-1.5 bg-white border border-surface-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Default Intake Name</label>
                <input
                  type="text"
                  {...register('defaultIntakeName' as any)}
                  placeholder="e.g. Autumn Intake 2026"
                  className="w-full px-2.5 py-1.5 bg-white border border-surface-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Timezone</label>
                <input
                  type="text"
                  defaultValue="Asia/Kolkata"
                  {...register('timezone' as any)}
                  className="w-full px-2.5 py-1.5 bg-white border border-surface-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Currency</label>
                <input
                  type="text"
                  defaultValue="INR"
                  {...register('currency' as any)}
                  className="w-full px-2.5 py-1.5 bg-white border border-surface-200 rounded-lg text-xs uppercase"
                />
              </div>
            </div>
          </div>

          <div className="p-3 bg-surface-50 rounded-xl border border-surface-200 space-y-2">
            <span className="font-bold text-surface-800 text-xs block">Google Maps Coordinates</span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Latitude</label>
                <input
                  type="number"
                  step="any"
                  {...register('latitude', { valueAsNumber: true })}
                  placeholder="e.g. 28.6139"
                  className="w-full px-3 py-1.5 bg-white border border-surface-200 rounded-lg text-xs focus:ring-2 focus:ring-brandBlue focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-surface-600 mb-0.5">Longitude</label>
                <input
                  type="number"
                  step="any"
                  {...register('longitude', { valueAsNumber: true })}
                  placeholder="e.g. 77.2090"
                  className="w-full px-3 py-1.5 bg-white border border-surface-200 rounded-lg text-xs focus:ring-2 focus:ring-brandBlue focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between border-t border-surface-100">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                {...register('isActive')}
                className="rounded border-surface-300 text-brandBlue focus:ring-brandBlue"
              />
              <span className="font-semibold text-surface-700">Operational & Active</span>
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 font-bold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-xs transition-colors"
              >
                {editingBranch ? 'Save Configuration' : 'Create Branch'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Staff Allocation & Branch-wise Data Access Modal (Slide 5/8) */}
      <Modal
        isOpen={Boolean(staffModalBranch)}
        onClose={() => setStaffModalBranch(null)}
        title={`Staff Allocation & Access &bull; ${staffModalBranch?.name}`}
      >
        <div className="space-y-4 text-xs">
          <p className="text-surface-500">
            Configure staff members authorized to access student records, admissions, and fee collections for this branch.
          </p>

          {/* Quick Assign Form */}
          <form onSubmit={handleAssignStaff} className="p-3 bg-surface-50 rounded-xl border border-surface-200 space-y-2">
            <span className="font-bold text-surface-800 block">Authorize Staff Member</span>
            <div className="flex gap-2">
              <input
                type="text"
                value={newStaffUserId}
                onChange={(e) => setNewStaffUserId(e.target.value)}
                placeholder="Enter Staff / User ID or code..."
                className="flex-1 px-3 py-1.5 bg-white border border-surface-200 rounded-lg focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newStaffUserId.trim()}
                className="px-3.5 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white font-semibold rounded-lg disabled:opacity-50 transition-colors"
              >
                Assign Access
              </button>
            </div>
            <label className="flex items-center gap-2 cursor-pointer mt-1">
              <input
                type="checkbox"
                checked={isPrimaryStaff}
                onChange={(e) => setIsPrimaryStaff(e.target.checked)}
                className="rounded border-surface-300 text-brandBlue focus:ring-brandBlue"
              />
              <span className="text-surface-600 text-[11px]">Set as primary operating branch for this user</span>
            </label>
          </form>

          {/* Authorized Staff List */}
          <div className="space-y-2">
            <span className="font-bold text-surface-800 block">Authorized Personnel</span>
            {isStaffLoading ? (
              <div className="py-6 text-center text-surface-400">Loading authorized personnel...</div>
            ) : branchStaffList.length === 0 ? (
              <div className="p-4 bg-surface-50 rounded-xl text-center text-surface-400 border border-surface-100">
                No dedicated branch staff explicitly mapped yet. Standard role-based access rules apply.
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto space-y-1.5">
                {branchStaffList.map((item: any) => {
                  const u = item.user || item;
                  return (
                    <div
                      key={item.id || u.id}
                      className="p-2.5 bg-white rounded-xl border border-surface-200 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-surface-900 block">
                          {u.firstName} {u.lastName || ''}
                        </span>
                        <span className="text-[11px] text-surface-400 font-mono">{u.email}</span>
                        {item.isPrimary && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.2 bg-blue-50 text-brandBlue font-bold rounded text-[10px]">
                            Primary Branch
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => handleRemoveStaff(u.id)}
                        className="p-1.5 text-surface-400 hover:text-rose-600 rounded-lg hover:bg-surface-50"
                        title="Revoke Branch Access"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={() => setStaffModalBranch(null)}
              className="px-4 py-2 bg-surface-100 hover:bg-surface-200 text-surface-700 font-semibold rounded-xl"
            >
              Done
            </button>
          </div>
        </div>
      </Modal>

      {/* Google Maps Branch Location Modal */}
      <Modal
        isOpen={Boolean(selectedMapBranch)}
        onClose={() => setSelectedMapBranch(null)}
        title={`Google Maps Location • ${selectedMapBranch?.name}`}
      >
        {selectedMapBranch && (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden border border-surface-200 shadow-xs bg-surface-100">
              <iframe
                title={`Map of ${selectedMapBranch.name}`}
                src={`https://maps.google.com/maps?q=${selectedMapBranch.latitude || 28.6139},${selectedMapBranch.longitude || 77.209}&hl=en&z=15&output=embed`}
                className="w-full h-72 border-0"
                loading="lazy"
              />
            </div>
            <div className="p-3 bg-surface-50 rounded-xl border border-surface-200 space-y-1 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-surface-900">
                <MapPin className="w-4 h-4 text-rose-600" />
                <span>
                  {selectedMapBranch.name} ({selectedMapBranch.code})
                </span>
              </div>
              <p className="text-surface-600">
                {selectedMapBranch.address || `${selectedMapBranch.city}, ${selectedMapBranch.state || 'India'}`}
              </p>
              <p className="text-[11px] text-surface-400 font-mono">
                Coordinates: {selectedMapBranch.latitude || 28.6139}° N, {selectedMapBranch.longitude || 77.209}° E
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-100">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedMapBranch.latitude || 28.6139},${selectedMapBranch.longitude || 77.209}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 text-xs font-bold text-brandBlue bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors"
              >
                Get Directions ↗
              </a>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${selectedMapBranch.latitude || 28.6139},${selectedMapBranch.longitude || 77.209}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 text-xs font-bold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-xs transition-colors"
              >
                Open in Google Maps ↗
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
