import React, { useState } from 'react';
import { X, Send, CheckCircle2, Phone, Mail, User, BookOpen, Building2 } from 'lucide-react';
import { publicApi } from '../../api/public.api';

interface QuickEnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCourseName?: string;
  defaultCourseId?: string;
}

export const QuickEnquiryModal: React.FC<QuickEnquiryModalProps> = ({
  isOpen,
  onClose,
  defaultCourseName = '',
  defaultCourseId = '',
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [courseName, setCourseName] = useState(defaultCourseName);
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedLeadNo, setSubmittedLeadNo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setError('Name and valid phone number are required.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await publicApi.submitEnquiry({
        name,
        phone,
        email: email.trim() || undefined,
        courseName: courseName || defaultCourseName || 'General Program',
        courseId: defaultCourseId || undefined,
        message: message.trim() || undefined,
      });
      setSubmittedLeadNo(res.leadNo);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to submit enquiry. Please check your network.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setName('');
    setPhone('');
    setEmail('');
    setMessage('');
    setSubmittedLeadNo(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0B2545] to-[#133E6E] p-6 text-white relative">
          <button
            onClick={handleResetAndClose}
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold tracking-wide text-amber-300 uppercase mb-2">
            Free Admission Guidance
          </div>
          <h3 className="text-xl font-bold tracking-tight">Express Admission Enquiry</h3>
          <p className="text-xs text-blue-100 mt-1">
            Fill the details below to receive program brochures, fee schedules, and scholarship updates.
          </p>
        </div>

        {/* Content */}
        <div className="p-6">
          {submittedLeadNo ? (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-bold text-slate-800">Enquiry Registered!</h4>
              <p className="text-sm text-slate-600 mt-2">
                Thank you, <span className="font-semibold text-slate-900">{name}</span>. Your enquiry reference number is:
              </p>
              <div className="mt-3 inline-block px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg text-[#0B2545] font-mono font-bold text-base">
                {submittedLeadNo}
              </div>
              <p className="text-xs text-slate-500 mt-3">
                Our Senior Academic Advisor will reach out via WhatsApp & call shortly. You can also track your admission status anytime using this reference code.
              </p>
              <button
                onClick={handleResetAndClose}
                className="mt-6 w-full py-2.5 bg-[#0B2545] hover:bg-[#07192F] text-white rounded-xl font-semibold text-sm transition-colors"
              >
                Done & Return
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg font-medium">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rajveer Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Mobile Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      required
                      placeholder="10-digit number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      placeholder="name@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Interested Course / Degree
                </label>
                <div className="relative">
                  <BookOpen className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="e.g. Online MBA, MCA, B.Tech CS"
                    value={courseName}
                    onChange={(e) => setCourseName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Questions or Specific Requirements
                </label>
                <textarea
                  rows={2}
                  placeholder="Ask about fee installment, UGC recognition, online exams..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full p-3 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                ></textarea>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-[#0B2545] hover:bg-[#07192F] text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-900/20 transition-all disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  {isSubmitting ? 'Submitting to Admissions Desk...' : 'Submit Admission Enquiry'}
                </button>
                <p className="text-[11px] text-center text-slate-400 mt-2">
                  🔒 We respect your privacy. No spam or third-party sharing.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
