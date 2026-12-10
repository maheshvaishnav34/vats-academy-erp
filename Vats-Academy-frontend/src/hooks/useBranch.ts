import { useBranchStore } from '../stores/branchStore';
import { useQueryClient } from '@tanstack/react-query';
import { Branch } from '../types/auth.types';

export function useBranch() {
  const queryClient = useQueryClient();
  const {
    currentBranchId,
    currentBranchName,
    currentBranchCode,
    branches,
    isAllBranches,
    setActiveBranch,
    setBranches,
  } = useBranchStore();

  const switchBranch = (branch: Branch | null) => {
    setActiveBranch(branch);
    // Invalidate all active queries to refresh data scoped to the new branch
    queryClient.invalidateQueries();
  };

  return {
    currentBranchId,
    currentBranchName,
    currentBranchCode,
    branches,
    isAllBranches,
    switchBranch,
    setBranches,
  };
}
