export interface PublicEnquiryDto {
  name: string;
  phone: string;
  email?: string;
  courseId?: string;
  courseName?: string;
  branchId?: string;
  city?: string;
  message?: string;
}

export interface CounsellingBookingDto {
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

export interface CallbackRequestDto {
  name: string;
  phone: string;
  courseInterest?: string;
}

export interface RecommendationQuizAnswers {
  currentEducation: string;
  interestDomain: string;
  workStyle: string;
  budgetRange: string;
  preferredMode: string;
  preferredLocation?: string;
}

export interface StudentRegisterDto {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  interestedCourseId?: string;
  branchId?: string;
}
