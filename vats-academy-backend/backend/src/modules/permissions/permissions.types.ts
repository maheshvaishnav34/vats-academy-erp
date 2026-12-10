// ============================================================
//  src/modules/permissions/permissions.types.ts
//  TypeScript interfaces and DTOs for the Permissions module.
// ============================================================

export interface CreatePermissionDto {
  name: string;
  slug?: string;
  module: string;
  action: string;
  description?: string;
}

export interface UpdatePermissionDto {
  name?: string;
  description?: string;
}

export interface PermissionsFilter {
  module?: string;
  action?: string;
  search?: string;
  page?: number;
  limit?: number;
}
