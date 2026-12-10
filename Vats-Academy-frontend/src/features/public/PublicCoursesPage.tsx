import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  Scale,
  Star,
  BookOpen,
  ArrowRight,
  TrendingUp,
  Layers,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { PublicCourse } from '../../types/public.types';
import { useCandidateStore } from '../../stores/candidateStore';
import { QuickEnquiryModal } from '../../components/public/QuickEnquiryModal';

export const PublicCoursesPage: React.FC = () => {
  const [courses, setCourses] = useState<PublicCourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();

  const searchQuery = searchParams.get('q') || '';
  const levelFilter = searchParams.get('level') || 'all';

  const [searchInput, setSearchInput] = useState(searchQuery);
  const [selectedCourseForModal, setSelectedCourseForModal] = useState<PublicCourse | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const {
    toggleSaveCourse,
    isCourseSaved,
    toggleCompareCourse,
    comparedCourseIds,
  } = useCandidateStore();

  useEffect(() => {
    setIsLoading(true);
    publicApi
      .getCourses({
        search: searchQuery || undefined,
        level: levelFilter !== 'all' ? levelFilter : undefined,
      })
      .then((data) => {
        setCourses(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Error fetching courses', err);
        setIsLoading(false);
      });
  }, [searchQuery, levelFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (searchInput.trim()) {
      newParams.set('q', searchInput.trim());
    } else {
      newParams.delete('q');
    }
    setSearchParams(newParams);
  };

  const handleLevelChange = (level: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (level === 'all') {
      newParams.delete('level');
    } else {
      newParams.set('level', level);
    }
    setSearchParams(newParams);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* ─── Page Title & Banner ─────────────────────────────── */}
      <div className="bg-gradient-to-r from-[#0B2545] to-[#133E6E] rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden shadow-lg">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300">
            <GraduationCap className="w-4 h-4" />
            Official University Degrees
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Academic Course Catalog</h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Browse accredited Undergraduate, Postgraduate, and Executive Diploma degrees. Filter by discipline,
            evaluate career CTC potential, and compare up to 3 programs simultaneously.
          </p>
        </div>
      </div>

      {/* ─── Search & Filters Bar ────────────────────────────── */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            type="text"
            placeholder="Search degrees (e.g. MBA, BCA, MCA, Finance)..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-9 pr-20 py-2.5 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1.5 px-3 py-1.5 bg-[#0B2545] hover:bg-[#07192F] text-white text-xs font-bold rounded-lg transition-colors"
          >
            Search
          </button>
        </form>

        {/* Level Filters */}
        <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1 shrink-0">
            <Filter className="w-3.5 h-3.5" /> Level:
          </span>
          {[
            { id: 'all', label: 'All Levels' },
            { id: 'undergraduate', label: 'Undergraduate' },
            { id: 'postgraduate', label: 'Postgraduate' },
            { id: 'diploma', label: 'Diploma' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => handleLevelChange(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-all ${
                levelFilter === item.id
                  ? 'bg-[#0B2545] text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Sticky Comparison Active Banner ──────────────────── */}
      {comparedCourseIds.length > 0 && (
        <div className="sticky top-24 z-30 bg-amber-500 text-slate-950 px-4 py-3 rounded-xl shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xs sm:text-sm">
            <Scale className="w-4 h-4 text-slate-900" />
            <span>{comparedCourseIds.length} of 3 courses selected for side-by-side comparison.</span>
          </div>
          <Link
            to="/compare"
            className="px-4 py-1.5 bg-slate-950 text-white rounded-lg text-xs font-bold hover:bg-slate-800 transition-colors"
          >
            Compare Now →
          </Link>
        </div>
      )}

      {/* ─── Course Cards Grid ───────────────────────────────── */}
      {isLoading ? (
        <div className="py-20 text-center text-slate-400">Loading verified courses...</div>
      ) : courses.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
          <p className="text-base font-bold text-slate-700">No courses match your search criteria.</p>
          <p className="text-xs text-slate-500">Try resetting filters or searching with another keyword.</p>
          <button
            onClick={() => {
              setSearchInput('');
              setSearchParams(new URLSearchParams());
            }}
            className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => {
            const isSaved = isCourseSaved(course.id);
            const isCompared = comparedCourseIds.includes(course.id);

            return (
              <div
                key={course.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between overflow-hidden group"
              >
                <div className="p-6 space-y-4">
                  {/* Badge Row */}
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-1 bg-blue-50 text-blue-800 text-[10px] font-bold uppercase tracking-wider rounded-md">
                      {course.level}
                    </span>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      Avg. {course.salaryInsights?.average || '₹7.5 LPA'}
                    </span>
                  </div>

                  {/* Title & Stream */}
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">
                      {course.name}
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mt-0.5">
                      {course.stream || 'Professional Studies'} • {course.durationText}
                    </p>
                  </div>

                  {/* Eligibility */}
                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    <strong className="text-slate-800">Eligibility:</strong> {course.eligibilityCriteria}
                  </p>

                  {/* Salary Insight Badge Bar */}
                  <div className="p-3 bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-xl border border-slate-100 space-y-1">
                    <p className="text-[11px] font-bold text-slate-600 flex items-center justify-between">
                      <span>Salary Growth Spectrum:</span>
                      <span className="text-emerald-700 font-bold">{course.salaryInsights?.senior} Senior</span>
                    </p>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden flex">
                      <div className="w-1/3 bg-blue-400"></div>
                      <div className="w-1/3 bg-blue-600"></div>
                      <div className="w-1/3 bg-emerald-500"></div>
                    </div>
                  </div>

                  {/* Career tags */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Top Job Roles:</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(course.careerScope || ['Executive', 'Analyst']).slice(0, 3).map((role, idx) => (
                        <span key={idx} className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                          {role}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Actions Footer */}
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
                      onClick={() => {
                        setSelectedCourseForModal(course);
                        setIsModalOpen(true);
                      }}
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
      )}

      {/* Modal */}
      <QuickEnquiryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        defaultCourseName={selectedCourseForModal?.name}
        defaultCourseId={selectedCourseForModal?.id}
      />
    </div>
  );
};
