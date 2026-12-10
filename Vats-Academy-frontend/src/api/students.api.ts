import { apiClient, unwrap, unwrapPaginated } from './axiosInstance';
import {
  Student,
  StudentStatus,
  StudentAddress,
  StudentGuardian,
  StudentAcademicHistory,
  StudentDocument,
  StudentNote,
  StudentBranchTransfer,
  StudentDashboardMetrics,
} from '../types/models.types';
import { PaginatedResult } from '../types/api.types';

export interface StudentFilterParams {
  search?: string;
  status?: string;
  branchId?: string;
  universityId?: string;
  collegeId?: string;
  courseId?: string;
  academicSessionId?: string;
  intakeId?: string;
  gender?: string;
  category?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export const studentsApi = {
  getDashboardMetrics: async (): Promise<StudentDashboardMetrics> => {
    return unwrap(apiClient.get('/students/dashboard'));
  },

  getAll: async (params?: StudentFilterParams): Promise<PaginatedResult<Student>> => {
    return unwrapPaginated(apiClient.get('/students', { params }));
  },

  getById: async (id: string): Promise<Student> => {
    return unwrap(apiClient.get(`/students/${id}`));
  },

  create: async (data: Partial<Student>): Promise<Student> => {
    return unwrap(apiClient.post('/students', data));
  },

  update: async (id: string, data: Partial<Student>): Promise<Student> => {
    return unwrap(apiClient.patch(`/students/${id}`, data));
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/students/${id}`);
  },

  restore: async (id: string): Promise<Student> => {
    return unwrap(apiClient.post(`/students/${id}/restore`));
  },

  updateStatus: async (id: string, status: StudentStatus | string, reason?: string): Promise<Student> => {
    return unwrap(apiClient.patch(`/students/${id}/status`, { status, reason }));
  },

  transferBranch: async (id: string, toBranchId: string, reason: string): Promise<Student> => {
    return unwrap(apiClient.post(`/students/${id}/transfer`, { toBranchId, reason }));
  },

  getTransferHistory: async (id: string): Promise<StudentBranchTransfer[]> => {
    return unwrap(apiClient.get(`/students/${id}/transfer-history`));
  },

  linkUser: async (id: string, userId: string): Promise<Student> => {
    return unwrap(apiClient.patch(`/students/${id}/link-user`, { userId }));
  },

  /* ─── Addresses ────────────────────────────────────────────── */
  getAddresses: async (studentId: string): Promise<StudentAddress[]> => {
    return unwrap(apiClient.get(`/students/${studentId}/addresses`));
  },

  createAddress: async (studentId: string, data: Partial<StudentAddress>): Promise<StudentAddress> => {
    return unwrap(apiClient.post(`/students/${studentId}/addresses`, data));
  },

  updateAddress: async (
    studentId: string,
    addressId: string,
    data: Partial<StudentAddress>
  ): Promise<StudentAddress> => {
    return unwrap(apiClient.patch(`/students/${studentId}/addresses/${addressId}`, data));
  },

  deleteAddress: async (studentId: string, addressId: string): Promise<void> => {
    await apiClient.delete(`/students/${studentId}/addresses/${addressId}`);
  },

  /* ─── Guardians ────────────────────────────────────────────── */
  getGuardians: async (studentId: string): Promise<StudentGuardian[]> => {
    return unwrap(apiClient.get(`/students/${studentId}/guardians`));
  },

  createGuardian: async (studentId: string, data: Partial<StudentGuardian>): Promise<StudentGuardian> => {
    return unwrap(apiClient.post(`/students/${studentId}/guardians`, data));
  },

  updateGuardian: async (
    studentId: string,
    guardianId: string,
    data: Partial<StudentGuardian>
  ): Promise<StudentGuardian> => {
    return unwrap(apiClient.patch(`/students/${studentId}/guardians/${guardianId}`, data));
  },

  deleteGuardian: async (studentId: string, guardianId: string): Promise<void> => {
    await apiClient.delete(`/students/${studentId}/guardians/${guardianId}`);
  },

  /* ─── Academic History ─────────────────────────────────────── */
  getAcademicHistory: async (studentId: string): Promise<StudentAcademicHistory[]> => {
    return unwrap(apiClient.get(`/students/${studentId}/academic-history`));
  },

  createAcademicHistory: async (
    studentId: string,
    data: Partial<StudentAcademicHistory>
  ): Promise<StudentAcademicHistory> => {
    return unwrap(apiClient.post(`/students/${studentId}/academic-history`, data));
  },

  updateAcademicHistory: async (
    studentId: string,
    historyId: string,
    data: Partial<StudentAcademicHistory>
  ): Promise<StudentAcademicHistory> => {
    return unwrap(apiClient.patch(`/students/${studentId}/academic-history/${historyId}`, data));
  },

  deleteAcademicHistory: async (studentId: string, historyId: string): Promise<void> => {
    await apiClient.delete(`/students/${studentId}/academic-history/${historyId}`);
  },

  /* ─── Documents ────────────────────────────────────────────── */
  getDocuments: async (studentId: string): Promise<StudentDocument[]> => {
    return unwrap(apiClient.get(`/students/${studentId}/documents`));
  },

  createDocument: async (
    studentId: string,
    data: {
      name: string;
      type: string;
      filePath: string;
      mimeType: string;
      size: number;
    } | any
  ): Promise<StudentDocument> => {
    const payload = {
      name: data.name || data.title || 'Document',
      type: data.type || 'other',
      filePath: data.filePath || data.fileUrl || 'uploads/doc',
      mimeType: data.mimeType || 'application/pdf',
      size: Number(data.size || data.fileSize || 1024),
    };
    return unwrap(apiClient.post(`/students/${studentId}/documents`, payload));
  },

  verifyDocument: async (
    studentId: string,
    docId: string,
    data: { status: 'verified' | 'rejected'; rejectionReason?: string } | { isVerified: boolean; remarks?: string }
  ): Promise<StudentDocument> => {
    const payload =
      'status' in data
        ? data
        : {
            status: (data.isVerified ? 'verified' : 'rejected') as 'verified' | 'rejected',
            rejectionReason: data.remarks || (!data.isVerified ? 'Document rejected by reviewer' : undefined),
          };
    return unwrap(apiClient.patch(`/students/${studentId}/documents/${docId}/verify`, payload));
  },

  deleteDocument: async (studentId: string, docId: string): Promise<void> => {
    await apiClient.delete(`/students/${studentId}/documents/${docId}`);
  },

  getDocumentDownloadUrl: (studentId: string, docId: string): string => {
    return `/api/v1/students/${studentId}/documents/${docId}/download`;
  },

  /* ─── Notes ────────────────────────────────────────────────── */
  getNotes: async (studentId: string): Promise<StudentNote[]> => {
    return unwrap(apiClient.get(`/students/${studentId}/notes`));
  },

  createNote: async (
    studentId: string,
    noteOrData: string | { content: string; title?: string; category?: string; isPrivate?: boolean }
  ): Promise<StudentNote> => {
    const payload =
      typeof noteOrData === 'string'
        ? { content: noteOrData, category: 'general' }
        : {
            content: noteOrData.content,
            title: noteOrData.title || undefined,
            category: noteOrData.category || 'general',
            isPrivate: noteOrData.isPrivate ?? false,
          };
    return unwrap(apiClient.post(`/students/${studentId}/notes`, payload));
  },

  updateNote: async (
    studentId: string,
    noteId: string,
    data: { content?: string; title?: string; category?: string; isPrivate?: boolean }
  ): Promise<StudentNote> => {
    return unwrap(apiClient.patch(`/students/${studentId}/notes/${noteId}`, data));
  },

  deleteNote: async (studentId: string, noteId: string): Promise<void> => {
    await apiClient.delete(`/students/${studentId}/notes/${noteId}`);
  },
};
