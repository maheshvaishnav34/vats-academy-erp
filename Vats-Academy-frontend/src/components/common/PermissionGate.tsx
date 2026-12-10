import React from 'react';
import { usePermission } from '../../hooks/usePermission';
import { PermissionSlug, RoleSlug } from '../../types/auth.types';

interface PermissionGateProps {
  permission?: PermissionSlug;
  permissions?: PermissionSlug[];
  role?: RoleSlug;
  requireAll?: boolean;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export const PermissionGate: React.FC<PermissionGateProps> = ({
  permission,
  permissions,
  role,
  requireAll = false,
  fallback = null,
  children,
}) => {
  const { can, canAny, canAll, hasRole } = usePermission();

  if (role && !hasRole(role)) {
    return <>{fallback}</>;
  }

  if (permission && !can(permission)) {
    return <>{fallback}</>;
  }

  if (permissions && permissions.length > 0) {
    const hasPerm = requireAll ? canAll(permissions) : canAny(permissions);
    if (!hasPerm) {
      return <>{fallback}</>;
    }
  }

  return <>{children}</>;
};
