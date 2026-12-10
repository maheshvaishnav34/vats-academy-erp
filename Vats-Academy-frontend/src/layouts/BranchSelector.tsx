import React, { useEffect, useState } from 'react';
import { useBranch } from '../hooks/useBranch';
import { useAuthStore } from '../stores/authStore';
import { usePermission } from '../hooks/usePermission';
import { branchesApi } from '../api/branches.api';
import { Branch } from '../types/models.types';
import { Building2, ChevronDown, Check } from 'lucide-react';

export const BranchSelector: React.FC = () => {
  const { currentBranchId, currentBranchName, currentBranchCode, isAllBranches, switchBranch, setBranches, branches } = useBranch();
  const { isSuperAdmin, user } = useAuthStore();
  const { can } = usePermission();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // If branches are already loaded, avoid duplicate fetch requests
    if (branches.length > 0) return;

    // If super admin or has branches:view permission, load all system branches
    if (isSuperAdmin || can('branches:view')) {
      branchesApi
        .getAll({ limit: 100, isActive: true })
        .then((res: any) => {
          setBranches(res.items || []);
        })
        .catch((err: any) => {
          console.error('Failed to load branches:', err);
        });
    } else if (user?.branch) {
      // Regular branch-scoped staff locked to their assigned branch
      setBranches([user.branch]);
    }
  }, [isSuperAdmin, user, can, setBranches, branches.length]);

  // If user is a single-branch regular staff and not super admin, show static badge instead of dropdown
  if (!isSuperAdmin && branches.length <= 1) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-100 rounded-lg text-xs font-medium text-surface-700 border border-surface-200">
        <Building2 className="w-4 h-4 text-brandBlue" />
        <span>{user?.branch?.name || currentBranchName}</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 bg-surface-100 hover:bg-surface-200 rounded-lg text-xs font-semibold text-surface-800 border border-surface-200 transition-colors"
      >
        <Building2 className="w-4 h-4 text-brandBlue" />
        <span className="truncate max-w-[140px] sm:max-w-[200px]">
          {isAllBranches ? 'All Branches (Consolidated)' : currentBranchName}
        </span>
        {currentBranchCode && !isAllBranches && (
          <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-bold bg-white text-brandBlue rounded border border-surface-200">
            {currentBranchCode}
          </span>
        )}
        <ChevronDown className="w-3.5 h-3.5 text-surface-400" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-surface-200/80 py-1.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-100">
            <div className="px-3 py-2 border-b border-surface-100 font-bold text-surface-400 uppercase tracking-wider text-[10px]">
              Switch Branch Scope
            </div>

            {/* Consolidated All-Branches Option for Super Admin */}
            {isSuperAdmin && (
              <button
                onClick={() => {
                  switchBranch(null);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-surface-50 transition-colors ${isAllBranches ? 'text-brandBlue font-bold bg-blue-50/50' : 'text-surface-700'
                  }`}
              >
                <span>All Branches (Consolidated)</span>
                {isAllBranches && <Check className="w-4 h-4 text-brandBlue" />}
              </button>
            )}

            <div className="max-h-60 overflow-y-auto">
              {branches.map((b: Branch) => (
                <button
                  key={b.id}
                  onClick={() => {
                    switchBranch(b);
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-surface-50 transition-colors ${currentBranchId === b.id ? 'text-brandBlue font-bold bg-blue-50/50' : 'text-surface-700'
                    }`}
                >
                  <div className="flex flex-col">
                    <span>{b.name}</span>
                    <span className="text-[10px] text-surface-400 font-normal">
                      {b.city ? `${b.city}, ${b.state}` : b.code}
                    </span>
                  </div>
                  {currentBranchId === b.id && <Check className="w-4 h-4 text-brandBlue" />}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
