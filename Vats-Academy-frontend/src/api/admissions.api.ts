import { apiClient, unwrap, unwrapPaginated } from './axiosInstance';
import {
  Lead,
  LeadStatus,
  LeadFollowUp,
  LeadAssignment,
  CounsellingSession,
  Admission,
  AdmissionStatus,
  ApplicationDocument,
  AdmissionDashboardMetrics,
  Student,
} from '../types/models.types';
import { PaginatedResult } from '../types/api.types';

export interface LeadsFilterParams {
  search?: string;
  status?: LeadStatus | string;
  source?: string;
  priority?: string;
  branchId?: string;
  assignedToId?: string;
  counsellorId?: string;
  courseId?: string;
  universityId?: string;
  collegeId?: string;
  academicSessionId?: string;
  intakeId?: string;
  followUpPending?: boolean | string;
  overdueFollowUp?: boolean | string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface AdmissionsFilterParams {
  search?: string;
  status?: AdmissionStatus | string;
  branchId?: string;
  courseId?: string;
  universityId?: string;
  collegeId?: string;
  academicSessionId?: string;
  intakeId?: string;
  leadId?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const admissionsApi = {
  /* ─── 1. Leads / Enquiries ─────────────────────────────────── */
  getLeads: async (params?: LeadsFilterParams): Promise<PaginatedResult<Lead>> => {
    return unwrapPaginated(apiClient.get('/leads', { params }));
  },

  getLeadById: async (id: string): Promise<Lead> => {
    return unwrap(apiClient.get(`/leads/${id}`));
  },

  createLead: async (data: Partial<Lead>): Promise<Lead> => {
    return unwrap(apiClient.post('/leads', data));
  },

  updateLead: async (id: string, data: Partial<Lead>): Promise<Lead> => {
    return unwrap(apiClient.patch(`/leads/${id}`, data));
  },

  deleteLead: async (id: string): Promise<void> => {
    await apiClient.delete(`/leads/${id}`);
  },

  assignLead: async (
    id: string,
    dataOrCounsellorId: string | { assignedToId: string; reason?: string }
  ): Promise<LeadAssignment> => {
    const payload =
      typeof dataOrCounsellorId === 'string'
        ? { assignedToId: dataOrCounsellorId }
        : dataOrCounsellorId;
    return unwrap(apiClient.post(`/leads/${id}/assign`, payload));
  },

  getLeadAssignments: async (id: string): Promise<LeadAssignment[]> => {
    return unwrap(apiClient.get(`/leads/${id}/assignments`));
  },

  /* ─── 2. Follow-ups ────────────────────────────────────────── */
  getFollowUps: async (leadId: string): Promise<LeadFollowUp[]> => {
    return unwrap(apiClient.get(`/leads/${leadId}/follow-ups`));
  },

  scheduleFollowUp: async (
    leadId: string,
    data: {
      type?: string;
      mode?: string;
      scheduledAt: string;
      remarks?: string;
      nextFollowUpDate?: string;
    }
  ): Promise<LeadFollowUp> => {
    const payload = {
      type: data.type || data.mode?.toLowerCase() || 'phone_call',
      scheduledAt: data.scheduledAt,
      remarks: data.remarks || 'Follow-up scheduled',
      nextFollowUpDate: data.nextFollowUpDate || undefined,
    };
    return unwrap(apiClient.post(`/leads/${leadId}/follow-ups`, payload));
  },

  completeFollowUp: async (
    leadId: string,
    followUpId: string,
    data: {
      outcome: string;
      remarks?: string;
      notes?: string;
      nextFollowUpDate?: string;
      nextFollowUpAt?: string;
      updateLeadStatus?: string;
    }
  ): Promise<LeadFollowUp> => {
    const payload = {
      outcome: data.outcome,
      remarks: data.remarks || data.notes || 'Completed',
      nextFollowUpDate: data.nextFollowUpDate || data.nextFollowUpAt || undefined,
      updateLeadStatus: data.updateLeadStatus || undefined,
    };
    return unwrap(apiClient.patch(`/leads/${leadId}/follow-ups/${followUpId}/complete`, payload));
  },

  /* ─── 3. Counselling Sessions ──────────────────────────────── */
  getCounsellingSessions: async (leadId: string): Promise<CounsellingSession[]> => {
    return unwrap(apiClient.get(`/leads/${leadId}/counselling`));
  },

  recordCounsellingSession: async (
    leadId: string,
    data: {
      sessionDate?: string;
      mode?: string;
      studentBackground?: string;
      careerAspirations?: string;
      recommendedCourses?: string;
      outcome?: string;
      nextAction?: string;
      remarks?: string;
      summary?: string;
      recommendation?: string;
      status?: string;
    }
  ): Promise<CounsellingSession> => {
    const payload = {
      sessionDate: data.sessionDate || undefined,
      mode: data.mode || 'in_person',
      studentBackground: data.studentBackground || undefined,
      careerAspirations: data.careerAspirations || undefined,
      recommendedCourses: data.recommendedCourses || data.recommendation || undefined,
      outcome: data.outcome || 'neutral',
      nextAction: data.nextAction || 'Follow up with applicant',
      remarks: data.remarks || data.summary || 'Counselling conducted',
    };
    return unwrap(apiClient.post(`/leads/${leadId}/counselling`, payload));
  },

  /* ─── 4. Applications / Admissions ─────────────────────────── */
  getDashboardMetrics: async (): Promise<AdmissionDashboardMetrics> => {
    return unwrap(apiClient.get('/admissions/dashboard'));
  },

  getAdmissions: async (params?: AdmissionsFilterParams): Promise<PaginatedResult<Admission>> => {
    return unwrapPaginated(apiClient.get('/admissions', { params }));
  },

  getAdmissionById: async (id: string): Promise<Admission> => {
    return unwrap(apiClient.get(`/admissions/${id}`));
  },

  createAdmission: async (data: Partial<Admission>): Promise<Admission> => {
    return unwrap(apiClient.post('/admissions', data));
  },

  updateAdmission: async (id: string, data: Partial<Admission>): Promise<Admission> => {
    return unwrap(apiClient.patch(`/admissions/${id}`, data));
  },

  deleteAdmission: async (id: string): Promise<void> => {
    await apiClient.delete(`/admissions/${id}`);
  },

  reviewAdmission: async (
    id: string,
    data: {
      status: 'approved' | 'rejected' | 'documents_pending' | 'under_review' | string;
      rejectionReason?: string | null;
      notes?: string | null;
    }
  ): Promise<Admission> => {
    const payload = {
      status: data.status.toLowerCase(),
      rejectionReason: data.rejectionReason || undefined,
      notes: data.notes || undefined,
    };
    return unwrap(apiClient.patch(`/admissions/${id}/review`, payload));
  },

  confirmAdmission: async (id: string, data?: { notes?: string; remarks?: string }): Promise<Admission> => {
    const payload = {
      notes: data?.notes || data?.remarks || 'Admission confirmed',
    };
    return unwrap(apiClient.post(`/admissions/${id}/confirm`, payload));
  },

  convertToStudent: async (
    id: string,
    data?: {
      bloodGroup?: string;
      category?: string;
      addressLine1?: string;
      city?: string;
      state?: string;
      pincode?: string;
      notes?: string;
    }
  ): Promise<Student> => {
    return unwrap(apiClient.post(`/admissions/${id}/convert-to-student`, data || {}));
  },

  /* ─── 5. Application Documents ─────────────────────────────── */
  getApplicationDocuments: async (admissionId: string): Promise<ApplicationDocument[]> => {
    return unwrap(apiClient.get(`/admissions/${admissionId}/documents`));
  },

  addApplicationDocument: async (
    admissionId: string,
    data: {
      name: string;
      type: string;
      filePath: string;
      mimeType: string;
      size: number;
    }
  ): Promise<ApplicationDocument> => {
    return unwrap(apiClient.post(`/admissions/${admissionId}/documents`, data));
  },

  verifyApplicationDocument: async (
    admissionId: string,
    documentId: string,
    data: {
      status: 'verified' | 'rejected';
      rejectionReason?: string;
    }
  ): Promise<ApplicationDocument> => {
    return unwrap(apiClient.patch(`/admissions/${admissionId}/documents/${documentId}/verify`, data));
  },

  deleteApplicationDocument: async (admissionId: string, documentId: string): Promise<void> => {
    await apiClient.delete(`/admissions/${admissionId}/documents/${documentId}`);
  },
};