import { useAuthStore } from '../stores/authStore';
import { PermissionSlug, RoleSlug } from '../types/auth.types';

export function usePermission() {
  const { permissions, roles, isSuperAdmin, isAuthenticated } = useAuthStore();

  const can = (permission: PermissionSlug): boolean => {
    if (!isAuthenticated) return false;
    if (isSuperAdmin) return true;
    if (permissions.includes('*')) return true;
    return permissions.includes(permission);
  };

  const canAny = (permissionList: PermissionSlug[]): boolean => {
    if (!isAuthenticated) return false;
    if (isSuperAdmin) return true;
    if (permissions.includes('*')) return true;
    return permissionList.some((p) => permissions.includes(p));
  };

  const canAll = (permissionList: PermissionSlug[]): boolean => {
    if (!isAuthenticated) return false;
    if (isSuperAdmin) return true;
    if (permissions.includes('*')) return true;
    return permissionList.every((p) => permissions.includes(p));
  };

  const hasRole = (roleSlug: RoleSlug | string): boolean => {
    if (!isAuthenticated) return false;
    if (isSuperAdmin && roleSlug !== 'super_admin') return true;
    return roles.includes(roleSlug);
  };

  return {
    can,
    canAny,
    canAll,
    hasRole,
    isSuperAdmin,
    isAuthenticated,
    userRoles: roles,
  };
}
