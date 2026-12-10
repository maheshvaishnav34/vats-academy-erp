import { create } from 'zustand';
import axios from 'axios';
import { SanitizedUser, AuthTokens } from '../types/auth.types';

interface AuthState {
  user: SanitizedUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  permissions: string[];
  roles: string[];
  isSuperAdmin: boolean;
  isAuthenticated: boolean;
  isInitialized: boolean;

  setAuth: (user: SanitizedUser, tokens: AuthTokens, permissions?: string[], roles?: string[]) => void;
  setTokens: (tokens: Partial<AuthTokens>) => void;
  setPermissions: (permissions: string[], roles?: string[]) => void;
  updateUser: (user: Partial<SanitizedUser>) => void;
  logout: () => void;
  initializeFromStorage: () => Promise<void>;
}

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'va_erp_at',
  REFRESH_TOKEN: 'va_erp_rt',
  USER_CACHE: 'va_erp_user',
  PERMS_CACHE: 'va_erp_perms',
};

// Default fallback permissions matching prisma/seed.ts for regular roles
const DEFAULT_ROLE_PERMS: Record<string, string[]> = {
  super_admin: ['*'],
  admin: ['*'],
  branch_manager: [
    'branches:view', 'branches:edit', 'branches:assign',
    'students:view', 'students:create', 'students:edit', 'students:export', 'students:transfer', 'students:status',
    'leads:view', 'leads:create', 'leads:edit', 'leads:assign', 'leads:export',
    'counselling:view', 'counselling:create', 'counselling:edit', 'counselling:assign',
    'admissions:view', 'admissions:create', 'admissions:edit', 'admissions:approve', 'admissions:reject', 'admissions:export',
    'universities:view', 'colleges:view', 'courses:view', 'academic-sessions:view', 'intakes:view', 'dashboard:view'
  ],
  counsellor: [
    'leads:view', 'leads:create', 'leads:edit', 'leads:assign', 'leads:export',
    'counselling:view', 'counselling:create', 'counselling:edit', 'counselling:assign',
    'admissions:view', 'admissions:create', 'admissions:edit',
    'students:view', 'students:create', 'students:edit',
    'universities:view', 'colleges:view', 'courses:view', 'academic-sessions:view', 'intakes:view', 'dashboard:view'
  ],
  admission_executive: [
    'admissions:view', 'admissions:create', 'admissions:edit', 'admissions:approve', 'admissions:reject', 'admissions:export',
    'leads:view', 'leads:create', 'leads:edit',
    'counselling:view', 'counselling:create',
    'students:view', 'students:create', 'students:edit',
    'universities:view', 'colleges:view', 'courses:view', 'academic-sessions:view', 'intakes:view', 'dashboard:view'
  ],
  accountant: [
    'payments:view', 'payments:create', 'payments:edit', 'payments:export', 'payments:refund',
    'receipts:view', 'receipts:create', 'receipts:export',
    'refunds:view', 'refunds:create', 'refunds:approve', 'refunds:reject', 'refunds:refund',
    'fee-structures:view', 'fee-structures:create', 'fee-structures:edit',
    'courses:view', 'academic-sessions:view', 'dashboard:view'
  ],
  student: [
    'courses:view', 'universities:view', 'colleges:view', 'academic-sessions:view', 'intakes:view',
    'payments:view', 'receipts:view', 'documents:view', 'dashboard:view'
  ]
};

const getInitialAuthState = () => {
  try {
    const storedAt = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) || sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    const storedRt = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    const storedUser = localStorage.getItem(STORAGE_KEYS.USER_CACHE);
    const storedPerms = localStorage.getItem(STORAGE_KEYS.PERMS_CACHE);

    if (storedRt && storedUser) {
      const user = JSON.parse(storedUser);
      const permissions = storedPerms ? JSON.parse(storedPerms) : [];
      const roleSlug = user.role?.slug || 'student';

      return {
        user,
        accessToken: storedAt || null,
        refreshToken: storedRt,
        permissions: permissions.length > 0 ? permissions : (DEFAULT_ROLE_PERMS[roleSlug] || []),
        roles: [roleSlug],
        isSuperAdmin: roleSlug === 'super_admin',
        isAuthenticated: true,
        isInitialized: Boolean(storedAt),
      };
    }
  } catch (e) {
    console.error('Failed to parse cached auth state:', e);
  }

  return {
    user: null,
    accessToken: null,
    refreshToken: null,
    permissions: [],
    roles: [],
    isSuperAdmin: false,
    isAuthenticated: false,
    isInitialized: true,
  };
};

const initialAuth = getInitialAuthState();

export const useAuthStore = create<AuthState>((set, get) => ({
  user: initialAuth.user,
  accessToken: initialAuth.accessToken,
  refreshToken: initialAuth.refreshToken,
  permissions: initialAuth.permissions,
  roles: initialAuth.roles,
  isSuperAdmin: initialAuth.isSuperAdmin,
  isAuthenticated: initialAuth.isAuthenticated,
  isInitialized: initialAuth.isInitialized,

  setAuth: (user, tokens, permissions, roles) => {
    const roleSlug = user.role?.slug || 'student';
    const isSuper = roleSlug === 'super_admin';
    const computedPerms = permissions || DEFAULT_ROLE_PERMS[roleSlug] || [];
    const computedRoles = roles || [roleSlug];

    if (tokens.accessToken) {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken);
      sessionStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken);
    }
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken);
    localStorage.setItem(STORAGE_KEYS.USER_CACHE, JSON.stringify(user));
    localStorage.setItem(STORAGE_KEYS.PERMS_CACHE, JSON.stringify(computedPerms));

    set({
      user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      permissions: computedPerms,
      roles: computedRoles,
      isSuperAdmin: isSuper,
      isAuthenticated: true,
      isInitialized: true,
    });
  },

  setTokens: (tokens) => {
    if (tokens.accessToken) {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken);
      sessionStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken);
    }
    if (tokens.refreshToken) {
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken);
    }
    set((state) => ({
      accessToken: tokens.accessToken ?? state.accessToken,
      refreshToken: tokens.refreshToken ?? state.refreshToken,
    }));
  },

  setPermissions: (permissions, roles) => {
    localStorage.setItem(STORAGE_KEYS.PERMS_CACHE, JSON.stringify(permissions));
    set((state) => ({
      permissions,
      roles: roles ?? state.roles,
    }));
  },

  updateUser: (partialUser) => {
    set((state) => {
      if (!state.user) return state;
      const updated = { ...state.user, ...partialUser };
      localStorage.setItem(STORAGE_KEYS.USER_CACHE, JSON.stringify(updated));
      return { user: updated };
    });
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    sessionStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER_CACHE);
    localStorage.removeItem(STORAGE_KEYS.PERMS_CACHE);

    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      permissions: [],
      roles: [],
      isSuperAdmin: false,
      isAuthenticated: false,
      isInitialized: true,
    });
  },

  initializeFromStorage: async () => {
    try {
      const storedAt = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) || sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      const storedRt = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
      const storedUser = localStorage.getItem(STORAGE_KEYS.USER_CACHE);
      const storedPerms = localStorage.getItem(STORAGE_KEYS.PERMS_CACHE);

      if (storedRt && storedUser) {
        const user = JSON.parse(storedUser);
        const permissions = storedPerms ? JSON.parse(storedPerms) : [];
        const roleSlug = user.role?.slug || 'student';

        if (storedAt) {
          set({
            user,
            accessToken: storedAt,
            refreshToken: storedRt,
            permissions: permissions.length > 0 ? permissions : (DEFAULT_ROLE_PERMS[roleSlug] || []),
            roles: [roleSlug],
            isSuperAdmin: roleSlug === 'super_admin',
            isAuthenticated: true,
            isInitialized: true,
          });
          return;
        }

        // Proactively refresh before allowing child components to render and make requests
        try {
          const res = await axios.post('/api/v1/auth/refresh', { refreshToken: storedRt });
          const newTokens = res.data?.data;
          if (newTokens?.accessToken) {
            localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, newTokens.accessToken);
            sessionStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, newTokens.accessToken);
            if (newTokens.refreshToken) {
              localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, newTokens.refreshToken);
            }
            set({
              user,
              accessToken: newTokens.accessToken,
              refreshToken: newTokens.refreshToken || storedRt,
              permissions: permissions.length > 0 ? permissions : (DEFAULT_ROLE_PERMS[roleSlug] || []),
              roles: [roleSlug],
              isSuperAdmin: roleSlug === 'super_admin',
              isAuthenticated: true,
              isInitialized: true,
            });
            return;
          }
        } catch {
          get().logout();
          return;
        }
      }
    } catch (e) {
      console.error('Failed to parse cached auth state:', e);
    }

    set({ isInitialized: true });
  },
}));
