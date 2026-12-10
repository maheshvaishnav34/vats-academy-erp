import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { usePermission } from '../hooks/usePermission';
import { PermissionSlug, RoleSlug } from '../types/auth.types';
import { ShieldX, Home, ArrowLeft } from 'lucide-react';

interface ProtectedRouteProps {
  requiredPermission?: PermissionSlug;
  requiredPermissions?: PermissionSlug[];
  requiredRole?: RoleSlug | string;
  requiredRoles?: (RoleSlug | string)[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  requiredPermission,
  requiredPermissions,
  requiredRole,
  requiredRoles,
}) => {
  const { isAuthenticated, isInitialized } = useAuthStore();
  const { can, canAny, hasRole } = usePermission();
  const location = useLocation();

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-50">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-brandBlue border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-surface-500 font-medium">Initializing ERP session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }

  // Permission Checks
  const hasPerm = requiredPermission ? can(requiredPermission) : true;
  const hasPermList = requiredPermissions ? canAny(requiredPermissions) : true;

  // Role Checks
  const hasSingleRole = requiredRole ? hasRole(requiredRole) : true;
  const hasRoleList = requiredRoles ? requiredRoles.some((r) => hasRole(r)) : true;

  if (!hasPerm || !hasPermList || !hasSingleRole || !hasRoleList) {
    const missingReason = requiredPermission || (requiredPermissions && requiredPermissions.join(', ')) || requiredRole || (requiredRoles && requiredRoles.join(', '));

    return (
      <div className="p-8 max-w-lg mx-auto mt-16 bg-white rounded-2xl border border-rose-200 shadow-sm text-center animate-in fade-in zoom-in-95 duration-150">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4 border border-rose-100">
          <ShieldX className="w-7 h-7 stroke-[1.75]" />
        </div>
        <h2 className="text-lg font-bold text-surface-900">403 Access Restricted</h2>
        <p className="text-xs text-surface-500 mt-2 leading-relaxed">
          Your current profile does not have authorization to view this section (<code className="font-mono text-xs bg-surface-100 text-surface-700 px-1.5 py-0.5 rounded border border-surface-200">{missingReason}</code>).
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            onClick={() => window.history.back()}
            className="px-3.5 py-2 bg-surface-100 hover:bg-surface-200 text-surface-700 text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Go Back</span>
          </button>
          <a
            href="/dashboard"
            className="px-3.5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-xs"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </a>
        </div>
      </div>
    );
  }

  return <Outlet />;
};
