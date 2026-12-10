import { create } from 'zustand';
import { Branch } from '../types/auth.types';

interface BranchState {
  currentBranchId: string | null;
  currentBranchName: string;
  currentBranchCode: string;
  branches: Branch[];
  isAllBranches: boolean;

  setBranches: (branches: Branch[]) => void;
  setActiveBranch: (branch: Branch | null) => void;
  initializeBranch: (userBranch?: Branch | null) => void;
}

const STORAGE_KEYS = {
  ACTIVE_BRANCH_ID: 'va_erp_active_branch_id',
};

export const useBranchStore = create<BranchState>((set, get) => ({
  currentBranchId: null,
  currentBranchName: 'All Branches',
  currentBranchCode: 'ALL',
  branches: [],
  isAllBranches: true,

  setBranches: (branches) => {
    set({ branches });
  },

  setActiveBranch: (branch) => {
    if (!branch) {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_BRANCH_ID);
      set({
        currentBranchId: null,
        currentBranchName: 'All Branches',
        currentBranchCode: 'ALL',
        isAllBranches: true,
      });
      return;
    }

    localStorage.setItem(STORAGE_KEYS.ACTIVE_BRANCH_ID, branch.id);
    set({
      currentBranchId: branch.id,
      currentBranchName: branch.name,
      currentBranchCode: branch.code,
      isAllBranches: false,
    });
  },

  initializeBranch: (userBranch) => {
    const storedId = localStorage.getItem(STORAGE_KEYS.ACTIVE_BRANCH_ID);
    if (storedId) {
      const match = get().branches.find((b) => b.id === storedId);
      if (match) {
        set({
          currentBranchId: match.id,
          currentBranchName: match.name,
          currentBranchCode: match.code,
          isAllBranches: false,
        });
        return;
      }
    }

    if (userBranch) {
      set({
        currentBranchId: userBranch.id,
        currentBranchName: userBranch.name,
        currentBranchCode: userBranch.code,
        isAllBranches: false,
      });
    }
  },
}));
