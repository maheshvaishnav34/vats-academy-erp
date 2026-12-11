import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUIStore } from '../../stores/uiStore';
import { studentsApi } from '../../api/students.api';
import { admissionsApi } from '../../api/admissions.api';
import { Search, X, GraduationCap, Users, ArrowRight, LayoutDashboard, Loader2 } from 'lucide-react';

const QUICK_ROUTES = [
  { label: 'Dashboard', path: '/dashboard', category: 'Navigation' },
  { label: 'Leads Pipeline', path: '/crm/leads', category: 'Admission CRM' },
  { label: 'Student Directory', path: '/students', category: 'Students' },
  { label: 'Register Student', path: '/students/register', category: 'Students' },
  { label: 'Fee Structures', path: '/fees/structures', category: 'Fee & Payment' },
  { label: 'Fee Allocations', path: '/fees/allocations', category: 'Fee & Payment' },
  { label: 'Receipts Archive', path: '/fees/receipts', category: 'Fee & Payment' },
  { label: 'Universities', path: '/master/universities', category: 'Master Data' },
  { label: 'Colleges', path: '/master/colleges', category: 'Master Data' },
  { label: 'Courses', path: '/master/courses', category: 'Master Data' },
  { label: 'Academic Sessions', path: '/master/sessions', category: 'Master Data' },
  { label: 'Intake Batches', path: '/master/intakes', category: 'Master Data' },
  { label: 'Staff & Counsellors', path: '/settings/users', category: 'User Management' },
  { label: 'Roles & RBAC', path: '/settings/roles', category: 'User Management' },
  { label: 'Dispatch Logs (Email / WhatsApp / SMS)', path: '/settings/notification-logs', category: 'Notifications' },
];

export const CommandPalette: React.FC = () => {
  const { commandPaletteOpen, setCommandPaletteOpen } = useUIStore();
  const [query, setQuery] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  // Keyboard shortcut Ctrl+K / Cmd+K and Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (e.key === 'Escape' && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  // Auto-focus input when opened
  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setStudents([]);
      setLeads([]);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [commandPaletteOpen]);

  // Live debounced search for Students and Leads
  useEffect(() => {
    if (!commandPaletteOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setStudents([]);
      setLeads([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const [stuRes, leadRes] = await Promise.allSettled([
          studentsApi.getAll({ search: trimmed, limit: 5 }),
          admissionsApi.getLeads({ search: trimmed, limit: 5 }),
        ]);
        setStudents(stuRes.status === 'fulfilled' && Array.isArray(stuRes.value?.items) ? stuRes.value.items : []);
        setLeads(leadRes.status === 'fulfilled' && Array.isArray(leadRes.value?.items) ? leadRes.value.items : []);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, commandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  const filteredRoutes = QUICK_ROUTES.filter((r) =>
    r.label.toLowerCase().includes(query.trim().toLowerCase()) ||
    r.category.toLowerCase().includes(query.trim().toLowerCase()),
  ).slice(0, 6);

  const handleNavigate = (path: string) => {
    setCommandPaletteOpen(false);
    navigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 p-4"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-surface-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-surface-200">
          <Search className="w-4 h-4 text-brandBlue shrink-0" />
          <input
            ref={inputRef}
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search students, leads by name, phone, code or jump to a page..."
            className="flex-1 text-sm text-surface-900 placeholder:text-surface-400 bg-transparent border-none focus:outline-none"
          />
          {isSearching && <Loader2 className="w-4 h-4 text-brandBlue animate-spin shrink-0" />}
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            className="p-1 text-surface-400 hover:text-surface-700 rounded-lg hover:bg-surface-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto p-3 space-y-4">
          {/* Students */}
          {students.length > 0 && (
            <div>
              <div className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-surface-400">
                Students
              </div>
              <div className="space-y-1">
                {students.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleNavigate(`/students/${s.id}`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface-100 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GraduationCap className="w-4 h-4 text-brandBlue shrink-0" />
                      <div className="truncate">
                        <span className="text-xs font-semibold text-surface-900 block truncate">
                          {s.firstName} {s.lastName}
                        </span>
                        <span className="text-[11px] text-surface-500 font-mono">
                          {s.studentCode} &bull; {s.phone}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Leads */}
          {leads.length > 0 && (
            <div>
              <div className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-surface-400">
                Leads &amp; Enquiries
              </div>
              <div className="space-y-1">
                {leads.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => handleNavigate(`/crm/leads/${l.id}`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface-100 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div className="truncate">
                        <span className="text-xs font-semibold text-surface-900 block truncate">
                          {l.firstName} {l.lastName}
                        </span>
                        <span className="text-[11px] text-surface-500 font-mono">
                          {l.leadCode} &bull; {l.phone}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-surface-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Pages */}
          {filteredRoutes.length > 0 && (
            <div>
              <div className="px-2 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-surface-400">
                Quick Navigation
              </div>
              <div className="space-y-1">
                {filteredRoutes.map((route) => (
                  <button
                    key={route.path}
                    type="button"
                    onClick={() => handleNavigate(route.path)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-surface-100 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <LayoutDashboard className="w-4 h-4 text-surface-400 shrink-0" />
                      <span className="text-xs font-medium text-surface-800">{route.label}</span>
                    </div>
                    <span className="text-[10px] text-surface-400">{route.category}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim().length >= 2 && !isSearching && students.length === 0 && leads.length === 0 && filteredRoutes.length === 0 && (
            <p className="text-center text-xs text-surface-400 py-6">No matching students, leads, or pages found.</p>
          )}
        </div>

        <div className="px-4 py-2 bg-surface-50 border-t border-surface-200 flex items-center justify-between text-[11px] text-surface-400">
          <span>Type at least 2 characters to search Students &amp; Leads</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
};
