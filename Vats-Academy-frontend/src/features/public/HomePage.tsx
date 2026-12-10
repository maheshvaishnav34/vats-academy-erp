import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Sparkles,
  Search,
  Scale,
  Award,
  BookOpen,
  Building,
  TrendingUp,
  ShieldCheck,
  CheckCircle,
  ArrowRight,
  Star,
  Users,
  Compass,
  FileCheck,
  Layers,
  Calendar,
} from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { PublicHomeData, PublicCourse, PublicCollege } from '../../types/public.types';
import { useCandidateStore } from '../../stores/candidateStore';
import { QuickEnquiryModal } from '../../components/public/QuickEnquiryModal';
import { BookCounsellingModal } from '../../components/public/BookCounsellingModal';

export const HomePage: React.FC = () => {
  const [data, setData] = useState<PublicHomeData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [enquiryModalOpen, setEnquiryModalOpen] = useState(false);
  const [counsellingModalOpen, setCounsellingModalOpen] = useState(false);
  const [selectedCourseForModal, setSelectedCourseForModal] = useState<PublicCourse | null>(null);

  const { toggleSaveCourse, isCourseSaved, toggleCompareCourse, comparedCourseIds } = useCandidateStore();

  useEffect(() => {
    let mounted = true;
    publicApi
      .getHomeData()
      .then((res) => {
        if (mounted) {
          setData(res);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load public home data', err);
        if (mounted) setIsLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const openEnquiry = (course?: PublicCourse) => {
    setSelectedCourseForModal(course || null);
    setEnquiryModalOpen(true);
  };

  return (
    <div className="space-y-16 lg:space-y-24">
      {/* ─── Hero Section (Image 2 Blueprint) ────────────────── */}
      <section className="relative pt-32 pb-20 lg:pt-44 lg:pb-32 overflow-hidden bg-gradient-to-b from-[#FDFBF9] via-[#FAF6F0]/40 to-white">
        <div className="absolute top-0 right-0 -z-10 w-1/2 h-full bg-gradient-to-l from-[#EB8137]/5 to-transparent rounded-l-[100px]" />
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-500/5 rounded-full blur-[120px]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            {/* Left Column: Text & Search Bar */}
            <div className="flex-1 text-center lg:text-left">
              {/* Ping Badge */}
              <div className="inline-flex items-center space-x-2 bg-white border border-slate-100 px-4 py-2 rounded-2xl shadow-xs mb-6 sm:mb-8">
                <span className="flex h-2.5 w-2.5 rounded-full bg-[#EB8137] animate-ping" />
                <span className="text-slate-800 text-[11px] font-extrabold uppercase tracking-[2px]">
                  India's Trusted Admission Partner
                </span>
              </div>

              {/* Title with Curve */}
              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-[800] text-slate-900 leading-[1.1] mb-6 tracking-tight">
                Shape Your <span className="text-blue-600">Future</span> with <br />
                <span className="relative inline-block mt-1">
                  <span className="relative z-10 text-[#EB8137]">Top Universities</span>
                  <svg
                    className="absolute -bottom-2 left-0 -z-10 w-full"
                    viewBox="0 0 358 12"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M3 9C118.957 4.46351 239.428 3.24474 355 7.5"
                      stroke="#EB8137"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-lg text-slate-500 max-w-xl leading-relaxed mb-8 sm:mb-10 mx-auto lg:mx-0 font-medium">
                Direct admissions in UGC & DEB Recognized programs. From B.Tech to MBA, we bridge the gap between your
                dreams and India's finest institutions.
              </p>

              {/* Search Bar (Floating Card) */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                }}
                className="relative max-w-2xl group mx-auto lg:mx-0"
              >
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 via-[#EB8137] to-blue-600 rounded-[24px] blur opacity-15 group-hover:opacity-30 transition duration-1000" />
                <div className="relative flex flex-col sm:flex-row bg-white rounded-[22px] p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.06)] border border-slate-100">
                  <div className="flex-1 flex items-center px-4 py-3 sm:py-2">
                    <GraduationCap className="w-5 h-5 text-blue-600 mr-3 opacity-80 flex-shrink-0" />
                    <input
                      type="text"
                      placeholder="Search Universities, Cities or Courses..."
                      className="w-full bg-transparent border-none focus:ring-0 text-slate-900 font-semibold placeholder:text-slate-400 text-sm outline-none"
                    />
                  </div>

                  <Link
                    to="/courses"
                    className="bg-slate-900 text-white px-8 py-3.5 rounded-[18px] font-bold text-xs uppercase tracking-wider hover:bg-blue-600 transition-all shadow-md flex items-center justify-center gap-2 flex-shrink-0"
                  >
                    <span>Explore Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </form>
            </div>

            {/* Right Column: Hero Image with 15k+ Global Alumni Badge */}
            <div className="flex-1 relative w-full max-w-[500px] lg:max-w-none">
              <div className="relative z-10">
                <div className="rounded-[3rem] sm:rounded-[4rem] overflow-hidden border-[10px] sm:border-[12px] border-white shadow-[0_40px_80px_-15px_rgba(0,0,0,0.12)] aspect-[4/3] sm:aspect-square bg-slate-100">
                  <img src="/hero-students.png" alt="Students" className="w-full h-full object-cover" />
                </div>

                {/* 15k+ Global Alumni Pill */}
                <div className="absolute bottom-6 -left-4 sm:bottom-10 sm:-left-8 bg-slate-950/95 text-white p-5 sm:p-6 rounded-[28px] shadow-2xl border border-white/10 flex items-center gap-4">
                  <div className="w-11 h-11 rounded-2xl bg-[#EB8137]/20 text-[#EB8137] flex items-center justify-center">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-white font-extrabold text-2xl leading-none">15k+</p>
                    <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mt-1">Global Alumni</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Partner Universities Strip (Image 2 Blueprint) ──── */}
      <section className="py-12 sm:py-16 bg-white border-y border-slate-100 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-8 lg:gap-16">
            {/* Title */}
            <div className="lg:w-1/4 text-center lg:text-left relative flex-shrink-0">
              <div className="absolute -left-4 top-0 w-1 h-full bg-blue-500/20 rounded-full hidden lg:block" />
              <p className="text-[#EB8137] font-extrabold text-[10px] uppercase tracking-[3px] mb-1.5">Global Network</p>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 leading-[1.1] tracking-tight">
                Trusted by Leading <br /> <span className="text-blue-600">Institutions</span>
              </h3>
            </div>

            {/* University Logos Marquee */}
            <div className="lg:w-3/4 w-full overflow-x-auto scrollbar-none">
              <div className="flex items-center space-x-10 sm:space-x-12 py-2 min-w-max">
                {[
                  { name: 'Tantia University', file: '1779101065_648.png' },
                  { name: 'Shri Khushal Das University', file: '1779100976_905.png' },
                  { name: 'Parul University', file: '1779100934_379.png' },
                  { name: 'Shyam University', file: '1779100799_898.png' },
                  { name: 'Mangalayatan University', file: '1779100431_307.png' },
                  { name: 'Subharti University', file: '1779100341_643.png' },
                  { name: 'Manipal University Jaipur', file: '1779100000_187.jpg' },
                  { name: 'Silver Oak University', file: '1779093494_816.svg' },
                  { name: 'JRN Vidyapeeth', file: '1778850444_960.png' },
                  { name: 'JNU University', file: '1778850330_649.png' },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-center h-16 w-36 px-2 opacity-75 hover:opacity-100 transition-opacity hover:scale-105 duration-300"
                    title={item.name}
                  >
                    <img
                      src={`/partners/${item.file}`}
                      alt={item.name}
                      className="max-h-12 w-auto object-contain filter grayscale hover:grayscale-0 transition-all"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Highlights Counter Bar ─────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 sm:-mt-14 relative z-20">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          <div className="pt-2 lg:pt-0">
            <p className="text-3xl sm:text-4xl font-black text-[#0B2545]">
              {data?.metrics.totalStudentsEnrolled ? `${data.metrics.totalStudentsEnrolled}+` : '1,250+'}
            </p>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">Students Guided</p>
          </div>
          <div className="pt-2 lg:pt-0">
            <p className="text-3xl sm:text-4xl font-black text-[#0B2545]">
              {data?.metrics.universityPartnersCount ? `${data.metrics.universityPartnersCount}+` : '28+'}
            </p>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">Partner Universities</p>
          </div>
          <div className="pt-4 lg:pt-0">
            <p className="text-3xl sm:text-4xl font-black text-emerald-600">
              {data?.metrics.placementRatePercentage ? `${data.metrics.placementRatePercentage}%` : '94.8%'}
            </p>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">Placement Support</p>
          </div>
          <div className="pt-4 lg:pt-0">
            <p className="text-3xl sm:text-4xl font-black text-[#0B2545]">
              {data?.metrics.activeBranchesCount ? `${data.metrics.activeBranchesCount}` : '9'}
            </p>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-1">Regional Branch Centers</p>
          </div>
        </div>
      </section>

      {/* ─── Featured Courses Showcase ──────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-100 text-blue-900 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
              <BookOpen className="w-3.5 h-3.5" /> High Demand Degrees
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              Explore Top Academic Programs
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Curated undergraduate, postgraduate, and executive diplomas designed for immediate corporate career advancement.
            </p>
          </div>

          <Link
            to="/courses"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#0B2545] hover:text-blue-800 group"
          >
            <span>View All Programs ({data?.featuredCourses.length || 10}+)</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Course Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(data?.featuredCourses || []).slice(0, 6).map((course) => {
            const isSaved = isCourseSaved(course.id);
            const isCompared = comparedCourseIds.includes(course.id);

            return (
              <div
                key={course.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden group"
              >
                <div className="p-6 space-y-4">
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-wider rounded-md">
                      {course.level}
                    </span>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      Avg. {course.salaryInsights?.average || '₹8.0 LPA'}
                    </span>
                  </div>

                  {/* Title & Stream */}
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">
                      {course.name}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      {course.stream || 'Professional Stream'} • {course.durationText}
                    </p>
                  </div>

                  {/* Eligibility snippet */}
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <strong className="text-slate-800">Eligibility:</strong> {course.eligibilityCriteria}
                  </p>

                  {/* Career tags */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Top Job Roles:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(course.careerScope || ['Software Engineer', 'Analyst']).slice(0, 3).map((role, idx) => (
                        <span key={idx} className="text-[11px] bg-blue-50 text-blue-800 px-2 py-0.5 rounded-md font-medium">
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleCompareCourse(course.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                        isCompared
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                      title={isCompared ? 'Remove from compare' : 'Add to compare'}
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>{isCompared ? 'Comparing' : 'Compare'}</span>
                    </button>

                    <button
                      onClick={() => toggleSaveCourse(course)}
                      className={`p-1.5 rounded-lg border text-xs transition-colors ${
                        isSaved
                          ? 'bg-amber-50 border-amber-300 text-amber-600'
                          : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                      }`}
                      title={isSaved ? 'Saved in candidate portal' : 'Save course'}
                    >
                      <Star className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to={`/courses/${course.id}`}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#0B2545] transition-colors"
                    >
                      Details
                    </Link>
                    <button
                      onClick={() => openEnquiry(course)}
                      className="px-3.5 py-1.5 bg-[#0B2545] hover:bg-[#07192F] text-white text-xs font-bold rounded-lg shadow-sm transition-colors"
                    >
                      Enquire
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── Side-by-Side Comparison Highlight ──────────────── */}
      <section className="bg-gradient-to-r from-slate-900 to-[#0B2545] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-4">
              <span className="px-3 py-1 bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider rounded-md">
                Decision Matrix System
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight">
                Confused Between Two Courses or Partner Colleges?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Use our multi-parameter side-by-side comparison engine. Compare duration, eligibility prerequisites,
                semester fees, career scope, and highest recruitment CTC packages in real-time.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/compare"
                  className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-[#0B2545] font-bold text-xs rounded-xl shadow-lg transition-transform hover:scale-105 flex items-center gap-2"
                >
                  <Scale className="w-4 h-4" />
                  Launch Comparison Matrix
                </Link>
              </div>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 space-y-4">
              <div className="flex items-center justify-between text-xs font-bold border-b border-white/20 pb-3">
                <span>Comparison Parameters</span>
                <span className="text-amber-300">Supported Metrics</span>
              </div>
              <div className="space-y-2 text-xs text-slate-200">
                <div className="flex justify-between py-1.5 border-b border-white/10">
                  <span>Degree & University Accreditation</span>
                  <span className="font-semibold text-white">UGC / AICTE / NAAC</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/10">
                  <span>Program Duration & Semesters</span>
                  <span className="font-semibold text-white">1 - 4 Years</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-white/10">
                  <span>Average Entry & Senior CTC</span>
                  <span className="font-semibold text-emerald-400">₹4.5 - ₹35.0 LPA</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span>Tuition Installment Schedule</span>
                  <span className="font-semibold text-amber-300">0% Interest EMI</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Partner Colleges Showcase ──────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-2">
          <span className="px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-bold uppercase tracking-wider">
            Verified Campuses
          </span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
            Prestigious University & College Partners
          </h2>
          <p className="text-sm text-slate-600">
            Admissions offered exclusively with authorized institutions upholding top NAAC ratings and nationwide corporate placement tie-ups.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(data?.featuredColleges || []).map((col) => (
            <div
              key={col.id}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-lg transition-all p-5 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-900 flex items-center justify-center font-bold">
                  <Building className="w-6 h-6 text-[#0B2545]" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">{col.name}</h4>
                  <p className="text-xs text-slate-500">{col.city}, {col.state || 'India'}</p>
                </div>
                <div className="inline-block px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[11px] font-bold rounded">
                  {col.naacRating || "NAAC 'A+'"}
                </div>
                <p className="text-xs text-slate-600 font-medium">
                  Highest Placement: <strong className="text-slate-900">{col.placementRecord?.highestPackage || '₹45 LPA'}</strong>
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                <Link
                  to={`/colleges/${col.id}`}
                  className="text-xs font-bold text-blue-700 hover:underline"
                >
                  View Profile →
                </Link>
                <button
                  onClick={() => openEnquiry()}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors"
                >
                  Inquire
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Student Testimonials ───────────────────────────── */}
      <section className="bg-slate-100 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Verified Student & Alumni Experiences
            </h2>
            <p className="text-sm text-slate-600">
              Hear directly from candidates who completed their degree programs and transitioned into leading corporate roles.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(data?.testimonials || []).map((test) => (
              <div key={test.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
                <div className="flex items-center gap-1 text-amber-400">
                  {[...Array(test.rating || 5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed italic">
                  "{test.content}"
                </p>
                <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
                  <img
                    src={test.avatar}
                    alt={test.name}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  />
                  <div>
                    <h5 className="font-bold text-xs text-slate-900">{test.name}</h5>
                    <p className="text-[11px] text-slate-500">{test.role}</p>
                    <p className="text-[10px] text-emerald-600 font-semibold">{test.company}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Latest Blogs & News Alerts ─────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-black text-slate-900">Admission Insights & Career Guides</h2>
            <p className="text-xs text-slate-600 mt-1">
              Official university exam calendars, document checklists, and corporate hiring trends.
            </p>
          </div>
          <Link to="/blogs" className="text-xs font-bold text-blue-700 hover:underline hidden sm:block">
            View All Articles →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(data?.latestBlogs || []).map((blog) => (
            <div
              key={blog.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <img
                  src={blog.coverImage}
                  alt={blog.title}
                  className="w-full h-44 object-cover"
                />
                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-bold text-blue-700">{blog.category}</span>
                    <span>{blog.readTime}</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 line-clamp-2 hover:text-blue-700 transition-colors">
                    {blog.title}
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {blog.excerpt}
                  </p>
                </div>
              </div>
              <div className="p-5 pt-0">
                <Link
                  to="/blogs"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#0B2545] hover:underline"
                >
                  Read Article <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Modals ─────────────────────────────────────────── */}
      <QuickEnquiryModal
        isOpen={enquiryModalOpen}
        onClose={() => setEnquiryModalOpen(false)}
        defaultCourseName={selectedCourseForModal?.name}
        defaultCourseId={selectedCourseForModal?.id}
      />

      <BookCounsellingModal
        isOpen={counsellingModalOpen}
        onClose={() => setCounsellingModalOpen(false)}
        defaultCourseName={selectedCourseForModal?.name}
      />
    </div>
  );
};
