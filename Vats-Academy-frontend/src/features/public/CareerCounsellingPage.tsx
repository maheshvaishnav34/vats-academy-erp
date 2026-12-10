import React, { useState } from 'react';
import {
  Compass,
  Calendar,
  Clock,
  Video,
  Phone,
  MapPin,
  CheckCircle2,
  Users,
  Award,
  Sparkles,
} from 'lucide-react';
import { BookCounsellingModal } from '../../components/public/BookCounsellingModal';

export const CareerCounsellingPage: React.FC = () => {
  const [isBookingOpen, setIsBookingOpen] = useState(false);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0B2545] via-[#0D315D] to-[#133E6E] rounded-3xl p-8 sm:p-14 text-white relative shadow-xl overflow-hidden">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300">
            <Compass className="w-4 h-4" />
            1-on-1 Academic Mentorship
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">Free 1-on-1 Career Counselling</h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Confused about course selection, eligibility, university accreditations, or future career ROI?
            Book an appointment with a Senior Academic Advisor for impartial, verified guidance.
          </p>

          <div className="pt-2">
            <button
              onClick={() => setIsBookingOpen(true)}
              className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-[#0B2545] font-black text-xs sm:text-sm rounded-xl shadow-lg transition-transform hover:scale-105"
            >
              Schedule Your Free Session Now →
            </button>
          </div>
        </div>
      </div>

      {/* Methodology Section */}
      <div className="space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl font-black text-slate-900">How Our Counselling Works</h2>
          <p className="text-xs text-slate-500">
            A structured, 4-step framework to ensure you choose the degree that fits your aspirations and budget.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              step: '01',
              title: 'Academic Profile Audit',
              desc: 'Evaluate past marksheets, entrance scores, working background, and specific domain preferences.',
            },
            {
              step: '02',
              title: 'Curriculum & University Shortlisting',
              desc: 'Select from 28+ NAAC accredited institutions based on industry credibility and placement record.',
            },
            {
              step: '03',
              title: 'Fee Plan & EMI Structuring',
              desc: 'Get transparent breakdown of tuition fees, installment dates, and zero-percent interest EMI schemes.',
            },
            {
              step: '04',
              title: 'Application & Admission Guarantee',
              desc: 'Guided document submission, verification tracking, and prompt official university seat allocation.',
            },
          ].map((item, idx) => (
            <div key={idx} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <span className="text-2xl font-black text-blue-600">{item.step}</span>
              <h3 className="font-bold text-sm text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Modes of Counselling */}
      <div className="bg-slate-100 rounded-3xl p-8 sm:p-12 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <h2 className="text-2xl font-black text-slate-900">Choose Your Preferred Format</h2>
          <p className="text-xs text-slate-600">Connect with an advisor however it suits you best.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center mx-auto">
              <Video className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-slate-900">Virtual Video Call</h4>
            <p className="text-xs text-slate-600">
              Screen sharing for university brochures, fee comparison spreadsheets, and live syllabus walkthrough.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-xl flex items-center justify-center mx-auto">
              <Phone className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-slate-900">Telephone Consultation</h4>
            <p className="text-xs text-slate-600">
              Quick 15-minute voice call to clear eligibility doubts, semester schedules, or document criteria.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 bg-amber-100 text-amber-700 rounded-xl flex items-center justify-center mx-auto">
              <MapPin className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-sm text-slate-900">In-Person Campus Visit</h4>
            <p className="text-xs text-slate-600">
              Visit any of our 9 branch counseling centers across Delhi NCR, Bengaluru, Jaipur, and Mumbai.
            </p>
          </div>
        </div>

        <div className="text-center pt-4">
          <button
            onClick={() => setIsBookingOpen(true)}
            className="px-8 py-3.5 bg-[#0B2545] hover:bg-[#07192F] text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg transition-all"
          >
            Book Free Counselling Appointment
          </button>
        </div>
      </div>

      <BookCounsellingModal
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
      />
    </div>
  );
};
