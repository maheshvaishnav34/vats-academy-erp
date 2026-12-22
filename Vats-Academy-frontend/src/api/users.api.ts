import { apiClient, unwrap, unwrapPaginated } from './axiosInstance';
import { PaginatedResult } from '../types/api.types';

export interface StaffUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
  isActive: boolean;
  roleId?: string | null;
  branchId?: string | null;
  createdAt: string;
  role?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  branch?: {
    id: string;
    name: string;
    code: string;
  } | null;
}

export const usersApi = {
  getAll: async (params?: {
    search?: string;
    roleId?: string;
    branchId?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<StaffUser>> => {
    return unwrapPaginated(apiClient.get('/users', { params }));
  },

  create: async (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    password: string;
    roleId: string;
    branchId: string;
    isActive?: boolean;
    notes?: string;
  }): Promise<StaffUser> => {
    return unwrap(apiClient.post('/users', data));
  },

  update: async (id: string, data: Partial<StaffUser> & { roleId?: string; branchId?: string; password?: string; notes?: string }): Promise<StaffUser> => {
    return unwrap(apiClient.put(`/users/${id}`, data));
  },

  delete: async (id: string): Promise<void> => {
    return unwrap(apiClient.delete(`/users/${id}`));
  },

  updateStatus: async (id: string, isActive: boolean): Promise<StaffUser> => {
    return unwrap(apiClient.patch(`/users/${id}/status`, { isActive }));
  },

  getRoles: async (): Promise<any[]> => {
    return unwrap(apiClient.get('/roles'));
  },
};
