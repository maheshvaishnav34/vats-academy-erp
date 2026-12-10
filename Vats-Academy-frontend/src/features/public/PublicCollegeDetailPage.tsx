import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Building2,
  MapPin,
  Award,
  CheckCircle2,
  Briefcase,
  Users,
  Wifi,
  BookOpen,
  ArrowLeft,
  Calendar,
  Send,
} from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { PublicCollege } from '../../types/public.types';
import { QuickEnquiryModal } from '../../components/public/QuickEnquiryModal';
import { BookCounsellingModal } from '../../components/public/BookCounsellingModal';

export const PublicCollegeDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [college, setCollege] = useState<PublicCollege | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);
  const [isCounsellingOpen, setIsCounsellingOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    publicApi
      .getCollegeById(id)
      .then((data) => {
        setCollege(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Failed to get college', err);
        setIsLoading(false);
      });
  }, [id]);

  if (isLoading) {
    return <div className="py-24 text-center text-slate-500">Loading college profile...</div>;
  }

  if (!college) {
    return (
      <div className="max-w-xl mx-auto py-24 text-center space-y-4">
        <h3 className="text-xl font-bold text-slate-800">College Not Found</h3>
        <Link to="/colleges" className="inline-block px-4 py-2 bg-[#0B2545] text-white text-xs font-bold rounded-lg">
          ← Back to Colleges
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <Link to="/colleges" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to All Colleges
      </Link>

      {/* College Profile Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 h-64 lg:h-auto">
          <img
            src={college.image}
            alt={college.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-7 p-8 sm:p-10 space-y-5 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 bg-blue-100 text-[#0B2545] text-xs font-bold rounded-md">
                {college.naacRating}
              </span>
              <span className="px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-md">
                {college.affiliation}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">{college.name}</h1>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-red-500" />
              {college.city}, {college.state || 'India'}
            </p>

            <p className="text-sm text-slate-600 leading-relaxed">
              Equipped with modern laboratories, central digital libraries, and industry-sponsored incubators.
              Committed to providing globally competitive undergraduate and postgraduate credentials.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
            <button
              onClick={() => setIsEnquiryOpen(true)}
              className="px-6 py-2.5 bg-[#0B2545] hover:bg-[#07192F] text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              Direct Admission Enquiry
            </button>
            <button
              onClick={() => setIsCounsellingOpen(true)}
              className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition-colors"
            >
              Book Campus Counselling
            </button>
          </div>
        </div>
      </div>

      {/* Facilities & Placements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Placement Track Record */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-blue-600" />
            Placement Track Record
          </h3>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-4 bg-slate-50 rounded-xl">
              <p className="text-[10px] text-slate-500 uppercase font-bold">Highest Package</p>
              <p className="text-xl font-black text-emerald-700 mt-1">{college.placementRecord?.highestPackage}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl">
              <p className="text-[10px] text-slate-500 uppercase font-bold">Average CTC</p>
              <p className="text-xl font-black text-[#0B2545] mt-1">{college.placementRecord?.averagePackage}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl">
              <p className="text-[10px] text-slate-500 uppercase font-bold">Placement Rate</p>
              <p className="text-xl font-black text-blue-700 mt-1">{college.placementRecord?.placementPercentage}%</p>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Top Corporate Recruiters:
            </h4>
            <div className="flex flex-wrap gap-2">
              {(college.topRecruiters || []).map((rec, idx) => (
                <span key={idx} className="px-3 py-1 bg-slate-100 text-slate-800 rounded-lg text-xs font-semibold">
                  {rec}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Campus Facilities */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-amber-500" />
            Campus Facilities & Infrastructure
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(college.facilities || []).map((fac, idx) => (
              <div key={idx} className="flex items-center gap-2.5 p-3 bg-slate-50 rounded-xl">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-semibold text-slate-700">{fac}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <QuickEnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
      />

      <BookCounsellingModal
        isOpen={isCounsellingOpen}
        onClose={() => setIsCounsellingOpen(false)}
      />
    </div>
  );
};
