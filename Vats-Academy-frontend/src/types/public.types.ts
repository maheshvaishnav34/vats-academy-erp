export interface PublicCourse {
  id: string;
  name: string;
  code: string;
  level: string;
  stream: string;
  duration: number;
  durationUnit: string;
  totalSemesters: number;
  durationText: string;
  fees: string | null;
  feesFormatted: string;
  eligibilityCriteria: string;
  careerScope: string[];
  salaryInsights: {
    entry: string;
    average: string;
    senior: string;
  };
  admissionRequirements: string[];
  collegeId?: string | null;
  isActive: boolean;
}

export interface PublicCollege {
  id: string;
  name: string;
  code: string;
  city: string;
  state: string;
  naacRating: string;
  affiliation: string;
  facilities: string[];
  placementRecord: {
    highestPackage: string;
    averagePackage: string;
    placementPercentage: number;
  };
  topRecruiters: string[];
  admissionDeadlines: string;
  image: string;
  isActive: boolean;
}

export interface PublicHomeData {
  metrics: {
    totalStudentsEnrolled: number;
    universityPartnersCount: number;
    placementRatePercentage: number;
    activeBranchesCount: number;
    coursesAvailable: number;
    collegesPartnered: number;
  };
  featuredCourses: PublicCourse[];
  featuredColleges: PublicCollege[];
  testimonials: Array<{
    id: string;
    name: string;
    role: string;
    company: string;
    course: string;
    batch: string;
    avatar: string;
    content: string;
    rating: number;
  }>;
  latestBlogs: Array<{
    id: string;
    title: string;
    slug: string;
    excerpt: string;
    coverImage: string;
    category: string;
    readTime: string;
    publishedAt: string;
  }>;
}

export interface PublicEnquiryPayload {
  name: string;
  phone: string;
  email?: string;
  courseId?: string;
  courseName?: string;
  branchId?: string;
  message?: string;
}

export interface CounsellingBookingPayload {
  name: string;
  phone: string;
  email?: string;
  preferredDate: string;
  preferredTimeSlot?: string;
  mode: 'PHONE' | 'IN_PERSON' | 'VIDEO';
  courseId?: string;
  branchId?: string;
  notes?: string;
}

export interface CallbackPayload {
  name: string;
  phone: string;
  courseInterest?: string;
}

export interface AdmissionTimelineStep {
  step: number;
  title: string;
  description: string;
  status: 'completed' | 'in_progress' | 'pending';
  timestamp?: string;
}

export interface AdmissionTrackingResult {
  candidateName: string;
  programName: string;
  branchName: string;
  referenceCode: string;
  currentStatus: 'ENROLLED' | 'SEAT_CONFIRMED' | 'UNDER_REVIEW';
  timeline: AdmissionTimelineStep[];
}

export interface CareerQuizAnswers {
  currentEducation: string;
  interestDomain: string;
  workStyle: string;
  budgetRange: string;
  preferredMode: string;
  preferredLocation?: string;
}

export interface AIRecommendationResult {
  candidateProfile: CareerQuizAnswers;
  recommendations: {
    topCourses: Array<{
      course: PublicCourse;
      matchScore: number;
      rationale: string;
    }>;
    topColleges: Array<{
      college: PublicCollege;
      matchScore: number;
      rationale: string;
    }>;
  };
}

export interface PublicBlog {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content?: string;
  coverImage: string;
  category: string;
  readTime: string;
  publishedAt: string;
}

export interface PublicFaq {
  id: string;
  category: string;
  question: string;
  answer: string;
}

export interface PublicBranch {
  id: string;
  name: string;
  code: string;
  address?: string;
  city?: string;
  state?: string;
  phone?: string;
  email?: string;
}
