import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  Plus,
  Trash2,
  CheckCircle,
  Clock,
  BookOpen,
  DollarSign,
  TrendingUp,
  Building,
  Award,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { PublicCourse, PublicCollege } from '../../types/public.types';
import { useCandidateStore } from '../../stores/candidateStore';
import { QuickEnquiryModal } from '../../components/public/QuickEnquiryModal';

export const ComparisonPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'courses' | 'colleges'>('courses');
  const [comparedCourses, setComparedCourses] = useState<PublicCourse[]>([]);
  const [comparedColleges, setComparedColleges] = useState<PublicCollege[]>([]);
  const [allAvailableCourses, setAllAvailableCourses] = useState<PublicCourse[]>([]);
  const [allAvailableColleges, setAllAvailableColleges] = useState<PublicCollege[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [selectedItemForEnquiry, setSelectedItemForEnquiry] = useState<string>('');

  const {
    comparedCourseIds,
    comparedCollegeIds,
    toggleCompareCourse,
    toggleCompareCollege,
    setComparedCourses: updateComparedCourses,
    setComparedColleges: updateComparedColleges,
  } = useCandidateStore();

  // Load comparison data whenever IDs change
  useEffect(() => {
    setIsLoading(true);
    if (activeTab === 'courses') {
      if (comparedCourseIds.length > 0) {
        publicApi
          .compareCourses(comparedCourseIds)
          .then((data) => {
            setComparedCourses(data);
            setIsLoading(false);
          })
          .catch(() => setIsLoading(false));
      } else {
        setComparedCourses([]);
        setIsLoading(false);
      }
    } else {
      if (comparedCollegeIds.length > 0) {
        publicApi
          .compareColleges(comparedCollegeIds)
          .then((data) => {
            setComparedColleges(data);
            setIsLoading(false);
          })
          .catch(() => setIsLoading(false));
      } else {
        setComparedColleges([]);
        setIsLoading(false);
      }
    }
  }, [activeTab, comparedCourseIds, comparedCollegeIds]);

  // Load all items for dropdown selector
  useEffect(() => {
    publicApi.getCourses({ limit: 40 }).then(setAllAvailableCourses).catch(console.error);
    publicApi.getColleges({ limit: 20 }).then(setAllAvailableColleges).catch(console.error);
  }, []);

  const handleAddCourse = (courseId: string) => {
    if (!courseId) return;
    if (comparedCourseIds.length >= 3) {
      alert('You can compare a maximum of 3 courses simultaneously.');
      return;
    }
    toggleCompareCourse(courseId);
  };

  const handleAddCollege = (collegeId: string) => {
    if (!collegeId) return;
    if (comparedCollegeIds.length >= 3) {
      alert('You can compare a maximum of 3 colleges simultaneously.');
      return;
    }
    toggleCompareCollege(collegeId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Page Header */}
      <div className="bg-gradient-to-r from-[#0B2545] to-[#133E6E] rounded-3xl p-8 sm:p-12 text-white relative shadow-lg">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300">
            <Scale className="w-4 h-4" />
            Decision Intelligence Matrix
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Side-by-Side Comparison</h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Evaluate up to 3 programs or partner campuses across eligibility, tuition fees, career scopes,
            and highest salary packages to make an informed academic decision.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setActiveTab('courses')}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all ${
              activeTab === 'courses'
                ? 'bg-[#0B2545] text-white shadow-md'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            Compare Courses ({comparedCourseIds.length}/3)
          </button>

          <button
            onClick={() => setActiveTab('colleges')}
            className={`px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all ${
              activeTab === 'colleges'
                ? 'bg-[#0B2545] text-white shadow-md'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            Compare Colleges ({comparedCollegeIds.length}/3)
          </button>
        </div>

        {/* Quick Add Selector */}
        {activeTab === 'courses' && comparedCourseIds.length < 3 && (
          <div className="hidden sm:flex items-center gap-2">
            <select
              onChange={(e) => {
                handleAddCourse(e.target.value);
                e.target.value = '';
              }}
              defaultValue=""
              className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700 outline-none"
            >
              <option value="" disabled>+ Add Course to Compare</option>
              {allAvailableCourses
                .filter((c) => !comparedCourseIds.includes(c.id))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.level})
                  </option>
                ))}
            </select>
          </div>
        )}

        {activeTab === 'colleges' && comparedCollegeIds.length < 3 && (
          <div className="hidden sm:flex items-center gap-2">
            <select
              onChange={(e) => {
                handleAddCollege(e.target.value);
                e.target.value = '';
              }}
              defaultValue=""
              className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white text-slate-700 outline-none"
            >
              <option value="" disabled>+ Add Campus to Compare</option>
              {allAvailableColleges
                .filter((col) => !comparedCollegeIds.includes(col.id))
                .map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name} ({col.city})
                  </option>
                ))}
            </select>
          </div>
        )}
      </div>

      {/* ─── Courses Comparison Matrix ───────────────────────── */}
      {activeTab === 'courses' && (
        <div>
          {comparedCourses.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-4">
              <div className="w-14 h-14 bg-blue-50 text-[#0B2545] rounded-full flex items-center justify-center mx-auto">
                <Scale className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">No Courses Selected for Comparison</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Visit the Course Catalog and click "Compare" on up to 3 programs, or pick from the dropdown above.
              </p>
              <Link
                to="/courses"
                className="inline-block px-5 py-2.5 bg-[#0B2545] text-white text-xs font-bold rounded-xl"
              >
                Browse Course Catalog
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200 shadow-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70">
                    <th className="p-4 w-48 font-bold text-slate-500 uppercase tracking-wider">Parameters</th>
                    {comparedCourses.map((c) => (
                      <th key={c.id} className="p-4 font-bold text-slate-900 border-l border-slate-200">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-100 text-blue-800 rounded">
                              {c.level}
                            </span>
                            <h4 className="text-sm font-black text-slate-900 mt-1">{c.name}</h4>
                            <p className="text-[11px] text-slate-500">{c.code}</p>
                          </div>
                          <button
                            onClick={() => toggleCompareCourse(c.id)}
                            className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded transition-colors"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {/* Duration */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Program Duration</td>
                    {comparedCourses.map((c) => (
                      <td key={c.id} className="p-4 border-l border-slate-200 font-semibold text-slate-900">
                        {c.durationText}
                      </td>
                    ))}
                  </tr>

                  {/* Academic Stream */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Discipline / Stream</td>
                    {comparedCourses.map((c) => (
                      <td key={c.id} className="p-4 border-l border-slate-200">
                        {c.stream}
                      </td>
                    ))}
                  </tr>

                  {/* Tuition Fee Structure */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Indicative Tuition Fee</td>
                    {comparedCourses.map((c) => (
                      <td key={c.id} className="p-4 border-l border-slate-200 font-bold text-[#0B2545]">
                        {c.feesFormatted}
                      </td>
                    ))}
                  </tr>

                  {/* Average Salary Package */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Average Industry CTC</td>
                    {comparedCourses.map((c) => (
                      <td key={c.id} className="p-4 border-l border-slate-200 font-black text-emerald-700">
                        {c.salaryInsights?.average}
                      </td>
                    ))}
                  </tr>

                  {/* Senior Leadership CTC */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Senior Leadership CTC</td>
                    {comparedCourses.map((c) => (
                      <td key={c.id} className="p-4 border-l border-slate-200 font-bold text-slate-900">
                        {c.salaryInsights?.senior}
                      </td>
                    ))}
                  </tr>

                  {/* Eligibility Criteria */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Eligibility Criteria</td>
                    {comparedCourses.map((c) => (
                      <td key={c.id} className="p-4 border-l border-slate-200 leading-relaxed text-xs">
                        {c.eligibilityCriteria}
                      </td>
                    ))}
                  </tr>

                  {/* Career Scope */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Top Job Designations</td>
                    {comparedCourses.map((c) => (
                      <td key={c.id} className="p-4 border-l border-slate-200">
                        <div className="flex flex-wrap gap-1">
                          {(c.careerScope || []).map((role, idx) => (
                            <span key={idx} className="px-2 py-0.5 bg-blue-50 text-blue-800 rounded text-[11px] font-medium">
                              {role}
                            </span>
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* Actions */}
                  <tr className="bg-slate-50/50">
                    <td className="p-4 font-semibold text-slate-500">Apply & Details</td>
                    {comparedCourses.map((c) => (
                      <td key={c.id} className="p-4 border-l border-slate-200">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/courses/${c.id}`}
                            className="px-3 py-1.5 bg-white border border-slate-200 text-slate-800 rounded-lg font-bold text-xs hover:bg-slate-50"
                          >
                            Curriculum
                          </Link>
                          <button
                            onClick={() => {
                              setSelectedItemForEnquiry(c.name);
                              setIsEnquiryOpen(true);
                            }}
                            className="px-3 py-1.5 bg-[#0B2545] text-white rounded-lg font-bold text-xs hover:bg-slate-800"
                          >
                            Enquire
                          </button>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ─── Colleges Comparison Matrix ──────────────────────── */}
      {activeTab === 'colleges' && (
        <div>
          {comparedColleges.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-4">
              <div className="w-14 h-14 bg-blue-50 text-[#0B2545] rounded-full flex items-center justify-center mx-auto">
                <Building className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">No Colleges Selected for Comparison</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Visit the College Directory and click "Compare" on partner campuses.
              </p>
              <Link
                to="/colleges"
                className="inline-block px-5 py-2.5 bg-[#0B2545] text-white text-xs font-bold rounded-xl"
              >
                Browse Colleges
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200 shadow-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70">
                    <th className="p-4 w-48 font-bold text-slate-500 uppercase tracking-wider">Campus Details</th>
                    {comparedColleges.map((col) => (
                      <th key={col.id} className="p-4 font-bold text-slate-900 border-l border-slate-200">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded">
                              {col.naacRating}
                            </span>
                            <h4 className="text-sm font-black text-slate-900 mt-1">{col.name}</h4>
                            <p className="text-[11px] text-slate-500">{col.city}, {col.state || 'India'}</p>
                          </div>
                          <button
                            onClick={() => toggleCompareCollege(col.id)}
                            className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {/* Affiliation */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">University Affiliation</td>
                    {comparedColleges.map((col) => (
                      <td key={col.id} className="p-4 border-l border-slate-200 font-medium">
                        {col.affiliation}
                      </td>
                    ))}
                  </tr>

                  {/* Highest Package */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Highest Placement Package</td>
                    {comparedColleges.map((col) => (
                      <td key={col.id} className="p-4 border-l border-slate-200 font-black text-emerald-700">
                        {col.placementRecord?.highestPackage}
                      </td>
                    ))}
                  </tr>

                  {/* Average Package */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Average Package</td>
                    {comparedColleges.map((col) => (
                      <td key={col.id} className="p-4 border-l border-slate-200 font-bold text-[#0B2545]">
                        {col.placementRecord?.averagePackage}
                      </td>
                    ))}
                  </tr>

                  {/* Campus Facilities */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Campus Infrastructure</td>
                    {comparedColleges.map((col) => (
                      <td key={col.id} className="p-4 border-l border-slate-200">
                        <div className="space-y-1">
                          {(col.facilities || []).slice(0, 4).map((f, i) => (
                            <p key={i} className="text-[11px] text-slate-600">✓ {f}</p>
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* Top Recruiters */}
                  <tr>
                    <td className="p-4 font-semibold text-slate-500 bg-slate-50/30">Top Recruiters</td>
                    {comparedColleges.map((col) => (
                      <td key={col.id} className="p-4 border-l border-slate-200">
                        <div className="flex flex-wrap gap-1">
                          {(col.topRecruiters || []).slice(0, 5).map((r, i) => (
                            <span key={i} className="px-2 py-0.5 bg-slate-100 rounded text-[11px] font-semibold text-slate-700">
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Quick Modal */}
      <QuickEnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        defaultCourseName={selectedItemForEnquiry}
      />
    </div>
  );
};
