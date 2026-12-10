// ============================================================
//  src/modules/users/users.types.ts
//  TypeScript interfaces and DTOs for the Users & RBAC module.
// ============================================================

export interface RoleAssignmentItem {
  roleId: string;
  branchId?: string | null;
}

export interface AssignUserRolesDto {
  primaryRoleId?: string;
  roles?: RoleAssignmentItem[];
}

export interface AssignUserBranchesDto {
  branchIds: string[];
  primaryBranchId?: string;
}

export interface PermissionOverrideItem {
  permissionId: string;
  isGranted: boolean;
}

export interface AssignUserPermissionsDto {
  permissions: PermissionOverrideItem[];
}

export interface UsersFilter {
  search?: string;
  roleId?: string;
  branchId?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}
