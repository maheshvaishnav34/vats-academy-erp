import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  Clock,
  CircleDot,
  AlertCircle,
  FileText,
  UserCheck,
  Award,
  CreditCard,
  GraduationCap,
  Building2,
  Phone,
  ArrowRight,
} from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { AdmissionTrackingResult, AdmissionTimelineStep } from '../../types/public.types';
import { useCandidateStore } from '../../stores/candidateStore';

export const AdmissionTrackingPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialAppNo = searchParams.get('ref') || '';
  const [appNoInput, setAppNoInput] = useState(initialAppNo);
  const [trackingData, setTrackingData] = useState<AdmissionTrackingResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { recentTrackingId, setRecentTrackingId } = useCandidateStore();

  const handleTrack = async (reference: string) => {
    if (!reference.trim()) return;
    setError(null);
    setIsLoading(true);
    try {
      const data = await publicApi.trackAdmission(reference.trim());
      setTrackingData(data);
      setRecentTrackingId(reference.trim());
      const newParams = new URLSearchParams(searchParams);
      newParams.set('ref', reference.trim());
      setSearchParams(newParams);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          `No application found for "${reference}". Please double-check your application number or registered phone number.`,
      );
      setTrackingData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialAppNo) {
      handleTrack(initialAppNo);
    } else if (recentTrackingId) {
      setAppNoInput(recentTrackingId);
      handleTrack(recentTrackingId);
    }
  }, []);

  const getStepIcon = (step: number, status: string) => {
    if (status === 'completed') {
      return <CheckCircle2 className="w-6 h-6 text-emerald-600" />;
    }
    if (status === 'in_progress') {
      return <CircleDot className="w-6 h-6 text-blue-600 animate-pulse" />;
    }
    return <Clock className="w-6 h-6 text-slate-300" />;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0B2545] to-[#133E6E] rounded-3xl p-8 sm:p-12 text-white relative shadow-lg overflow-hidden">
        <div className="max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300">
            <Search className="w-4 h-4" />
            Live Candidate Tracking
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Admission Status & Progress</h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Enter your Application Number (e.g. LEAD-2026-...) or registered 10-digit mobile number to view
            real-time verification, seat allocation, and document clearance progress.
          </p>
        </div>
      </div>

      {/* Tracker Search Input */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-2xl mx-auto -mt-6 sm:-mt-10 relative z-20">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleTrack(appNoInput);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              required
              placeholder="Application Reference No. or 10-digit Mobile"
              value={appNoInput}
              onChange={(e) => setAppNoInput(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading}
            className="px-6 py-2.5 bg-[#0B2545] hover:bg-[#07192F] text-white text-xs sm:text-sm font-bold rounded-xl shadow-md transition-all disabled:opacity-60 shrink-0"
          >
            {isLoading ? 'Checking Ledger...' : 'Track Admission'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Tracking Result Card */}
      {trackingData && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8 animate-fade-in">
          {/* Header Metadata */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Candidate</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                  {trackingData.currentStatus}
                </span>
              </div>
              <h2 className="text-2xl font-black text-slate-900 mt-1">{trackingData.candidateName}</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Program: <strong className="text-slate-900">{trackingData.programName}</strong> • {trackingData.branchName}
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-400">Reference Code:</span>
              <p className="text-base font-mono font-bold text-[#0B2545] bg-slate-100 px-3 py-1 rounded-lg inline-block">
                {trackingData.referenceCode}
              </p>
            </div>
          </div>

          {/* Visual Timeline (6 Steps) */}
          <div className="space-y-6">
            <h3 className="text-base font-bold text-slate-900">Admission Progress Timeline</h3>

            <div className="relative pl-6 sm:pl-8 space-y-8 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
              {trackingData.timeline.map((step) => {
                const isDone = step.status === 'completed';
                const isInProgress = step.status === 'in_progress';

                return (
                  <div key={step.step} className="relative flex items-start gap-4">
                    {/* Step Icon Badge */}
                    <div
                      className={`absolute -left-6 sm:-left-8 top-0 w-6 h-6 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-white border-2 transition-all ${
                        isDone
                          ? 'border-emerald-500 text-emerald-600 shadow-sm'
                          : isInProgress
                          ? 'border-blue-600 text-blue-600 ring-4 ring-blue-100'
                          : 'border-slate-200 text-slate-300'
                      }`}
                    >
                      {getStepIcon(step.step, step.status)}
                    </div>

                    {/* Step Content */}
                    <div
                      className={`p-4 rounded-2xl border flex-1 transition-all ${
                        isInProgress
                          ? 'bg-blue-50/60 border-blue-200 shadow-sm'
                          : isDone
                          ? 'bg-white border-slate-200'
                          : 'bg-slate-50/60 border-slate-100 opacity-70'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-black ${
                              isDone ? 'text-emerald-700' : isInProgress ? 'text-blue-700' : 'text-slate-400'
                            }`}
                          >
                            Stage {step.step}: {step.title}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            isDone
                              ? 'bg-emerald-100 text-emerald-800'
                              : isInProgress
                              ? 'bg-blue-100 text-blue-800 animate-pulse'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {step.status.replace('_', ' ')}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 leading-relaxed">{step.description}</p>
                      {step.timestamp && (
                        <p className="text-[10px] text-slate-400 mt-2">
                          Updated: {new Date(step.timestamp).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Help & Support Card */}
          <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50 p-4 rounded-2xl">
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-blue-600" />
              <div className="text-xs">
                <p className="font-bold text-slate-800">Need Immediate Assistance with Your Admission?</p>
                <p className="text-slate-500">Contact your dedicated counselor at the admissions desk.</p>
              </div>
            </div>
            <a
              href="tel:+919876543210"
              className="px-4 py-2 bg-[#0B2545] text-white text-xs font-bold rounded-lg hover:bg-slate-800"
            >
              Call +91 98765 43210
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
