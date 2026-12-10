import { apiClient } from './axiosInstance';
import {
  PublicHomeData,
  PublicCourse,
  PublicCollege,
  PublicEnquiryPayload,
  CounsellingBookingPayload,
  CallbackPayload,
  AdmissionTrackingResult,
  CareerQuizAnswers,
  AIRecommendationResult,
  PublicBlog,
  PublicFaq,
  PublicBranch,
} from '../types/public.types';

export const publicApi = {
  getHomeData: async (): Promise<PublicHomeData> => {
    const res = await apiClient.get<{ success: boolean; data: PublicHomeData }>('/public/home');
    return res.data.data;
  },

  getCourses: async (params?: { search?: string; level?: string; limit?: number }): Promise<PublicCourse[]> => {
    const res = await apiClient.get<{ success: boolean; data: PublicCourse[] }>('/public/courses', { params });
    return res.data.data;
  },

  getCourseByIdOrCode: async (idOrCode: string): Promise<PublicCourse> => {
    const res = await apiClient.get<{ success: boolean; data: PublicCourse }>(`/public/courses/${idOrCode}`);
    return res.data.data;
  },

  getColleges: async (params?: { search?: string; city?: string; limit?: number }): Promise<PublicCollege[]> => {
    const res = await apiClient.get<{ success: boolean; data: PublicCollege[] }>('/public/colleges', { params });
    return res.data.data;
  },

  getCollegeById: async (id: string): Promise<PublicCollege> => {
    const res = await apiClient.get<{ success: boolean; data: PublicCollege }>(`/public/colleges/${id}`);
    return res.data.data;
  },

  compareCourses: async (courseIds: string[]): Promise<PublicCourse[]> => {
    const res = await apiClient.get<{ success: boolean; data: PublicCourse[] }>('/public/compare/courses', {
      params: { ids: courseIds.join(',') },
    });
    return res.data.data;
  },

  compareColleges: async (collegeIds: string[]): Promise<PublicCollege[]> => {
    const res = await apiClient.get<{ success: boolean; data: PublicCollege[] }>('/public/compare/colleges', {
      params: { ids: collegeIds.join(',') },
    });
    return res.data.data;
  },

  submitEnquiry: async (payload: PublicEnquiryPayload): Promise<{ success: boolean; leadNo: string; message: string }> => {
    const res = await apiClient.post<{ success: boolean; data: { success: boolean; leadNo: string; message: string } }>(
      '/public/enquiries',
      payload,
    );
    return res.data.data;
  },

  bookCounselling: async (
    payload: CounsellingBookingPayload,
  ): Promise<{ success: boolean; leadNo: string; bookingReference: string; message: string }> => {
    const res = await apiClient.post<{
      success: boolean;
      data: { success: boolean; leadNo: string; bookingReference: string; message: string };
    }>('/public/counselling-booking', payload);
    return res.data.data;
  },

  requestCallback: async (payload: CallbackPayload): Promise<{ success: boolean; message: string }> => {
    const res = await apiClient.post<{ success: boolean; data: { success: boolean; message: string } }>(
      '/public/callback-request',
      payload,
    );
    return res.data.data;
  },

  trackAdmission: async (appNo: string): Promise<AdmissionTrackingResult> => {
    const res = await apiClient.get<{ success: boolean; data: AdmissionTrackingResult }>('/public/track-admission', {
      params: { appNo },
    });
    return res.data.data;
  },

  evaluateQuiz: async (answers: CareerQuizAnswers): Promise<AIRecommendationResult> => {
    const res = await apiClient.post<{ success: boolean; data: AIRecommendationResult }>(
      '/public/recommendations/quiz',
      answers,
    );
    return res.data.data;
  },

  getBlogs: async (params?: { limit?: number }): Promise<PublicBlog[]> => {
    const res = await apiClient.get<{ success: boolean; data: PublicBlog[] }>('/public/blogs', { params });
    return res.data.data;
  },

  getFaqs: async (): Promise<PublicFaq[]> => {
    const res = await apiClient.get<{ success: boolean; data: PublicFaq[] }>('/public/faqs');
    return res.data.data;
  },

  getBranches: async (): Promise<PublicBranch[]> => {
    const res = await apiClient.get<{ success: boolean; data: PublicBranch[] }>('/public/branches');
    return res.data.data;
  },
};
