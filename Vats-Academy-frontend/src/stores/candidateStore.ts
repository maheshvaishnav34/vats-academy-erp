import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PublicCourse, PublicCollege, AIRecommendationResult } from '../types/public.types';

export interface CandidateUser {
  id?: string;
  name: string;
  phone: string;
  email?: string;
  applicationNo?: string;
}

interface CandidateState {
  candidate: CandidateUser | null;
  savedCourses: PublicCourse[];
  savedColleges: PublicCollege[];
  comparedCourseIds: string[];
  comparedCollegeIds: string[];
  lastQuizResult: AIRecommendationResult | null;
  recentTrackingId: string | null;

  setCandidate: (candidate: CandidateUser | null) => void;
  toggleSaveCourse: (course: PublicCourse) => void;
  isCourseSaved: (courseId: string) => boolean;
  toggleSaveCollege: (college: PublicCollege) => void;
  isCollegeSaved: (collegeId: string) => boolean;
  setComparedCourses: (ids: string[]) => void;
  toggleCompareCourse: (courseId: string) => void;
  setComparedColleges: (ids: string[]) => void;
  toggleCompareCollege: (collegeId: string) => void;
  setLastQuizResult: (result: AIRecommendationResult | null) => void;
  setRecentTrackingId: (id: string | null) => void;
  clearCandidateSession: () => void;
}

export const useCandidateStore = create<CandidateState>()(
  persist(
    (set, get) => ({
      candidate: null,
      savedCourses: [],
      savedColleges: [],
      comparedCourseIds: [],
      comparedCollegeIds: [],
      lastQuizResult: null,
      recentTrackingId: null,

      setCandidate: (candidate) => set({ candidate }),

      toggleSaveCourse: (course) => {
        const { savedCourses } = get();
        const exists = savedCourses.some((c) => c.id === course.id);
        if (exists) {
          set({ savedCourses: savedCourses.filter((c) => c.id !== course.id) });
        } else {
          set({ savedCourses: [...savedCourses, course] });
        }
      },

      isCourseSaved: (courseId) => {
        return get().savedCourses.some((c) => c.id === courseId);
      },

      toggleSaveCollege: (college) => {
        const { savedColleges } = get();
        const exists = savedColleges.some((c) => c.id === college.id);
        if (exists) {
          set({ savedColleges: savedColleges.filter((c) => c.id !== college.id) });
        } else {
          set({ savedColleges: [...savedColleges, college] });
        }
      },

      isCollegeSaved: (collegeId) => {
        return get().savedColleges.some((c) => c.id === collegeId);
      },

      setComparedCourses: (ids) => set({ comparedCourseIds: ids.slice(0, 3) }),

      toggleCompareCourse: (courseId) => {
        const { comparedCourseIds } = get();
        if (comparedCourseIds.includes(courseId)) {
          set({ comparedCourseIds: comparedCourseIds.filter((id) => id !== courseId) });
        } else if (comparedCourseIds.length < 3) {
          set({ comparedCourseIds: [...comparedCourseIds, courseId] });
        }
      },

      setComparedColleges: (ids) => set({ comparedCollegeIds: ids.slice(0, 3) }),

      toggleCompareCollege: (collegeId) => {
        const { comparedCollegeIds } = get();
        if (comparedCollegeIds.includes(collegeId)) {
          set({ comparedCollegeIds: comparedCollegeIds.filter((id) => id !== collegeId) });
        } else if (comparedCollegeIds.length < 3) {
          set({ comparedCollegeIds: [...comparedCollegeIds, collegeId] });
        }
      },

      setLastQuizResult: (result) => set({ lastQuizResult: result }),
      setRecentTrackingId: (id) => set({ recentTrackingId: id }),

      clearCandidateSession: () =>
        set({
          candidate: null,
          savedCourses: [],
          savedColleges: [],
          comparedCourseIds: [],
          comparedCollegeIds: [],
          lastQuizResult: null,
          recentTrackingId: null,
        }),
    }),
    {
      name: 'va_candidate_portal_data',
    },
  ),
);
