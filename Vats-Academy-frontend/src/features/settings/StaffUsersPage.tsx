import React, { useEffect, useState } from 'react';
import { usersApi, StaffUser } from '../../api/users.api';
import { academicsApi } from '../../api/academics.api';
import { useBranchStore } from '../../stores/branchStore';
import { filterMasterByBranch } from '../../utils/branchScope';
import { PaginationMeta } from '../../types/api.types';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatDate } from '../../utils/formatters';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';
import { UserPlus, Users, Mail, Phone, Building, Shield, Power, Edit, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';

export const StaffUsersPage: React.FC = () => {
  const { currentBranchId, branches } = useBranchStore();
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [expertiseCourses, setExpertiseCourses] = useState<string[]>([]);
  const [dailyLimit, setDailyLimit] = useState<number>(10);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null);

  const { register, handleSubmit, reset } = useForm<{
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    password: string;
    roleId: string;
    branchId: string;
  }>();

  const fetchUsers = async (page = 1, query = search, role = roleFilter) => {
    setIsLoading(true);
    try {
      const res = await usersApi.getAll({
        page,
        limit: pagination.limit,
        search: query.trim() || undefined,
        roleId: role || undefined,
        branchId: currentBranchId || undefined,
      });
      const raw = Array.isArray(res?.items) ? res.items : [];
      const branchUsers = currentBranchId
        ? raw.filter((u: any) => (u.branchId || u.branch?.id) === currentBranchId)
        : raw;
      setUsers(branchUsers);
      if (res?.pagination) setPagination(res.pagination);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    usersApi
      .getRoles()
      .then((res) => setRoles(Array.isArray(res) ? res : []))
      .catch(() => setRoles([]));
    academicsApi.getCourses({ limit: 100 }).then((res: any) => {
      setCourses(filterMasterByBranch(res.items || [], 'course', currentBranchId, branches));
    }).catch(() => {});
  }, [currentBranchId]);

  useEffect(() => {
    fetchUsers(1, search, roleFilter);
  }, [search, roleFilter, currentBranchId]);

  const handleOpenAdd = () => {
    const counsellorRole = roles.find((r) => r.slug === 'counsellor') || roles[0];
    reset({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      roleId: counsellorRole?.id || '',
      branchId: currentBranchId || branches[0]?.id || '',
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (data: any) => {
    if (!data.firstName?.trim() || !data.lastName?.trim()) {
      toast.error('First Name and Last Name are required');
      return;
    }
    if (data.phone?.trim() && !/^\d{10}$/.test(data.phone.trim())) {
      toast.error('Mobile number must be exactly 10 digits');
      return;
    }
    if (!editingUser && (!data.password || data.password.length < 6)) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (editingUser && data.password?.trim() && data.password.trim().length < 6) {
      toast.error('New password must be at least 6 characters');
      return;
    }
    if (!data.roleId || !data.branchId) {
      toast.error('Please select both Role and Branch');
      return;
    }

    const expertiseTag = `[EXPERTISE:${JSON.stringify({ courses: expertiseCourses, dailyLimit: Number(dailyLimit) || 10 })}]`;
    const cleanNotes = (data.notes || '').replace(/\[EXPERTISE:.*?\]/g, '').trim();
    const finalNotes = cleanNotes ? `${cleanNotes} ${expertiseTag}` : expertiseTag;

    try {
      if (editingUser) {
        await usersApi.update(editingUser.id, {
          firstName: data.firstName.trim(),
          lastName: data.lastName.trim(),
          email: data.email.trim(),
          phone: data.phone?.trim() || undefined,
          roleId: data.roleId,
          branchId: data.branchId,
          notes: finalNotes,
          ...(data.password?.trim() ? { password: data.password.trim() } : {}),
        });
        try {
          const map = JSON.parse(localStorage.getItem('vats_counsellor_expertise') || '{}');
          const entry = { courses: expertiseCourses, dailyLimit: Number(dailyLimit) || 10 };
          map[editingUser.id] = entry;
          map[data.email.trim().toLowerCase()] = entry;
          localStorage.setItem('vats_counsellor_expertise', JSON.stringify(map));
        } catch {}
        toast.success('Staff details updated successfully');
        setEditingUser(null);
        setIsModalOpen(false);
        fetchUsers(pagination.page);
        return;
      }
      const createdUser: any = await usersApi.create({
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email: data.email.trim(),
        phone: data.phone?.trim() || undefined,
        password: data.password,
        roleId: data.roleId,
        branchId: data.branchId,
        isActive: true,
        notes: finalNotes,
      });
      try {
        const map = JSON.parse(localStorage.getItem('vats_counsellor_expertise') || '{}');
        const entry = { courses: expertiseCourses, dailyLimit: Number(dailyLimit) || 10 };
        if (createdUser?.id) map[createdUser.id] = entry;
        map[data.email.trim().toLowerCase()] = entry;
        localStorage.setItem('vats_counsellor_expertise', JSON.stringify(map));
      } catch {}
      toast.success('Staff member created and linked to branch successfully!');
      setIsModalOpen(false);
      reset();
      fetchUsers(1);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const handleToggleStatus = async (user: StaffUser) => {
    try {
      await usersApi.updateStatus(user.id, !user.isActive);
      toast.success(`User ${user.isActive ? 'deactivated' : 'activated'} successfully`);
      fetchUsers(pagination.page);
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const columns: Column<StaffUser>[] = [
    {
      header: 'Staff Name & Contact',
      cell: (row) => (
        <div>
          <span className="font-semibold text-surface-900">
            {row.firstName} {row.lastName}
          </span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-surface-500 mt-0.5">
            <span className="flex items-center gap-1">
              <Mail className="w-3 h-3 text-surface-400" />
              {row.email}
            </span>
            {row.phone && (
              <span className="flex items-center gap-1">
                <Phone className="w-3 h-3 text-surface-400" />
                {row.phone}
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      header: 'Role',
      cell: (row) => (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brandBlue/10 text-brandBlue">
          <Shield className="w-3 h-3" />
          {row.role?.name || 'Staff'}
        </span>
      ),
    },
    {
      header: 'Assigned Branch',
      cell: (row) => (
        <span className="inline-flex items-center gap-1.5 text-xs text-surface-700 font-medium">
          <Building className="w-3.5 h-3.5 text-surface-400" />
          {row.branch?.name || 'All Branches'}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (row) => <StatusBadge status={row.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      header: 'Joined',
      cell: (row) => formatDate(row.createdAt),
    },
    {
      header: 'Actions',
      cell: (row) => (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setEditingUser(row);
              let parsedCourses: string[] = [];
              let parsedLimit = 10;
              try {
                const map = JSON.parse(localStorage.getItem('vats_counsellor_expertise') || '{}');
                const saved = map[row.id] || (row.email ? map[row.email.toLowerCase()] : null);
                if (saved) {
                  parsedCourses = saved.courses || [];
                  parsedLimit = Number(saved.dailyLimit) || 10;
                }
              } catch {}
              const match = ((row as any).notes || '').match(/\[EXPERTISE:(.*?)\]/);
              if (match && parsedCourses.length === 0) {
                try {
                  const p = JSON.parse(match[1]);
                  parsedCourses = p.courses || [];
                  parsedLimit = Number(p.dailyLimit) || 10;
                } catch {}
              }
              setExpertiseCourses(parsedCourses);
              setDailyLimit(parsedLimit);
              reset({
                firstName: row.firstName,
                lastName: row.lastName,
                email: row.email,
                phone: row.phone || '',
                password: '',
                roleId: row.role?.id || '',
                branchId: row.branch?.id || currentBranchId || branches[0]?.id || '',
              });
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border border-surface-200 text-surface-700 hover:bg-surface-100 transition-colors"
            title="Edit Staff Details"
          >
            <Edit className="w-3.5 h-3.5 text-brandBlue" />
            <span>Edit</span>
          </button>
          <button
            onClick={() => handleToggleStatus(row)}
          disabled={row.role?.slug === 'super_admin'}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
            row.role?.slug === 'super_admin'
              ? 'opacity-40 cursor-not-allowed border-surface-200 text-surface-400'
              : row.isActive
                ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
                : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
          }`}
          title={row.role?.slug === 'super_admin' ? 'Protected account' : row.isActive ? 'Deactivate' : 'Activate'}
        >
          <Power className="w-3.5 h-3.5" />
          <span>{row.isActive ? 'Deactivate' : 'Activate'}</span>
        </button>
        <button
          disabled={row.role?.slug === 'super_admin'}
          onClick={async () => {
            if (!window.confirm(`Are you sure you want to delete ${row.firstName} ${row.lastName}?`)) return;
            try {
              await usersApi.delete(row.id);
              toast.success('Staff member deleted successfully');
              fetchUsers(pagination.page);
            } catch (err: any) {
              toast.error(extractApiError(err));
            }
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          title={row.role?.slug === 'super_admin' ? 'Protected account' : 'Delete Staff'}
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-brandBlue" />
            <span>Staff &amp; Counsellors Directory</span>
          </h1>
          <p className="text-xs text-surface-500 mt-0.5">
            Create Counsellors, Branch Managers, Accountants &amp; Admins and assign them to branches for Lead routing
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-2 px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Staff / Counsellor</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-2xl border border-surface-200 shadow-xs">
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-1.5 text-xs font-medium bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue"
        >
          <option value="">All Roles</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={users}
        pagination={pagination}
        isLoading={isLoading}
        onPageChange={(p) => fetchUsers(p)}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search staff by name, email or mobile..."
        emptyTitle="No staff members found"
      />

      {/* Add Staff / Counsellor Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingUser ? 'Edit Staff / Counsellor' : 'Add New Staff / Counsellor'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">First Name *</label>
              <input
                type="text"
                {...register('firstName', { required: true })}
                placeholder="e.g. Priya"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Last Name *</label>
              <input
                type="text"
                {...register('lastName', { required: true })}
                placeholder="e.g. Sharma"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Email Address *</label>
              <input
                type="email"
                {...register('email', { required: true })}
                placeholder="counsellor@vatsacademy.com"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Mobile Number (10 digits)</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                {...register('phone', {
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                  },
                })}
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Login Password *</label>
            <input
              type="password"
              {...register('password', { required: true, minLength: 6 })}
              placeholder="Minimum 6 characters"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Assign Role *</label>
              <select
                {...register('roleId', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Select Role</option>
                {roles
                  .filter((r) => r.slug !== 'super_admin')
                  .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Assign Branch *</label>
              <select
                {...register('branchId', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Select Branch</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Username</label>
            <input
              type="text"
              {...register('username' as any)}
              placeholder="e.g. rahul.sharma"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-surface-50 rounded-xl border border-surface-200">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Course Expertise (For Auto-Routing)</label>
              <select
                value={expertiseCourses[0] || ''}
                onChange={(e) => setExpertiseCourses(e.target.value ? [e.target.value] : [])}
                className="w-full px-3 py-2 text-sm bg-white border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">All / General Courses</option>
                {courses.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Daily Enquiry Limit</label>
              <input
                type="number"
                min={1}
                max={100}
                value={dailyLimit}
                onChange={(e) => setDailyLimit(Math.max(1, Number(e.target.value) || 10))}
                className="w-full px-3 py-2 text-sm bg-white border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
              <p className="text-[10px] text-surface-500 mt-1">Default: 10 enquiries/day</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Notes</label>
            <textarea
              rows={2}
              {...register('notes' as any)}
              placeholder="Optional staff notes..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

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
              {editingUser ? 'Save Changes' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
