// ============================================================
//  src/utils/branchScope.ts
//  Shared branch-isolation helper for Master Data records.
//  All legacy/untagged records automatically belong to
//  "Vats Academy – Head Office" (code: HQ).
// ============================================================

import { useAuthStore } from '../stores/authStore';

export type MasterScopeType =
  | 'univ'
  | 'college'
  | 'course'
  | 'session'
  | 'intake'
  | 'fee_struct';

const SCOPE_STORAGE_KEY = 'vats_branch_master_scope';

export function readScopeMap(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SCOPE_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function getHeadOfficeBranchId(
  branches: Array<{ id: string; code?: string; name?: string }> = [],
): string | null {
  const hq = branches.find(
    (b) =>
      b.code?.toUpperCase() === 'HQ' ||
      b.name?.toLowerCase().includes('head office'),
  );
  return hq?.id || null;
}

export function isMasterInActiveBranch(
  type: MasterScopeType,
  id: string,
  currentBranchId: string | null | undefined,
  branches: Array<{ id: string; code?: string; name?: string }> = [],
  itemBranchId?: string | null,
): boolean {
  const currentUser = useAuthStore.getState().user;
  const rawRole = currentUser?.role as any;
  const userRole = (typeof rawRole === 'string' ? rawRole : rawRole?.slug || rawRole?.name || '').toLowerCase();
  const isSuperAdmin = userRole === 'super_admin' || userRole === 'superadmin';
  const effectiveBranchId = currentBranchId || (!isSuperAdmin ? currentUser?.branchId : null);
  if (!effectiveBranchId) return true; // All Branches (Consolidated)
  if (itemBranchId) {
    return itemBranchId === effectiveBranchId;
  }
  const scopeMap = readScopeMap();
  const assignedBranchId = scopeMap[`${type}_${id}`];
  if (assignedBranchId) {
    return assignedBranchId === effectiveBranchId;
  }
  // Legacy/untagged records belong to Vats Academy – Head Office (HQ)
  const hqId = getHeadOfficeBranchId(branches);
  return Boolean(hqId && effectiveBranchId === hqId);
}

export function filterMasterByBranch<T extends { id: string; branchId?: string | null }>(
  items: T[],
  type: MasterScopeType,
  currentBranchId: string | null | undefined,
  branches: Array<{ id: string; code?: string; name?: string }> = [],
): T[] {
  return items.filter((item) =>
    isMasterInActiveBranch(type, item.id, currentBranchId, branches, item.branchId),
  );
}

export function tagMasterToBranch(
  type: MasterScopeType,
  id: string,
  branchId: string | null | undefined,
): void {
  if (!branchId || !id) return;
  try {
    const scopeMap = readScopeMap();
    scopeMap[`${type}_${id}`] = branchId;
    localStorage.setItem(SCOPE_STORAGE_KEY, JSON.stringify(scopeMap));
  } catch {
    // ignore storage errors
  }
}
