import { apiClient, unwrap, unwrapPaginated } from './axiosInstance';
import { Branch } from '../types/auth.types';
import { PaginatedResult } from '../types/api.types';

export const branchesApi = {
  getAll: async (params?: {
    search?: string;
    city?: string;
    state?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<Branch>> => {
    return unwrapPaginated(apiClient.get('/branches', { params }));
  },

  getById: async (id: string): Promise<Branch> => {
    return unwrap(apiClient.get(`/branches/${id}`));
  },

  create: async (data: Partial<Branch>): Promise<Branch> => {
    return unwrap(apiClient.post('/branches', data));
  },

  update: async (id: string, data: Partial<Branch>): Promise<Branch> => {
    return unwrap(apiClient.patch(`/branches/${id}`, data));
  },

  updateStatus: async (id: string, isActive: boolean): Promise<Branch> => {
    return unwrap(apiClient.patch(`/branches/${id}/status`, { isActive }));
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/branches/${id}`);
  },

  getBranchUsers: async (
    branchId: string,
    params?: { roleId?: string; search?: string; page?: number; limit?: number },
  ): Promise<PaginatedResult<any>> => {
    return unwrapPaginated(apiClient.get(`/branches/${branchId}/users`, { params }));
  },

  assignUser: async (branchId: string, data: { userId: string; isPrimary?: boolean }): Promise<any> => {
    return unwrap(apiClient.post(`/branches/${branchId}/users`, data));
  },

  removeUser: async (branchId: string, userId: string): Promise<void> => {
    await apiClient.delete(`/branches/${branchId}/users/${userId}`);
  },
};
