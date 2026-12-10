import { apiClient, unwrap, unwrapPaginated } from './axiosInstance';
import { University, College, Course, AcademicSession, Intake } from '../types/models.types';
import { PaginatedResult } from '../types/api.types';

export const academicsApi = {
  /* ─── Universities ────────────────────────────────────────── */
  getUniversities: async (params?: {
    search?: string;
    state?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<University>> => {
    return unwrapPaginated(apiClient.get('/universities', { params }));
  },

  getUniversityById: async (id: string): Promise<University> => {
    return unwrap(apiClient.get(`/universities/${id}`));
  },

  createUniversity: async (data: Partial<University>): Promise<University> => {
    return unwrap(apiClient.post('/universities', data));
  },

  updateUniversity: async (id: string, data: Partial<University>): Promise<University> => {
    return unwrap(apiClient.patch(`/universities/${id}`, data));
  },

  deleteUniversity: async (id: string): Promise<void> => {
    await apiClient.delete(`/universities/${id}`);
  },

  restoreUniversity: async (id: string): Promise<University> => {
    return unwrap(apiClient.post(`/universities/${id}/restore`));
  },

  getUniversityColleges: async (id: string): Promise<College[]> => {
    return unwrap(apiClient.get(`/universities/${id}/colleges`));
  },

  getUniversityCourses: async (id: string): Promise<Course[]> => {
    return unwrap(apiClient.get(`/universities/${id}/courses`));
  },

  /* ─── Colleges ────────────────────────────────────────────── */
  getColleges: async (params?: {
    search?: string;
    universityId?: string;
    city?: string;
    state?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<College>> => {
    return unwrapPaginated(apiClient.get('/colleges', { params }));
  },

  getCollegeById: async (id: string): Promise<College> => {
    return unwrap(apiClient.get(`/colleges/${id}`));
  },

  createCollege: async (data: Partial<College>): Promise<College> => {
    return unwrap(apiClient.post('/colleges', data));
  },

  updateCollege: async (id: string, data: Partial<College>): Promise<College> => {
    return unwrap(apiClient.patch(`/colleges/${id}`, data));
  },

  deleteCollege: async (id: string): Promise<void> => {
    await apiClient.delete(`/colleges/${id}`);
  },

  getCollegeCourses: async (id: string): Promise<Course[]> => {
    return unwrap(apiClient.get(`/colleges/${id}/courses`));
  },

  /* ─── Courses ─────────────────────────────────────────────── */
  getCourses: async (params?: {
    search?: string;
    level?: string;
    stream?: string;
    isActive?: boolean;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResult<Course>> => {
    return unwrapPaginated(apiClient.get('/courses', { params }));
  },

  getCourseById: async (id: string): Promise<Course> => {
    return unwrap(apiClient.get(`/courses/${id}`));
  },

  createCourse: async (data: Partial<Course>): Promise<Course> => {
    return unwrap(apiClient.post('/courses', data));
  },

  updateCourse: async (id: string, data: Partial<Course>): Promise<Course> => {
    return unwrap(apiClient.patch(`/courses/${id}`, data));
  },

  deleteCourse: async (id: string): Promise<void> => {
    await apiClient.delete(`/courses/${id}`);
  },

  mapCourseToUniversity: async (id: string, data: { universityId: string; feeAmount?: number; intakeCapacity?: number }): Promise<any> => {
    return unwrap(apiClient.post(`/courses/${id}/map-university`, data));
  },

  mapCourseToCollege: async (id: string, data: { collegeId: string; feeAmount?: number; intakeCapacity?: number }): Promise<any> => {
    return unwrap(apiClient.post(`/courses/${id}/map-college`, data));
  },

  removeCourseOffering: async (offeringId: string): Promise<void> => {
    await apiClient.delete(`/courses/offerings/${offeringId}`);
  },

  /* ─── Academic Sessions ───────────────────────────────────── */
  getSessions: async (params?: { search?: string; isCurrent?: boolean; page?: number; limit?: number }): Promise<PaginatedResult<AcademicSession>> => {
    return unwrapPaginated(apiClient.get('/academic-sessions', { params }));
  },

  getAcademicSessions: async (params?: { search?: string; isCurrent?: boolean; page?: number; limit?: number }): Promise<PaginatedResult<AcademicSession>> => {
    return unwrapPaginated(apiClient.get('/academic-sessions', { params }));
  },

  createSession: async (data: Partial<AcademicSession>): Promise<AcademicSession> => {
    return unwrap(apiClient.post('/academic-sessions', data));
  },

  updateSession: async (id: string, data: Partial<AcademicSession>): Promise<AcademicSession> => {
    return unwrap(apiClient.patch(`/academic-sessions/${id}`, data));
  },

  deleteSession: async (id: string): Promise<void> => {
    await apiClient.delete(`/academic-sessions/${id}`);
  },

  /* ─── Intakes ─────────────────────────────────────────────── */
  getIntakes: async (params?: { search?: string; sessionId?: string; status?: string; page?: number; limit?: number }): Promise<PaginatedResult<Intake>> => {
    return unwrapPaginated(apiClient.get('/intakes', { params }));
  },

  createIntake: async (data: Partial<Intake>): Promise<Intake> => {
    return unwrap(apiClient.post('/intakes', data));
  },

  updateIntake: async (id: string, data: Partial<Intake>): Promise<Intake> => {
    return unwrap(apiClient.patch(`/intakes/${id}`, data));
  },

  updateIntakeStatus: async (id: string, status: string): Promise<Intake> => {
    return unwrap(apiClient.patch(`/intakes/${id}/status`, { status }));
  },

  deleteIntake: async (id: string): Promise<void> => {
    await apiClient.delete(`/intakes/${id}`);
  },
};
