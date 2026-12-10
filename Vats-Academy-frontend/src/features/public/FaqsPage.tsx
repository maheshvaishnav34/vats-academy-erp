import React, { useEffect, useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { PublicFaq } from '../../types/public.types';

export const FaqsPage: React.FC = () => {
  const [faqs, setFaqs] = useState<PublicFaq[]>([]);
  const [search, setSearch] = useState('');
  const [openIds, setOpenIds] = useState<string[]>(['faq-1']);

  useEffect(() => {
    publicApi.getFaqs().then((data) => setFaqs(data));
  }, []);

  const toggleFaq = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const filteredFaqs = faqs.filter(
    (f) =>
      f.question.toLowerCase().includes(search.toLowerCase()) ||
      f.answer.toLowerCase().includes(search.toLowerCase()) ||
      f.category.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0B2545] to-[#133E6E] rounded-3xl p-8 sm:p-14 text-white relative shadow-xl overflow-hidden">
        <div className="max-w-2xl space-y-4">
          <span className="px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300">
            Frequently Asked Questions
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">Got Questions? We Have Answers.</h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Clear, transparent answers about UGC entitlements, examinations, fees in zero percent EMI,
            and degree delivery procedures.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
        <input
          type="text"
          placeholder="Search questions (e.g. exams, fees, online degree recognition)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-11 pr-4 py-3 text-xs sm:text-sm border border-slate-200 rounded-2xl bg-white shadow-sm focus:ring-2 focus:ring-blue-500 outline-none"
        />
      </div>

      {/* Accordion List */}
      <div className="space-y-4">
        {filteredFaqs.map((faq) => {
          const isOpen = openIds.includes(faq.id);
          return (
            <div
              key={faq.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm transition-all"
            >
              <button
                type="button"
                onClick={() => toggleFaq(faq.id)}
                className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
              >
                <div>
                  <span className="text-[10px] uppercase font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    {faq.category}
                  </span>
                  <h4 className="font-bold text-sm sm:text-base text-slate-900 mt-1">{faq.question}</h4>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="p-5 pt-0 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/50">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
