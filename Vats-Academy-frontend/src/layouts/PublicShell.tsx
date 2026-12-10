import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import {
  GraduationCap,
  Compass,
  Building,
  Scale,
  Sparkles,
  Search,
  BookOpen,
  Phone,
  Mail,
  MapPin,
  ChevronRight,
  ShieldCheck,
  Bookmark,
  LogIn,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { QuickEnquiryModal } from '../components/public/QuickEnquiryModal';
import { useCandidateStore } from '../stores/candidateStore';
import { useAuthStore } from '../stores/authStore';

export const PublicShell: React.FC = () => {
  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#FDFBF9] via-white to-slate-50 text-slate-800 font-sans selection:bg-[#0B2545] selection:text-white">
      {/* ─── Floating Glassmorphic Header (Image 2 Blueprint) ────── */}
      <header className="fixed w-full top-0 z-[100] transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 sm:pt-5">
          <div className="bg-white/90 backdrop-blur-md rounded-[24px] border border-white/60 shadow-[0_8px_32px_0_rgba(31,38,135,0.07)] flex justify-between items-center h-20 px-6 sm:px-10">
            {/* Official Logo */}
            <Link to="/" className="flex items-center group cursor-pointer flex-shrink-0">
              <img
                src="/vats-logo.png"
                alt="Vats Academy - Empowering The Students"
                className="h-9 sm:h-11 w-auto transition-transform duration-300 group-hover:scale-105"
              />
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-9">
              <Link to="/" className="relative group py-2">
                <span className="text-[#EB8137] font-bold text-[13px] uppercase tracking-[1.5px]">Home</span>
                <span className="absolute bottom-0 left-0 w-full h-[2.5px] bg-[#EB8137] rounded-full"></span>
              </Link>

              <Link to="/colleges" className="relative group py-2">
                <span className="text-slate-800 font-bold text-[13px] uppercase tracking-[1.5px] group-hover:text-blue-600 transition-colors">
                  Find Colleges
                </span>
                <span className="absolute bottom-0 left-0 w-0 h-[2.5px] bg-blue-600 rounded-full transition-all duration-300 group-hover:w-full"></span>
              </Link>

              <Link to="/courses" className="relative group py-2">
                <span className="text-slate-800 font-bold text-[13px] uppercase tracking-[1.5px] group-hover:text-blue-600 transition-colors">
                  Courses
                </span>
                <span className="absolute bottom-0 left-0 w-0 h-[2.5px] bg-blue-600 rounded-full transition-all duration-300 group-hover:w-full"></span>
              </Link>

              <Link to="/about" className="relative group py-2">
                <span className="text-slate-800 font-bold text-[13px] uppercase tracking-[1.5px] group-hover:text-blue-600 transition-colors">
                  About Vats
                </span>
                <span className="absolute bottom-0 left-0 w-0 h-[2.5px] bg-blue-600 rounded-full transition-all duration-300 group-hover:w-full"></span>
              </Link>

              <Link to="/contact" className="relative group py-2">
                <span className="text-slate-800 font-bold text-[13px] uppercase tracking-[1.5px] group-hover:text-blue-600 transition-colors">
                  Contact
                </span>
                <span className="absolute bottom-0 left-0 w-0 h-[2.5px] bg-blue-600 rounded-full transition-all duration-300 group-hover:w-full"></span>
              </Link>
            </nav>

            {/* Right Action Items */}
            <div className="flex items-center space-x-4 sm:space-x-6">
              {/* Expert Advice Support Line */}
              <a href="tel:+919424443333" className="hidden xl:flex items-center group cursor-pointer">
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mr-3 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-xs">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter leading-none">
                    Expert Advice
                  </span>
                  <span className="text-sm font-extrabold text-slate-900 tracking-tight">+91-9424443333</span>
                </div>
              </a>

              {/* Login Button */}
              <Link
                to="/login"
                className="hidden sm:inline-block px-7 py-2.5 rounded-[18px] border-2 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white text-[11px] font-extrabold uppercase tracking-[2px] transition-all shadow-xs"
              >
                Login
              </Link>

              {/* Enquire Now CTA */}
              <button
                onClick={() => setIsEnquiryModalOpen(true)}
                className="px-7 py-3.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white rounded-[18px] text-[11px] font-extrabold uppercase tracking-[2px] shadow-lg shadow-orange-500/20 hover:scale-105 transition-all"
              >
                Enquire Now
              </button>

              {/* Mobile Hamburger */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-2 text-slate-700 hover:text-blue-600"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Slide-down Menu */}
        {isMobileMenuOpen && (
          <div className="lg:hidden max-w-7xl mx-auto px-4 mt-2">
            <div className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 space-y-3">
              <Link
                to="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-4 py-2 font-bold text-sm text-[#EB8137] bg-orange-50 rounded-xl"
              >
                Home
              </Link>
              <Link
                to="/colleges"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-4 py-2 font-bold text-sm text-slate-800 hover:bg-slate-50 rounded-xl"
              >
                Find Colleges
              </Link>
              <Link
                to="/courses"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-4 py-2 font-bold text-sm text-slate-800 hover:bg-slate-50 rounded-xl"
              >
                Courses
              </Link>
              <Link
                to="/about"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-4 py-2 font-bold text-sm text-slate-800 hover:bg-slate-50 rounded-xl"
              >
                About Vats
              </Link>
              <Link
                to="/contact"
                onClick={() => setIsMobileMenuOpen(false)}
                className="block px-4 py-2 font-bold text-sm text-slate-800 hover:bg-slate-50 rounded-xl"
              >
                Contact
              </Link>
              <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                <Link
                  to="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-xl border border-blue-600 text-blue-600 font-bold text-xs uppercase"
                >
                  Staff ERP Login
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ─── Main Content Body ──────────────────────────────── */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* ─── Floating WhatsApp Action Widget ────────────────── */}
      <a
        href="https://wa.me/919424443333"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-emerald-500 hover:bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-xl shadow-emerald-500/30 hover:scale-110 transition-all cursor-pointer"
        title="Chat on WhatsApp"
      >
        <svg className="w-8 h-8 fill-current" viewBox="0 0 24 24">
          <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
        </svg>
      </a>

      {/* ─── Comprehensive Institutional Footer ───────────────── */}
      <footer className="bg-[#0B2545] text-white pt-14 pb-8 border-t border-slate-800 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-700/60">
            {/* Col 1: About Vats Academy */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-amber-300">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-lg font-black tracking-tight text-white">VATS ACADEMY</h4>
                  <p className="text-[11px] text-blue-200 uppercase tracking-wider font-semibold">
                    Premier Admission & Counselling ERP Platform
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed pr-6">
                Vats Academy is an authorized institutional facilitator providing transparent, verified higher education
                admissions across NAAC 'A+' accredited universities. Empowering over 15,000+ candidates in online,
                hybrid, and executive undergraduate and postgraduate degrees.
              </p>

              <div className="pt-2 flex flex-wrap gap-2 text-[11px] text-blue-200">
                <span className="px-2.5 py-1 bg-white/10 rounded-md">✓ UGC & AICTE Aligned</span>
                <span className="px-2.5 py-1 bg-white/10 rounded-md">✓ DEB Approved Distance</span>
                <span className="px-2.5 py-1 bg-white/10 rounded-md">✓ 0% Interest EMI</span>
              </div>
            </div>

            {/* Col 2: Quick Links */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-4">
                Popular Programs
              </h5>
              <ul className="space-y-2.5 text-xs text-slate-300">
                <li><Link to="/courses" className="hover:text-white transition-colors">Online MBA (Executive)</Link></li>
                <li><Link to="/courses" className="hover:text-white transition-colors">MCA (Cloud & DevOps)</Link></li>
                <li><Link to="/courses" className="hover:text-white transition-colors">BCA (Data Analytics)</Link></li>
                <li><Link to="/courses" className="hover:text-white transition-colors">BBA (FinTech & Banking)</Link></li>
                <li><Link to="/courses" className="hover:text-white transition-colors">Diploma in Management</Link></li>
              </ul>
            </div>

            {/* Col 3: Student Tools */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-4">
                Candidate Services
              </h5>
              <ul className="space-y-2.5 text-xs text-slate-300">
                <li><Link to="/compare" className="hover:text-white transition-colors">Side-by-Side Comparison</Link></li>
                <li><Link to="/career-quiz" className="hover:text-white transition-colors">AI Career Interest Quiz</Link></li>
                <li><Link to="/track" className="hover:text-white transition-colors">Live Admission Tracking</Link></li>
                <li><Link to="/counselling" className="hover:text-white transition-colors">Book 1-on-1 Mentorship</Link></li>
                <li><Link to="/faqs" className="hover:text-white transition-colors">FAQs & Knowledge Base</Link></li>
              </ul>
            </div>

            {/* Col 4: Branch Hubs */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-4">
                Campus & Branch Network
              </h5>
              <div className="space-y-3 text-xs text-slate-300">
                <div>
                  <p className="font-semibold text-white">Central Head Office:</p>
                  <p className="text-[11px] text-slate-300">Vats Academy Tower, Connaught Place, New Delhi - 110001</p>
                </div>
                <div>
                  <p className="font-semibold text-white">Regional Centers:</p>
                  <p className="text-[11px] text-slate-300">Bengaluru, Noida, Gurugram, Jaipur, Pune, Mumbai</p>
                </div>
                <div className="pt-1">
                  <Link to="/contact" className="inline-flex items-center gap-1 text-amber-300 text-xs font-bold hover:underline">
                    Find Nearest Center <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Copyright & Disclaimer */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
            <p>© {new Date().getFullYear()} Vats Academy Enterprise ERP. All rights reserved.</p>
            <div className="flex items-center gap-4 text-xs">
              <Link to="/about" className="hover:text-white transition-colors">Accreditation Policy</Link>
              <span>•</span>
              <Link to="/faqs" className="hover:text-white transition-colors">Terms of Admission</Link>
              <span>•</span>
              <a href="/api/v1/public/sitemap.xml" target="_blank" rel="noreferrer" className="hover:text-white transition-colors inline-flex items-center gap-1">
                XML Sitemap <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Quick Enquiry Modal */}
      <QuickEnquiryModal
        isOpen={isEnquiryModalOpen}
        onClose={() => setIsEnquiryModalOpen(false)}
      />
    </div>
  );
};
