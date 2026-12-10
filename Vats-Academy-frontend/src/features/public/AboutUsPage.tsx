import React from 'react';
import {
  ShieldCheck,
  Award,
  Users,
  Target,
  GraduationCap,
  Building,
  CheckCircle,
} from 'lucide-react';

export const AboutUsPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0B2545] to-[#133E6E] rounded-3xl p-8 sm:p-14 text-white relative shadow-xl overflow-hidden">
        <div className="max-w-2xl space-y-4">
          <span className="px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300">
            About Vats Academy
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            Pioneering Higher Education & Career Admissions
          </h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Founded with the mission to eliminate opacity in university admissions, Vats Academy provides students,
            working professionals, and institutions an integrated platform for accredited degree exploration,
            academic counselling, and verifiable enrollment.
          </p>
        </div>
      </div>

      {/* Vision & Mission */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Our Core Mission</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            To empower 1,00,000+ candidates by 2030 with accessible, accredited, and industry-relevant higher education.
            We ensure every student receives 100% transparent fee structures, UGC-compliant curriculum, and
            transformative career placement support.
          </p>
        </div>

        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">Our Institutional Vision</h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            To be India's premier academic facilitation network — bridging the gap between prestigious universities
            and ambitious learners through state-of-the-art enterprise ERP systems, AI decision engines, and dedicated mentors.
          </p>
        </div>
      </div>

      {/* Accreditations & Recognitions */}
      <div className="bg-slate-100 rounded-3xl p-8 sm:p-12 space-y-6">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <h2 className="text-2xl font-black text-slate-900">Statutory Compliances & Approvals</h2>
          <p className="text-xs text-slate-600">All partner universities uphold statutory government approvals.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-1">
            <ShieldCheck className="w-6 h-6 text-emerald-600 mx-auto" />
            <p className="font-bold text-sm text-slate-900">UGC Entitled</p>
            <p className="text-[11px] text-slate-500">University Grants Commission</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-1">
            <Award className="w-6 h-6 text-blue-600 mx-auto" />
            <p className="font-bold text-sm text-slate-900">NAAC 'A+' Grade</p>
            <p className="text-[11px] text-slate-500">National Assessment Council</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-1">
            <Building className="w-6 h-6 text-amber-600 mx-auto" />
            <p className="font-bold text-sm text-slate-900">AICTE Approved</p>
            <p className="text-[11px] text-slate-500">Technical Education Council</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-1">
            <GraduationCap className="w-6 h-6 text-purple-600 mx-auto" />
            <p className="font-bold text-sm text-slate-900">DEB Recognized</p>
            <p className="text-[11px] text-slate-500">Distance Education Bureau</p>
          </div>
        </div>
      </div>
    </div>
  );
};
