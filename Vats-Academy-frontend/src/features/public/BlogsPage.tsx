import React, { useEffect, useState } from 'react';
import { BookOpen, Calendar, Clock, ArrowRight, Tag } from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { PublicBlog } from '../../types/public.types';

export const BlogsPage: React.FC = () => {
  const [blogs, setBlogs] = useState<PublicBlog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    publicApi
      .getBlogs({ limit: 12 })
      .then((data) => {
        setBlogs(data);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0B2545] to-[#133E6E] rounded-3xl p-8 sm:p-14 text-white relative shadow-xl overflow-hidden">
        <div className="max-w-2xl space-y-4">
          <span className="px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300">
            Resource Hub & Guides
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">Admissions & Career Knowledge Base</h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Stay updated with higher education trends, university exam schedules, accreditation alerts,
            and professional interview guidance written by industry mentors.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 text-center text-slate-400">Loading articles...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {blogs.map((b) => (
            <article
              key={b.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg transition-all flex flex-col justify-between group"
            >
              <div>
                <img
                  src={b.coverImage}
                  alt={b.title}
                  className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="p-6 space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="px-2 py-0.5 bg-blue-50 text-blue-800 font-bold rounded">
                      {b.category}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {b.readTime}
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-2">
                    {b.title}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {b.excerpt}
                  </p>
                </div>
              </div>

              <div className="p-6 pt-0 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-400">
                  {new Date(b.publishedAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                <span className="font-bold text-[#0B2545] flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Read Full Guide <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
