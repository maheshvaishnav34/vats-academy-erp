import { apiClient, unwrap } from './axiosInstance';
import { AuthResponseData, SanitizedUser } from '../types/auth.types';

export const authApi = {
  login: async (credentials: { identifier: string; password: string }): Promise<AuthResponseData> => {
    return unwrap(apiClient.post('/auth/login', credentials));
  },

  register: async (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    password: string;
  }): Promise<AuthResponseData> => {
    return unwrap(apiClient.post('/auth/register', data));
  },

  logout: async (refreshToken?: string | null): Promise<void> => {
    await apiClient.post('/auth/logout', { refreshToken });
  },

  getProfile: async (): Promise<SanitizedUser> => {
    return unwrap(apiClient.get('/auth/profile'));
  },

  updateProfile: async (data: { firstName?: string; lastName?: string; phone?: string }): Promise<SanitizedUser> => {
    return unwrap(apiClient.patch('/auth/profile', data));
  },

  changePassword: async (data: { currentPassword: string; newPassword: string }): Promise<{ message: string }> => {
    return unwrap(apiClient.post('/auth/change-password', data));
  },

  forgotPassword: async (email: string): Promise<{ message: string }> => {
    return unwrap(apiClient.post('/auth/forgot-password', { email }));
  },

  resetPassword: async (data: { token: string; newPassword: string }): Promise<{ message: string }> => {
    return unwrap(apiClient.post('/auth/reset-password', data));
  },

  getUserPermissions: async (userId: string): Promise<{ permissions: string[]; roles: string[] }> => {
    return unwrap(apiClient.get(`/users/${userId}/permissions`));
  },

  getUserBranches: async (userId: string): Promise<any[]> => {
    return unwrap(apiClient.get(`/users/${userId}/branches`));
  },
};
