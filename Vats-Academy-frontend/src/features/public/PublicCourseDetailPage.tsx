import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  GraduationCap,
  Calendar,
  Clock,
  Award,
  CheckCircle2,
  TrendingUp,
  FileText,
  DollarSign,
  Scale,
  Star,
  ArrowLeft,
  Send,
  Phone,
} from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { PublicCourse } from '../../types/public.types';
import { useCandidateStore } from '../../stores/candidateStore';
import { QuickEnquiryModal } from '../../components/public/QuickEnquiryModal';
import { BookCounsellingModal } from '../../components/public/BookCounsellingModal';

export const PublicCourseDetailPage: React.FC = () => {
  const { idOrCode } = useParams<{ idOrCode: string }>();
  const [course, setCourse] = useState<PublicCourse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [isCounsellingOpen, setIsCounsellingOpen] = useState(false);

  const { toggleSaveCourse, isCourseSaved, toggleCompareCourse, comparedCourseIds } = useCandidateStore();

  useEffect(() => {
    if (!idOrCode) return;
    setIsLoading(true);
    publicApi
      .getCourseByIdOrCode(idOrCode)
      .then((data) => {
        setCourse(data);
        setIsLoading(false);
      })
      .catch((err) => {
        setError('Course not found or inactive.');
        setIsLoading(false);
      });
  }, [idOrCode]);

  if (isLoading) {
    return <div className="py-24 text-center text-slate-500">Loading course curriculum and details...</div>;
  }

  if (error || !course) {
    return (
      <div className="max-w-xl mx-auto py-24 text-center space-y-4">
        <h3 className="text-xl font-bold text-slate-800">Course Not Found</h3>
        <p className="text-xs text-slate-500">{error || 'Unable to locate the requested program.'}</p>
        <Link to="/courses" className="inline-block px-4 py-2 bg-[#0B2545] text-white text-xs font-bold rounded-lg">
          ← Back to Courses
        </Link>
      </div>
    );
  }

  const isSaved = isCourseSaved(course.id);
  const isCompared = comparedCourseIds.includes(course.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Back Button */}
      <Link to="/courses" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to All Courses
      </Link>

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#0B2545] via-[#0D315D] to-[#133E6E] rounded-3xl p-8 sm:p-12 text-white shadow-xl relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider rounded-md">
                {course.level}
              </span>
              <span className="px-3 py-1 bg-white/10 text-white text-xs font-medium rounded-md">
                Code: {course.code}
              </span>
              <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 text-xs font-bold rounded-md">
                UGC Approved
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{course.name}</h1>
            <p className="text-sm text-blue-100 max-w-2xl font-normal leading-relaxed">
              Accelerate your professional trajectory with high-impact curriculum, live corporate case studies,
              and dedicated university mentorship.
            </p>

            <div className="flex flex-wrap gap-4 pt-2 text-xs text-blue-200">
              <span className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-300" />
                Duration: <strong className="text-white">{course.durationText}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-300" />
                Admissions: <strong className="text-white">Session 2026-28</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                Average CTC: <strong className="text-white">{course.salaryInsights?.average}</strong>
              </span>
            </div>
          </div>

          {/* Quick CTA Box */}
          <div className="lg:col-span-4 bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 space-y-4">
            <div>
              <p className="text-xs text-blue-200 font-semibold">Indicative Tuition Structure:</p>
              <p className="text-2xl font-black text-white">{course.feesFormatted}</p>
              <p className="text-[11px] text-amber-300 mt-0.5">Flexible 0% interest EMI options available</p>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <button
                onClick={() => setIsEnquiryOpen(true)}
                className="w-full py-3 bg-amber-400 hover:bg-amber-300 text-[#0B2545] font-bold text-xs rounded-xl shadow-lg transition-transform hover:scale-105 flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                Express Apply Now
              </button>

              <button
                onClick={() => setIsCounsellingOpen(true)}
                className="w-full py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 transition-colors flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 text-amber-300" />
                Book Free Counselling
              </button>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
              <button
                onClick={() => toggleCompareCourse(course.id)}
                className="hover:text-amber-300 transition-colors flex items-center gap-1"
              >
                <Scale className="w-3.5 h-3.5" />
                {isCompared ? 'In Compare List' : 'Add to Compare'}
              </button>

              <button
                onClick={() => toggleSaveCourse(course)}
                className="hover:text-amber-300 transition-colors flex items-center gap-1"
              >
                <Star className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-400 text-amber-400' : ''}`} />
                {isSaved ? 'Saved in Wishlist' : 'Save Program'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (8 cols): Eligibility, Career Scope, Requirements */}
        <div className="lg:col-span-8 space-y-8">
          {/* Eligibility Section */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Eligibility Criteria
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
              {course.eligibilityCriteria}
            </p>
          </div>

          {/* Salary Insights Spectrum */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                Corporate Salary Spectrum & Industry CTC
              </h3>
              <span className="text-[11px] font-bold text-slate-500 uppercase">Indian Industry Standards</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
                <p className="text-xs font-semibold text-slate-500 uppercase">Entry-Level CTC</p>
                <p className="text-lg font-black text-slate-900 mt-1">{course.salaryInsights?.entry}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">0 - 2 Years Experience</p>
              </div>

              <div className="p-4 bg-blue-50/70 rounded-xl border border-blue-100 text-center">
                <p className="text-xs font-semibold text-blue-700 uppercase">Average Industry CTC</p>
                <p className="text-xl font-black text-[#0B2545] mt-1">{course.salaryInsights?.average}</p>
                <p className="text-[11px] text-blue-600 font-medium mt-0.5">3 - 6 Years Experience</p>
              </div>

              <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-100 text-center">
                <p className="text-xs font-semibold text-emerald-700 uppercase">Senior Leadership CTC</p>
                <p className="text-lg font-black text-emerald-800 mt-1">{course.salaryInsights?.senior}</p>
                <p className="text-[11px] text-emerald-600 font-medium mt-0.5">7+ Years Experience</p>
              </div>
            </div>
          </div>

          {/* Career Scope & Top Job Roles */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              Career Opportunities & Potential Designations
            </h3>
            <p className="text-xs text-slate-600">
              Graduates of this program transition into diverse strategic roles across multinational firms:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {(course.careerScope || []).map((role, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs shrink-0">
                    {idx + 1}
                  </div>
                  <span className="text-xs font-semibold text-slate-800">{role}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Step-by-Step Admission Requirements */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-indigo-600" />
              Mandatory Admission Documents Checklist
            </h3>
            <div className="space-y-2.5">
              {(course.admissionRequirements || []).map((req, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span className="text-xs text-slate-700 font-medium">{req}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (4 cols): Highlights & Support */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4">
            <h4 className="font-bold text-sm text-amber-300">Admission Guidance Hotline</h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Have doubts regarding syllabus, lateral entry, university transfer, or installment options?
              Our dedicated counselor is available.
            </p>
            <div className="pt-2">
              <a
                href="tel:+919876543210"
                className="block text-center py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors"
              >
                Call Helpline: +91 98765 43210
              </a>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4 shadow-sm">
            <h4 className="font-bold text-sm text-slate-900">Why Study Through Vats Academy?</h4>
            <div className="space-y-3 text-xs text-slate-600">
              <p>✓ 100% verified UGC-DEB recognized degree certificates.</p>
              <p>✓ Transparent fee schedule with zero hidden charges.</p>
              <p>✓ End-to-end assignment and exam slot booking assistance.</p>
              <p>✓ Dedicated placement cell and resume review sessions.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <QuickEnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        defaultCourseName={course.name}
        defaultCourseId={course.id}
      />

      <BookCounsellingModal
        isOpen={isCounsellingOpen}
        onClose={() => setIsCounsellingOpen(false)}
        defaultCourseName={course.name}
      />
    </div>
  );
};
