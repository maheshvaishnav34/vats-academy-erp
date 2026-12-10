import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Search,
  MapPin,
  Award,
  Scale,
  Star,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
} from 'lucide-react';
import { publicApi } from '../../api/public.api';
import { PublicCollege } from '../../types/public.types';
import { useCandidateStore } from '../../stores/candidateStore';
import { QuickEnquiryModal } from '../../components/public/QuickEnquiryModal';

export const PublicCollegesPage: React.FC = () => {
  const [colleges, setColleges] = useState<PublicCollege[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchParams, setSearchParams] = useSearchParams();

  const searchQuery = searchParams.get('q') || '';
  const [searchInput, setSearchInput] = useState(searchQuery);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const {
    toggleSaveCollege,
    isCollegeSaved,
    toggleCompareCollege,
    comparedCollegeIds,
  } = useCandidateStore();

  useEffect(() => {
    setIsLoading(true);
    publicApi
      .getColleges({ search: searchQuery || undefined })
      .then((data) => {
        setColleges(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Failed to fetch colleges', err);
        setIsLoading(false);
      });
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newParams = new URLSearchParams(searchParams);
    if (searchInput.trim()) {
      newParams.set('q', searchInput.trim());
    } else {
      newParams.delete('q');
    }
    setSearchParams(newParams);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Banner */}
      <div className="bg-gradient-to-r from-[#0B2545] to-[#133E6E] rounded-3xl p-8 sm:p-12 text-white shadow-lg relative overflow-hidden">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-amber-300">
            <Building2 className="w-4 h-4" />
            Accredited Institutional Partners
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Partner Colleges & Universities</h1>
          <p className="text-sm text-blue-100 leading-relaxed">
            Explore world-class campuses, NAAC 'A+' accredited university partners, placement statistics, and
            smart campus infrastructure across India.
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
          <input
            type="text"
            placeholder="Search colleges by name or city..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-9 pr-20 py-2.5 text-xs sm:text-sm border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1.5 px-3 py-1.5 bg-[#0B2545] hover:bg-[#07192F] text-white text-xs font-bold rounded-lg transition-colors"
          >
            Search
          </button>
        </form>

        {comparedCollegeIds.length > 0 && (
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
              {comparedCollegeIds.length} of 3 Colleges selected for comparison
            </span>
            <Link
              to="/compare"
              className="px-3.5 py-1.5 bg-[#0B2545] text-white text-xs font-bold rounded-lg hover:bg-slate-800"
            >
              Compare →
            </Link>
          </div>
        )}
      </div>

      {/* College Cards Grid */}
      {isLoading ? (
        <div className="py-20 text-center text-slate-400">Loading partner colleges...</div>
      ) : colleges.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 space-y-3">
          <p className="text-base font-bold text-slate-700">No colleges found.</p>
          <button
            onClick={() => {
              setSearchInput('');
              setSearchParams(new URLSearchParams());
            }}
            className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {colleges.map((col) => {
            const isSaved = isCollegeSaved(col.id);
            const isCompared = comparedCollegeIds.includes(col.id);

            return (
              <div
                key={col.id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-44 overflow-hidden bg-slate-100">
                    <img
                      src={col.image}
                      alt={col.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-md text-[10px] font-bold text-slate-900 shadow">
                      {col.naacRating}
                    </div>
                  </div>

                  <div className="p-6 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-red-500" />
                      <span>{col.city}, {col.state || 'India'}</span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">
                      {col.name}
                    </h3>

                    <p className="text-xs text-slate-600 line-clamp-2">
                      Affiliated to {col.affiliation}. Recognized for research excellence and high graduate employability.
                    </p>

                    <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 bg-slate-50 rounded-lg">
                        <p className="text-[10px] text-slate-500 font-semibold uppercase">Highest Package</p>
                        <p className="text-sm font-black text-emerald-700">{col.placementRecord?.highestPackage || '₹45 LPA'}</p>
                      </div>
                      <div className="p-2 bg-slate-50 rounded-lg">
                        <p className="text-[10px] text-slate-500 font-semibold uppercase">Average Package</p>
                        <p className="text-sm font-black text-[#0B2545]">{col.placementRecord?.averagePackage || '₹8.6 LPA'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleCompareCollege(col.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                        isCompared
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" />
                      <span>{isCompared ? 'Comparing' : 'Compare'}</span>
                    </button>

                    <button
                      onClick={() => toggleSaveCollege(col)}
                      className={`p-1.5 rounded-lg border text-xs transition-colors ${
                        isSaved
                          ? 'bg-amber-50 border-amber-300 text-amber-600'
                          : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`} />
                    </button>
                  </div>

                  <Link
                    to={`/colleges/${col.id}`}
                    className="text-xs font-bold text-blue-700 hover:underline flex items-center gap-1"
                  >
                    View Campus <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <QuickEnquiryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};
