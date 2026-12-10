// ============================================================
//  src/modules/branches/branches.types.ts
//  TypeScript interface definitions for the Branches module.
// ============================================================

export interface CreateBranchDto {
  name: string;
  code: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  phone?: string | null;
  email?: string | null;
  managerId?: string | null;
  isActive?: boolean;
}

export interface UpdateBranchDto {
  name?: string;
  code?: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  pincode?: string | null;
  phone?: string | null;
  email?: string | null;
  managerId?: string | null;
  isActive?: boolean;
}

export interface BranchStatusDto {
  isActive: boolean;
}

export interface AssignBranchUserDto {
  userId: string;
  isPrimary?: boolean;
}

export interface BranchesFilter {
  search?: string;
  city?: string;
  state?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
  skip?: number;
  take?: number;
  branchId?: string;
  accessibleBranchIds?: string[] | null;
}

export interface BranchUserFilter {
  search?: string;
  page?: number;
  limit?: number;
  skip?: number;
  take?: number;
}

export interface BranchManagerSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
}

export interface BranchEntity {
  id: string;
  name: string;
  code: string;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  pincode: string | null;
  phone: string | null;
  email: string | null;
  managerId: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  manager?: BranchManagerSummary | null;
  _count?: {
    users?: number;
    students?: number;
    leads?: number;
    userBranches?: number;
  };
}
