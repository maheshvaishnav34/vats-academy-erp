// ============================================================
//  src/modules/roles/roles.types.ts
//  TypeScript interfaces and DTOs for the Roles module.
// ============================================================

export interface CreateRoleDto {
  name: string;
  slug?: string;
  description?: string;
  permissionIds?: string[];
}

export interface UpdateRoleDto {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface AssignRolePermissionsDto {
  permissionIds: string[];
}

export interface RolesFilter {
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}
