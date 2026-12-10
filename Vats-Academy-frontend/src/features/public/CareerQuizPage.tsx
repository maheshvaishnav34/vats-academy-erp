import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Building,
  RotateCcw,
  Star,
  Send,
  Scale,
} from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { CareerQuizAnswers, AIRecommendationResult } from '../../types/public.types';
import { useCandidateStore } from '../../stores/candidateStore';
import { QuickEnquiryModal } from '../../components/public/QuickEnquiryModal';

export const CareerQuizPage: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(1);
  const [answers, setAnswers] = useState<CareerQuizAnswers>({
    currentEducation: '12th Standard / Higher Secondary',
    interestDomain: 'Technology & Computing',
    workStyle: 'Problem Solving & Logic',
    budgetRange: '₹1.5 Lakh - ₹3.0 Lakhs',
    preferredMode: 'Online Degree',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<AIRecommendationResult | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCourseForModal, setSelectedCourseForModal] = useState<string>('');

  const { setLastQuizResult, toggleSaveCourse, isCourseSaved } = useCandidateStore();

  const handleNext = () => {
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1);
    } else {
      evaluateQuiz();
    }
  };

  const evaluateQuiz = async () => {
    setIsLoading(true);
    try {
      const data = await publicApi.evaluateQuiz(answers);
      setResult(data);
      setLastQuizResult(data);
    } catch (err) {
      console.error('Quiz evaluation error', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestart = () => {
    setResult(null);
    setCurrentStep(1);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Banner */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-[#0B2545] rounded-3xl p-8 sm:p-12 text-white relative shadow-xl overflow-hidden">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300">
            <Sparkles className="w-4 h-4 text-amber-300" />
            AI Recommendation Engine (Phase 1)
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">AI Career Interest Assessment</h1>
          <p className="text-sm text-purple-100 leading-relaxed">
            Answer 5 quick questions about your educational background, core interests, and career goals.
            Our algorithm matches you with the highest-fit accredited degree programs and university partners.
          </p>
        </div>
      </div>

      {!result ? (
        /* Quiz Questions Wizard */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
              <span>Question {currentStep} of 5</span>
              <span>{Math.round((currentStep / 5) * 100)}% Complete</span>
            </div>
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-purple-600 to-indigo-600 h-full transition-all duration-300"
                style={{ width: `${(currentStep / 5) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* Step 1: Current Education */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">What is your current highest qualification?</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  '10+2 / Intermediate (Science)',
                  '10+2 / Intermediate (Commerce)',
                  '10+2 / Intermediate (Arts/Humanities)',
                  'Graduation in Any Stream (BA / B.Com / B.Sc)',
                  'Technical Graduation (BCA / B.Tech / B.Sc IT)',
                  'Diploma / Polytechnic Holder',
                ].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers({ ...answers, currentEducation: opt })}
                    className={`p-4 rounded-xl text-left text-xs sm:text-sm font-semibold border transition-all ${
                      answers.currentEducation === opt
                        ? 'border-purple-600 bg-purple-50/70 text-purple-900 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 2: Domain of Interest */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Which career domain excites you the most?</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  'Technology & Software Development (AI, Cloud, Coding)',
                  'Business Leadership & Executive Management',
                  'Banking, Wealth, FinTech & Corporate Finance',
                  'Marketing, Digital Branding & Media',
                  'Data Science, Business Intelligence & Analytics',
                  'Healthcare Administration & Allied Sciences',
                ].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers({ ...answers, interestDomain: opt })}
                    className={`p-4 rounded-xl text-left text-xs sm:text-sm font-semibold border transition-all ${
                      answers.interestDomain === opt
                        ? 'border-purple-600 bg-purple-50/70 text-purple-900 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Work Style */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">What work environment and style aligns best with you?</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  'Problem Solving, Algorithms & Technical Architecture',
                  'Leading Teams, Client Meetings & Corporate Strategy',
                  'Financial Modelling, Balance Sheets & Risk Auditing',
                  'Creative Campaigns, Product UX & Brand Storytelling',
                ].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers({ ...answers, workStyle: opt })}
                    className={`p-4 rounded-xl text-left text-xs sm:text-sm font-semibold border transition-all ${
                      answers.workStyle === opt
                        ? 'border-purple-600 bg-purple-50/70 text-purple-900 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 4: Budget Range */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">What is your target budget for your degree?</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  'Under ₹1.0 Lakh (Affordable Government/Distance)',
                  '₹1.0 Lakh - ₹2.5 Lakhs (Standard University Online)',
                  '₹2.5 Lakhs - ₹4.5 Lakhs (Executive Tier-1 Programs)',
                  'Need 0% Interest EMI / Scholarship Assistance',
                ].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers({ ...answers, budgetRange: opt })}
                    className={`p-4 rounded-xl text-left text-xs sm:text-sm font-semibold border transition-all ${
                      answers.budgetRange === opt
                        ? 'border-purple-600 bg-purple-50/70 text-purple-900 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 5: Preferred Mode */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-slate-900">How would you prefer to complete your studies?</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  '100% Online Degree (Flexible weekend lectures & LMS)',
                  'Regular On-Campus (Full-time university attendance)',
                  'Hybrid / Distance Mode (Self-paced study material)',
                  'Executive / Working Professional Evening Batches',
                ].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setAnswers({ ...answers, preferredMode: opt })}
                    className={`p-4 rounded-xl text-left text-xs sm:text-sm font-semibold border transition-all ${
                      answers.preferredMode === opt
                        ? 'border-purple-600 bg-purple-50/70 text-purple-900 shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Nav Buttons */}
          <div className="flex items-center justify-between pt-6 border-t border-slate-100">
            <button
              type="button"
              disabled={currentStep === 1}
              onClick={() => setCurrentStep(currentStep - 1)}
              className="px-5 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 disabled:opacity-30"
            >
              ← Previous
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={handleNext}
              className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-600/20 flex items-center gap-2 transition-all disabled:opacity-60"
            >
              {currentStep === 5
                ? isLoading
                  ? 'Calculating AI Matches...'
                  : 'Generate Recommendations'
                : 'Next Question →'}
            </button>
          </div>
        </div>
      ) : (
        /* AI Recommendations Result Screen */
        <div className="space-y-8 animate-fade-in">
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-emerald-950 text-sm">Career Profile Generated!</h4>
                <p className="text-xs text-emerald-700">
                  Target Domain: {answers.interestDomain} • Mode: {answers.preferredMode}
                </p>
              </div>
            </div>
            <button
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-emerald-800 border border-emerald-300 rounded-lg text-xs font-bold hover:bg-emerald-100/50"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Retake Quiz
            </button>
          </div>

          {/* Top Course Matches */}
          <div className="space-y-4">
            <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-purple-700" />
              Recommended Degree Programs for You
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {result.recommendations.topCourses.map((item, idx) => {
                const isSaved = isCourseSaved(item.course.id);
                return (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-all space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold px-2 py-0.5 bg-purple-100 text-purple-800 rounded">
                          {item.course.level}
                        </span>
                        <span className="text-xs font-black text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                          {item.matchScore}% Match
                        </span>
                      </div>

                      <h4 className="font-bold text-base text-slate-900">{item.course.name}</h4>
                      <p className="text-xs text-slate-500">{item.course.durationText}</p>

                      <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 leading-relaxed">
                        <strong className="text-purple-900">AI Rationale:</strong> {item.rationale}
                      </p>

                      <div className="pt-1">
                        <p className="text-[11px] font-bold text-slate-400 uppercase">Average Industry CTC:</p>
                        <p className="text-sm font-black text-emerald-700">{item.course.salaryInsights?.average}</p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => toggleSaveCourse(item.course)}
                        className={`p-2 rounded-lg border text-xs transition-colors ${
                          isSaved ? 'bg-amber-50 border-amber-300 text-amber-600' : 'bg-white border-slate-200'
                        }`}
                        title="Save to Candidate Portal"
                      >
                        <Star className={`w-4 h-4 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`} />
                      </button>

                      <Link
                        to={`/courses/${item.course.id}`}
                        className="px-3 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900"
                      >
                        Details
                      </Link>

                      <button
                        onClick={() => {
                          setSelectedCourseForModal(item.course.name);
                          setIsModalOpen(true);
                        }}
                        className="px-3.5 py-1.5 bg-[#0B2545] text-white text-xs font-bold rounded-lg hover:bg-slate-800"
                      >
                        Enquire
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top College Matches */}
          <div className="space-y-4">
            <h3 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <Building className="w-5 h-5 text-blue-700" />
              Recommended Partner Campuses
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {result.recommendations.topColleges.map((colItem, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-all space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">{colItem.college.city}</span>
                    <span className="text-xs font-black text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                      {colItem.matchScore}% Compatibility
                    </span>
                  </div>

                  <h4 className="font-bold text-base text-slate-900">{colItem.college.name}</h4>
                  <p className="text-xs text-slate-600">{colItem.college.affiliation} • {colItem.college.naacRating}</p>
                  <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    {colItem.rationale}
                  </p>

                  <div className="pt-2 flex items-center justify-between">
                    <Link
                      to={`/colleges/${colItem.college.id}`}
                      className="text-xs font-bold text-blue-700 hover:underline"
                    >
                      View Campus Profile →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <QuickEnquiryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        defaultCourseName={selectedCourseForModal}
      />
    </div>
  );
};
