import React, { useEffect, useState } from 'react';
import { MapPin, Phone, Mail, Building, Clock } from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { PublicBranch } from '../../types/public.types';
import { QuickEnquiryModal } from '../../components/public/QuickEnquiryModal';

export const ContactUsPage: React.FC = () => {
  const [branches, setBranches] = useState<PublicBranch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<PublicBranch | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    publicApi.getBranches().then((data) => {
      setBranches(data);
      if (data.length > 0) setSelectedBranch(data[0] || null);
    });
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0B2545] to-[#133E6E] rounded-3xl p-8 sm:p-14 text-white relative shadow-xl overflow-hidden">
        <div className="max-w-2xl space-y-4">
          <span className="px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300">
            Branch Network & Helplines
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">Contact Vats Academy</h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Reach out to our admissions helpdesk or visit any of our regional campus centers across India.
            Our counselors are available Monday to Saturday, 9:00 AM to 7:00 PM.
          </p>
        </div>
      </div>

      {/* Contact Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-2 shadow-sm">
          <Phone className="w-8 h-8 text-emerald-600 mx-auto" />
          <h4 className="font-bold text-sm text-slate-900">National Helpline</h4>
          <p className="text-sm font-bold text-[#0B2545]">+91 98765 43210</p>
          <p className="text-xs text-slate-500">Toll-free student advisory</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-2 shadow-sm">
          <Mail className="w-8 h-8 text-blue-600 mx-auto" />
          <h4 className="font-bold text-sm text-slate-900">Email Admissions</h4>
          <p className="text-sm font-bold text-[#0B2545]">admissions@vatsacademy.in</p>
          <p className="text-xs text-slate-500">Official document clearance desk</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-2 shadow-sm">
          <Clock className="w-8 h-8 text-amber-600 mx-auto" />
          <h4 className="font-bold text-sm text-slate-900">Working Hours</h4>
          <p className="text-sm font-bold text-[#0B2545]">Mon - Sat: 9:00 AM - 7:00 PM</p>
          <p className="text-xs text-slate-500">Sunday by appointment only</p>
        </div>
      </div>

      {/* Branch Locator */}
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black text-slate-900">Branch & Admission Centers</h2>
            <p className="text-xs text-slate-500">Select a branch center to view full address and counselor contact.</p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-[#0B2545] text-white text-xs font-bold rounded-xl"
          >
            Request In-Person Appointment
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {branches.map((b) => (
            <div
              key={b.id}
              onClick={() => setSelectedBranch(b)}
              className={`p-5 rounded-2xl border cursor-pointer transition-all ${
                selectedBranch?.id === b.id
                  ? 'border-blue-600 bg-blue-50/60 shadow-md ring-2 ring-blue-600/20'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <Building className="w-4 h-4 text-blue-600" />
                <h4 className="font-bold text-sm text-slate-900">{b.name}</h4>
              </div>
              <p className="text-xs text-slate-600 flex items-start gap-1.5 leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                <span>{b.address || `${b.city}, ${b.state || 'India'}`}</span>
              </p>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-2">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>{b.phone || '+91 98765 43210'}</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      <QuickEnquiryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        defaultCourseName="Branch In-Person Visit"
      />
    </div>
  );
};
