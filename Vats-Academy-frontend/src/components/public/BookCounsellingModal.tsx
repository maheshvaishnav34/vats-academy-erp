import React, { useState } from 'react';
import { X, Calendar, Clock, Video, MapPin, Phone, User, CheckCircle2 } from 'lucide-react';
import { publicApi } from '../../api/public.api';

interface BookCounsellingModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCourseName?: string;
}

export const BookCounsellingModal: React.FC<BookCounsellingModalProps> = ({
  isOpen,
  onClose,
  defaultCourseName = '',
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [mode, setMode] = useState<'PHONE' | 'IN_PERSON' | 'VIDEO'>('VIDEO');
  const [preferredDate, setPreferredDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0],
  );
  const [timeSlot, setTimeSlot] = useState('11:00 AM - 12:00 PM');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingRef, setBookingRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !preferredDate) {
      setError('Name, phone number and preferred date are required.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await publicApi.bookCounselling({
        name,
        phone,
        email: email.trim() || undefined,
        preferredDate,
        preferredTimeSlot: timeSlot,
        mode,
        notes: notes.trim() ? `${defaultCourseName ? `[${defaultCourseName}] ` : ''}${notes}` : defaultCourseName,
      });
      setBookingRef(res.bookingReference || res.leadNo);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to book session. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setName('');
    setPhone('');
    setEmail('');
    setNotes('');
    setBookingRef(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0B2545] to-[#0A3D62] p-6 text-white relative">
          <button
            onClick={handleResetAndClose}
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-400 text-[#0B2545] rounded-full text-xs font-bold tracking-wide uppercase mb-2">
            1-on-1 Academic Mentorship
          </div>
          <h3 className="text-xl font-bold tracking-tight">Book Free Career Counselling</h3>
          <p className="text-xs text-blue-100 mt-1">
            Connect with a Senior Academic Advisor to evaluate college approvals, career growth, and degree pathways.
          </p>
        </div>

        {/* Content */}
        <div className="p-6">
          {bookingRef ? (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h4 className="text-xl font-bold text-slate-800">Counselling Session Confirmed!</h4>
              <p className="text-sm text-slate-600 mt-2">
                Your appointment has been reserved for <span className="font-semibold">{preferredDate} ({timeSlot})</span>.
              </p>
              <div className="mt-3 inline-block px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg text-[#0B2545] font-mono font-bold text-sm">
                Booking ID: {bookingRef}
              </div>
              <p className="text-xs text-slate-500 mt-4 leading-relaxed">
                A calendar invitation and advisor WhatsApp connection details have been generated. Our counselor will meet you via your chosen mode ({mode}).
              </p>
              <button
                onClick={handleResetAndClose}
                className="mt-6 w-full py-2.5 bg-[#0B2545] hover:bg-[#07192F] text-white rounded-xl font-semibold text-sm transition-colors"
              >
                Close & Return
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg font-medium">
                  {error}
                </div>
              )}

              {/* Mode Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Choose Counselling Mode
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setMode('VIDEO')}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      mode === 'VIDEO'
                        ? 'border-blue-600 bg-blue-50 text-[#0B2545] font-bold shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600 text-xs'
                    }`}
                  >
                    <Video className="w-4 h-4 mx-auto mb-1 text-blue-600" />
                    <span className="text-xs">Google Meet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('PHONE')}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      mode === 'PHONE'
                        ? 'border-blue-600 bg-blue-50 text-[#0B2545] font-bold shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600 text-xs'
                    }`}
                  >
                    <Phone className="w-4 h-4 mx-auto mb-1 text-emerald-600" />
                    <span className="text-xs">Direct Call</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMode('IN_PERSON')}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      mode === 'IN_PERSON'
                        ? 'border-blue-600 bg-blue-50 text-[#0B2545] font-bold shadow-sm'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600 text-xs'
                    }`}
                  >
                    <MapPin className="w-4 h-4 mx-auto mb-1 text-amber-600" />
                    <span className="text-xs">Visit Branch</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="Candidate Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Phone Number *
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      required
                      placeholder="WhatsApp Mobile"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                    Preferred Date *
                  </label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="date"
                      required
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                  Preferred Time Slot
                </label>
                <div className="relative">
                  <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <select
                    value={timeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                  >
                    <option value="10:00 AM - 11:00 AM">Morning (10:00 AM - 11:00 AM)</option>
                    <option value="11:00 AM - 12:00 PM">Morning (11:00 AM - 12:00 PM)</option>
                    <option value="02:00 PM - 03:00 PM">Afternoon (02:00 PM - 03:00 PM)</option>
                    <option value="04:00 PM - 05:00 PM">Evening (04:00 PM - 05:00 PM)</option>
                    <option value="06:00 PM - 07:00 PM">Late Evening (06:00 PM - 07:00 PM)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-[#0B2545] hover:bg-[#07192F] text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-900/20 transition-all disabled:opacity-60"
                >
                  <Calendar className="w-4 h-4" />
                  {isSubmitting ? 'Confirming Appointment...' : 'Confirm 1-on-1 Counselling'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
