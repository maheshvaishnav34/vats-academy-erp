import React, { useEffect, useState } from 'react';
import { apiClient, unwrap, extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { Role } from '../../types/auth.types';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import {
  ShieldCheck,
  Shield,
  Globe,
  Building2,
  CreditCard,
  GraduationCap,
  Sparkles,
  Plus,
  Check,
  Search,
  Layers,
  ChevronRight,
  Trash2,
  Lock,
} from 'lucide-react';

interface PermissionItem {
  id: string;
  name: string;
  slug: string;
  module: string;
  action: string;
  description?: string;
}

// 6 Core Architectural Roles as defined in the Vats Academy Specification
const CORE_ROLE_PILLARS = [
  {
    slug: 'super_admin',
    name: 'Super Admin',
    scope: 'Complete System Control',
    icon: Shield,
    color: 'bg-purple-50 text-purple-700 border-purple-200',
    badge: 'bg-purple-100 text-purple-800',
    description: 'Unrestricted full control across all branches, modules, security logs, and system operations.',
  },
  {
    slug: 'admin',
    name: 'Admin',
    scope: 'Multi Branch Access',
    icon: Globe,
    color: 'bg-blue-50 text-blue-700 border-blue-200',
    badge: 'bg-blue-100 text-blue-800',
    description: 'System-wide administrator managing multiple branches, programs, sessions, and centralized master data.',
  },
  {
    slug: 'branch_manager',
    name: 'Branch Manager',
    scope: 'Branch Specific Access',
    icon: Building2,
    color: 'bg-amber-50 text-amber-700 border-amber-200',
    badge: 'bg-amber-100 text-amber-800',
    description: 'Autonomous control strictly isolated to assigned branch for student records, staff, and local admissions.',
  },
  {
    slug: 'accountant',
    name: 'Accounts Team',
    scope: 'Fee Management',
    icon: CreditCard,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    badge: 'bg-emerald-100 text-emerald-800',
    description: 'Manages fee structures, student allocations, installment tracking, payment collections, receipts, and refunds.',
  },
  {
    slug: 'admission_executive',
    name: 'Admission Desk',
    scope: 'Student Admissions',
    icon: GraduationCap,
    color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    badge: 'bg-indigo-100 text-indigo-800',
    description: 'Lead generation, prospect counselling, application processing, document verification, and admission conversion.',
  },
  {
    slug: 'custom',
    name: 'Custom Roles',
    scope: 'Dynamic Permissions',
    icon: Sparkles,
    color: 'bg-rose-50 text-rose-700 border-rose-200',
    badge: 'bg-rose-100 text-rose-800',
    description: 'Create bespoke operational roles (e.g. Telecaller, Exam In-charge, Auditor) with tailored module permissions.',
  },
];

export const RolesMatrixPage: React.FC = () => {
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [rolePermissions, setRolePermissions] = useState<PermissionItem[]>([]);
  const [allPermissions, setAllPermissions] = useState<PermissionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModuleFilter, setSelectedModuleFilter] = useState('ALL');

  // Custom Role Creation Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleSlug, setNewRoleSlug] = useState('');
  const [newRoleDesc, setNewRoleDesc] = useState('');
  const [selectedPermIds, setSelectedPermIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Role Confirmation State
  const [deleteRoleTarget, setDeleteRoleTarget] = useState<Role | null>(null);
  const [isDeletingRole, setIsDeletingRole] = useState(false);

  // Fetch Roles
  const fetchRoles = async () => {
    try {
      const data: any = await unwrap(apiClient.get('/roles'));
      const items = Array.isArray(data) ? data : data.items || [];
      setRoles(items);
      if (items.length > 0 && !selectedRole) {
        setSelectedRole(items[0]);
      }
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  // Fetch All Master Permissions
  const fetchAllPermissions = async () => {
    try {
      const data: any = await unwrap(apiClient.get('/permissions?limit=250'));
      const items = Array.isArray(data) ? data : data.permissions || [];
      setAllPermissions(items);
    } catch (err) {
      console.warn('Could not load master permissions list:', err);
    }
  };

  useEffect(() => {
    setIsLoading(true);
    Promise.all([fetchRoles(), fetchAllPermissions()]).finally(() => setIsLoading(false));
  }, []);

  // Fetch permissions for selected role
  useEffect(() => {
    if (!selectedRole) return;
    unwrap(apiClient.get(`/roles/${selectedRole.id}/permissions`))
      .then((data: any) => {
        const perms = data.permissions || data || [];
        setRolePermissions(perms.map((p: any) => p.permission || p));
      })
      .catch((err) => {
        console.error('Error fetching role permissions:', err);
      });
  }, [selectedRole]);

  // Handle Custom Role Creation
  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) {
      toast.error('Role name is required');
      return;
    }

    const slug =
      newRoleSlug.trim() ||
      newRoleName
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_');

    setIsSubmitting(true);
    try {
      if (editingRole) {
        await apiClient.put(`/roles/${editingRole.id}/permissions`, {
          permissionIds: selectedPermIds,
        });
        toast.success(`Role "${editingRole.name}" updated successfully!`);
        setIsCreateModalOpen(false);
        setEditingRole(null);
        setNewRoleName('');
        setNewRoleSlug('');
        setNewRoleDesc('');
        setSelectedPermIds([]);
        await fetchRoles();
        const updatedPerms = allPermissions.filter((p) => selectedPermIds.includes(p.id));
        setRolePermissions(updatedPerms);
        return;
      }

      const createdRole: any = await unwrap(
        apiClient.post('/roles', {
          name: newRoleName.trim(),
          slug,
          description: newRoleDesc.trim() || 'Custom Dynamic Role',
          permissionIds: selectedPermIds,
        }),
      );

      toast.success(`Custom Role "${createdRole.name}" created successfully!`);
      setIsCreateModalOpen(false);
      setNewRoleName('');
      setNewRoleSlug('');
      setNewRoleDesc('');
      setSelectedPermIds([]);
      await fetchRoles();
      setSelectedRole(createdRole);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete Role
  const handleDeleteRole = async () => {
    if (!deleteRoleTarget) return;
    setIsDeletingRole(true);
    try {
      await unwrap(apiClient.delete(`/roles/${deleteRoleTarget.id}`));
      toast.success(`Role "${deleteRoleTarget.name}" deleted successfully!`);
      const updatedRoles = roles.filter((r) => r.id !== deleteRoleTarget.id);
      setRoles(updatedRoles);
      if (selectedRole?.id === deleteRoleTarget.id) {
        setSelectedRole(updatedRoles[0] || null);
      }
      setDeleteRoleTarget(null);
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setIsDeletingRole(false);
    }
  };

  // Filter permissions in right panel
  const filteredPermissions = rolePermissions.filter((p) => {
    const matchSearch =
      !searchTerm ||
      p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.slug?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.module?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchModule = selectedModuleFilter === 'ALL' || p.module === selectedModuleFilter;
    return matchSearch && matchModule;
  });

  // Extract unique modules
  const availableModules = Array.from(new Set(rolePermissions.map((p) => p.module).filter(Boolean)));

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Role-Based Access Control (RBAC)</h1>
          <p className="text-xs text-surface-500 mt-0.5">
            Architecture-compliant security authorization, multi-branch boundaries & dynamic permissions
          </p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Create Custom Role</span>
        </button>
      </div>

      {/* =========================================================================
          SECTION 1: 6 CORE RBAC PILLARS (Directly matching User's Architecture Slide)
         ========================================================================= */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-surface-500 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-brandBlue" />
            <span>Core Architectural User Roles</span>
          </h2>
          <span className="text-[11px] text-surface-400 font-medium">As specified in Vats Academy Wireframe & Spec</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {CORE_ROLE_PILLARS.map((pillar) => {
            const IconComponent = pillar.icon;
            // Match with database role if exists
            const matchedDbRole = roles.find(
              (r) =>
                r.slug === pillar.slug ||
                (pillar.slug === 'accountant' && (r.slug === 'accountant' || r.name.toLowerCase().includes('account'))) ||
                (pillar.slug === 'admission_executive' &&
                  (r.slug === 'admission_executive' || r.name.toLowerCase().includes('admission'))),
            );

            const isSelected = selectedRole?.id === matchedDbRole?.id;

            return (
              <div
                key={pillar.slug}
                onClick={() => {
                  if (matchedDbRole) setSelectedRole(matchedDbRole);
                  else if (pillar.slug === 'custom') setIsCreateModalOpen(true);
                }}
                className={`p-4 rounded-2xl border transition-all cursor-pointer relative overflow-hidden group ${isSelected
                    ? 'border-brandBlue ring-2 ring-brandBlue/20 shadow-md bg-white'
                    : 'border-surface-200 bg-white hover:border-surface-300 hover:shadow-xs'
                  }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${pillar.color}`}>
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-surface-900 group-hover:text-brandBlue transition-colors">
                        {pillar.name}
                      </h3>
                      <span className="text-[11px] font-bold text-brandBlue block mt-0.5">
                        &bull; {pillar.scope}
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 text-surface-400 transition-transform ${isSelected ? 'rotate-90 text-brandBlue' : ''}`}
                  />
                </div>
                <p className="text-[11px] text-surface-500 mt-2.5 leading-relaxed">
                  {pillar.description}
                </p>
                {matchedDbRole && (
                  <div className="mt-3 pt-2.5 border-t border-surface-100 flex items-center justify-between text-[11px]">
                    <span className="text-surface-400 font-mono">slug: {matchedDbRole.slug}</span>
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${pillar.badge}`}>
                      {matchedDbRole.slug === 'super_admin' ? 'Unlimited (*)' : 'Active System Role'}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          SECTION 2: ROLES LIST & PERMISSIONS MATRIX EXPLORER
         ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        {/* Left Column: All Active System & Custom Roles */}
        <div className="bg-white rounded-2xl border border-surface-200 p-4 space-y-2 shadow-xs h-fit">
          <div className="flex items-center justify-between px-2 mb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400">
              System & Custom Roles ({roles.length})
            </h3>
          </div>

          <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
            {roles.map((r) => {
              const isSelected = selectedRole?.id === r.id;
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedRole(r)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl text-left text-xs transition-all ${isSelected
                      ? 'bg-slate-900 text-white shadow-xs font-semibold'
                      : 'hover:bg-surface-50 text-surface-700 border border-transparent hover:border-surface-200'
                    }`}
                >
                  <div>
                    <span className="block font-bold">{r.name}</span>
                    <span className={`text-[10px] font-mono ${isSelected ? 'text-slate-300' : 'text-surface-400'}`}>
                      {r.description || r.slug}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {r.isSystem ? (
                      <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${isSelected ? 'bg-slate-800 text-slate-200' : 'bg-surface-100 text-surface-600'}`}>
                        System
                      </span>
                    ) : (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                        Custom
                      </span>
                    )}

                    {r.slug !== 'super_admin' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteRoleTarget(r);
                        }}
                        className={`p-1 rounded-lg transition-colors ml-0.5 ${isSelected
                            ? 'text-rose-300 hover:text-white hover:bg-rose-600/40'
                            : 'text-surface-400 hover:text-rose-600 hover:bg-rose-50'
                          }`}
                        title={`Delete ${r.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Granted Capabilities & Permissions Matrix */}
        <div className="md:col-span-2 bg-white rounded-2xl border border-surface-200 p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-surface-100 gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-surface-900">
                  {selectedRole?.name}
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 bg-surface-100 text-surface-600 rounded">
                  {selectedRole?.slug}
                </span>
              </div>
              <p className="text-xs text-brandBlue font-semibold mt-0.5">
                &bull; {selectedRole?.description || 'Active RBAC Role'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {selectedRole?.slug === 'super_admin' ? (
                <span className="px-3 py-1 bg-purple-100 text-purple-800 text-xs font-bold rounded-full w-fit flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Full System Control (*)</span>
                </span>
              ) : (
                <>
                  <span className="px-3 py-1 bg-blue-50 text-brandBlue text-xs font-bold rounded-full w-fit">
                    {rolePermissions.length} Active Permissions
                  </span>
                  {selectedRole && selectedRole.slug !== 'super_admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRole(selectedRole);
                        setNewRoleName(selectedRole.name);
                        setNewRoleSlug(selectedRole.slug);
                        setNewRoleDesc(selectedRole.description || '');
                        setSelectedPermIds(rolePermissions.map((p) => p.id));
                        setIsCreateModalOpen(true);
                      }}
                      className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      <span>Edit Role</span>
                    </button>
                  )}
                  {selectedRole && selectedRole.slug !== 'super_admin' && (
                    <button
                      type="button"
                      onClick={() => setDeleteRoleTarget(selectedRole)}
                      className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 hover:border-rose-300 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      title={`Delete Role "${selectedRole.name}"`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Role</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {selectedRole?.slug === 'super_admin' ? (
            <div className="p-6 bg-purple-50/60 border border-purple-200 rounded-2xl text-xs text-purple-900 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-purple-950">
                <ShieldCheck className="w-5 h-5 text-purple-600" />
                <span>Complete System Control Granted</span>
              </div>
              <p className="leading-relaxed">
                The <strong>Super Admin</strong> role bypasses individual permission checking at both API middleware and database ORM levels. It possesses unrestricted access to all endpoints, modules, multi-branch consolidations, financial audits, and security configuration.
              </p>
            </div>
          ) : (
            <>
              {/* Permission Filters */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-surface-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search permissions..."
                    className="w-full pl-8 pr-3 py-1.5 bg-surface-50 border border-surface-200 rounded-lg text-xs focus:outline-none"
                  />
                </div>

                {availableModules.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto w-full py-1">
                    <button
                      onClick={() => setSelectedModuleFilter('ALL')}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold shrink-0 transition-colors ${selectedModuleFilter === 'ALL'
                          ? 'bg-slate-900 text-white'
                          : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                        }`}
                    >
                      All Modules
                    </button>
                    {availableModules.map((mod) => (
                      <button
                        key={mod}
                        onClick={() => setSelectedModuleFilter(mod)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold shrink-0 transition-colors uppercase ${selectedModuleFilter === mod
                            ? 'bg-brandBlue text-white'
                            : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                          }`}
                      >
                        {mod}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Permissions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[500px] overflow-y-auto pr-1">
                {filteredPermissions.length > 0 ? (
                  filteredPermissions.map((perm, idx) => (
                    <div
                      key={perm.id || idx}
                      className="p-2.5 bg-surface-50 rounded-xl border border-surface-200 flex items-center gap-2.5 text-xs hover:border-surface-300 transition-colors"
                    >
                      <div className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                      <div className="truncate flex-1">
                        <span className="font-mono text-surface-900 text-[11px] font-semibold block truncate">
                          {perm.slug || `${perm.module}:${perm.action}`}
                        </span>
                        <span className="text-[10px] text-surface-400 capitalize">
                          {perm.module} &bull; {perm.action}
                        </span>
                      </div>
                      {selectedRole && selectedRole.slug !== 'super_admin' && (() => {
                        const isAssigned = rolePermissions.some((p) => p.id === perm.id);
                        return (
                          <button
                            type="button"
                            onClick={async () => {
                              const updated = isAssigned
                                ? rolePermissions.filter((p) => p.id !== perm.id)
                                : [...rolePermissions, perm];
                              try {
                                await apiClient.put(`/roles/${selectedRole.id}/permissions`, {
                                  permissionIds: updated.map((p) => p.id),
                                });
                                setRolePermissions(updated);
                                fetchRoles();
                                toast.success(`Permission ${perm.slug || perm.module} set to ${isAssigned ? 'No' : 'Yes'}`);
                              } catch (err) {
                                toast.error(extractApiError(err));
                              }
                            }}
                            className={`px-2 py-0.5 text-[10px] font-bold rounded transition-colors cursor-pointer shrink-0 ${isAssigned
                                ? 'bg-emerald-100 text-emerald-700 hover:bg-rose-100 hover:text-rose-700'
                                : 'bg-rose-100 text-rose-700 hover:bg-emerald-100 hover:text-emerald-700'
                              }`}
                            title="Click to toggle Yes / No"
                          >
                            {isAssigned ? 'Yes' : 'No'}
                          </button>
                        );
                      })()}
                    </div>
                  ))
                ) : (
                  <div className="col-span-2 text-center py-10 text-xs text-surface-400">
                    No permissions match the selected filter.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* =========================================================================
          SECTION 3: CREATE CUSTOM ROLE MODAL
         ========================================================================= */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create Custom Role with Dynamic Permissions"
        maxWidth="2xl"
      >
        <form onSubmit={handleCreateRole} className="space-y-4 text-xs">
          <p className="text-surface-500">
            Define a custom operational role for your academy and select the exact granular module permissions.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-surface-700 mb-1">Role Name *</label>
              <input
                type="text"
                required
                value={newRoleName}
                onChange={(e) => {
                  setNewRoleName(e.target.value);
                  setNewRoleSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]/g, '_')
                      .replace(/_+/g, '_'),
                  );
                }}
                placeholder="e.g. Telecaller / Exam Coordinator"
                className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-surface-700 mb-1">Role Slug (Key) *</label>
              <input
                type="text"
                required
                value={newRoleSlug}
                onChange={(e) => setNewRoleSlug(e.target.value)}
                placeholder="e.g. telecaller"
                className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl font-mono focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-surface-700 mb-1">Role Scope / Description</label>
            <input
              type="text"
              value={newRoleDesc}
              onChange={(e) => setNewRoleDesc(e.target.value)}
              placeholder="e.g. Handles telecalling and lead qualification"
              className="w-full px-3 py-2 bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          {/* Granular Permission Checklist */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold text-surface-700">
                Assign Granular Permissions ({selectedPermIds.length} selected)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPermIds(allPermissions.map((p) => p.id))}
                  className="text-brandBlue hover:underline text-[11px] font-semibold"
                >
                  Select All
                </button>
                <span>&bull;</span>
                <button
                  type="button"
                  onClick={() => setSelectedPermIds([])}
                  className="text-surface-500 hover:underline text-[11px]"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="border border-surface-200 rounded-xl p-3 max-h-60 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 bg-surface-50">
              {allPermissions.map((p) => {
                const isChecked = selectedPermIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors text-xs border ${isChecked ? 'bg-blue-50 border-blue-200 text-blue-900' : 'bg-white border-surface-100 hover:bg-surface-100 text-surface-700'
                      }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => {
                        setSelectedPermIds((prev) =>
                          isChecked ? prev.filter((id) => id !== p.id) : [...prev, p.id],
                        );
                      }}
                      className="rounded border-surface-300 text-brandBlue focus:ring-brandBlue"
                    />
                    <div className="truncate">
                      <span className="font-mono text-[11px] font-bold block truncate">{p.slug}</span>
                      <span className="text-[10px] text-surface-400 capitalize">{p.name || p.module}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-4 py-2 bg-surface-100 hover:bg-surface-200 text-surface-700 rounded-xl font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white rounded-xl font-semibold shadow-xs flex items-center gap-1.5"
            >
              {isSubmitting ? (
                <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>Create Role</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Role Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteRoleTarget)}
        onClose={() => setDeleteRoleTarget(null)}
        onConfirm={handleDeleteRole}
        title="Delete Role"
        message={`Are you sure you want to permanently delete the role "${deleteRoleTarget?.name}" (${deleteRoleTarget?.slug})? All assigned capabilities will be revoked. Note: Roles with active assigned users cannot be deleted.`}
        confirmLabel={isDeletingRole ? 'Deleting...' : 'Delete Role'}
        isDanger
      />
    </div>
  );
};
