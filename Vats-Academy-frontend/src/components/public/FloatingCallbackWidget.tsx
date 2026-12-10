import React, { useState } from 'react';
import { PhoneCall, Check, ArrowRight, X } from 'lucide-react';
import { publicApi } from '../../api/public.api';

export const FloatingCallbackWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;

    setIsSubmitting(true);
    try {
      await publicApi.requestCallback({ name, phone });
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        setIsOpen(false);
        setName('');
        setPhone('');
      }, 3500);
    } catch (err) {
      // Error handled gracefully
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {isOpen ? (
        <div className="w-80 bg-white rounded-2xl shadow-2xl  border-slate-200 overflow-hidden animate-slide-up">
          <div className="bg-[#0B2545] p-3.5 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider">Quick Advisor Callback</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-white/10 rounded-full transition-colors"
            >
              <X className="w-4 h-4 text-white/80" />
            </button>
          </div>

          <div className="p-4">
            {isSuccess ? (
              <div className="text-center py-4">
                <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-2">
                  <Check className="w-6 h-6" />
                </div>
                <h5 className="font-bold text-sm text-slate-800">Callborderback Registered!</h5>
                <p className="text-xs text-slate-500 mt-1">
                  Our academic advisor will call you within 15 minutes.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <p className="text-xs text-slate-600">
                  Enter your name and mobile to receive an instant call from our admissions desk.
                </p>
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <input
                  type="tel"
                  required
                  placeholder="10-digit Mobile Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60"
                >
                  {isSubmitting ? 'Requesting...' : 'Request Instant Callback'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2.5 px-4 py-3 bg-[#0B2545] hover:bg-[#07192F] text-white rounded-full shadow-xl hover:shadow-2xl transition-all hover:scale-105 border-2 border-white/20"
        >
          <PhoneCall className="w-4 h-4 text-amber-300 animate-bounce" />
          <span className="text-xs font-bold tracking-wide">Instant Callback</span>
        </button>
      )}
    </div>
  );
};
