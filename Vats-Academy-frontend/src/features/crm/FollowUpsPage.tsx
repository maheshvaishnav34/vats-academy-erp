import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { admissionsApi } from '../../api/admissions.api';
import { branchesApi } from '../../api/branches.api';
import { extractApiError } from '../../api/axiosInstance';
import { toast } from '../../stores/toastStore';
import { Lead, LeadFollowUp } from '../../types/models.types';
import { Branch } from '../../types/auth.types';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { useBranchStore } from '../../stores/branchStore';
import { useAuthStore } from '../../stores/authStore';
import {
  Calendar,
  Phone,
  CheckCircle2,
  Clock,
  ArrowRight,
  User,
  AlertTriangle,
  MessageCircle,
  Search,
  Filter,
  CheckCircle,
  Building,
  RefreshCw,
  ExternalLink,
  ListFilter,
  PhoneCall,
  CalendarCheck2,
} from 'lucide-react';
import { useForm } from 'react-hook-form';

interface FlattenedFollowUp {
  leadId: string;
  leadNo: string;
  leadName: string;
  leadPhone: string;
  leadEmail?: string | null;
  courseName: string;
  branchName: string;
  assignedToName?: string | null;
  followUp: LeadFollowUp;
  isOverdue: boolean;
}

export const FollowUpsPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'pending' | 'overdue' | 'all'>('pending');
  const [selectedBranch, setSelectedBranch] = useState<string>(currentBranchId || '');
  const [selectedType, setSelectedType] = useState<string>('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Selected follow-up for completion modal
  const [selectedFollowUp, setSelectedFollowUp] = useState<{ leadId: string; leadName: string; followUp: LeadFollowUp } | null>(null);

  const { register, handleSubmit, reset } = useForm<{
    outcome: string;
    remarks: string;
    nextFollowUpDate?: string;
    updateLeadStatus?: string;
  }>();

  const fetchFollowUps = async () => {
    setIsLoading(true);
    try {
      const params: any = { limit: 100 };
      if (filterMode === 'pending') {
        params.followUpPending = 'true';
      } else if (filterMode === 'overdue') {
        params.overdueFollowUp = 'true';
      }
      const effectiveBranch = selectedBranch || currentBranchId || '';
      if (effectiveBranch) {
        params.branchId = effectiveBranch;
      }
      if (search.trim()) {
        params.search = search.trim();
      }

      const res = await admissionsApi.getLeads(params);
      let raw = res.items || [];
      if (effectiveBranch) {
        raw = raw.filter((l: any) => l.branchId === effectiveBranch);
      }
      const currentUser = useAuthStore.getState().user;
      const rawRoles = (currentUser as any)?.roles || (currentUser?.role ? [currentUser.role] : []);
      const roles = rawRoles.map((r: any) => (typeof r === 'string' ? r : r?.name || r?.slug || '')).map((s: string) => s.toLowerCase());
      const counsellorOnly = roles.includes('counsellor') && !roles.some((r: string) => ['super_admin', 'superadmin', 'admin', 'branch_manager'].includes(r));
      if (counsellorOnly && currentUser?.id) {
        raw = raw.filter((l: any) => (l.assignedToId || l.assignedTo?.id) === currentUser.id);
      }
      setLeads(raw);
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setSelectedBranch(currentBranchId || '');
  }, [currentBranchId]);

  useEffect(() => {
    fetchFollowUps();
    branchesApi.getAll({ limit: 100 }).then((res) => setBranches(res.items || [])).catch(() => {});
  }, [filterMode, selectedBranch, currentBranchId]);

  // Flatten leads into distinct follow-up actionable items
  const now = new Date();
  const flattened: FlattenedFollowUp[] = leads.flatMap((lead) => {
    const list = lead.followUps || [];
    return list.map((f) => {
      const scheduledDate = new Date(f.scheduledAt);
      const isOverdue = scheduledDate < now && f.status === 'scheduled';
      return {
        leadId: lead.id,
        leadNo: lead.leadNo || lead.leadCode || 'LEAD',
        leadName: `${lead.firstName} ${lead.lastName}`,
        leadPhone: lead.phone,
        leadEmail: lead.email,
        courseName: lead.course?.name || lead.interestedCourse?.name || 'General Inquiry',
        branchName: lead.branch?.name || 'Branch',
        assignedToName: lead.assignedTo ? `${lead.assignedTo.firstName} ${lead.assignedTo.lastName}` : null,
        followUp: f,
        isOverdue,
      };
    });
  });

  // Filter in-memory for search & type if specified
  const filteredItems = flattened.filter((item) => {
    if (selectedType && (item.followUp.type || item.followUp.mode) !== selectedType) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchLead =
        item.leadName.toLowerCase().includes(q) ||
        item.leadPhone.includes(q) ||
        item.leadNo.toLowerCase().includes(q) ||
        item.courseName.toLowerCase().includes(q);
      if (!matchLead) return false;
    }
    return true;
  });

  // Calculate metrics
  const totalInQueue = flattened.length;
  const overdueCount = flattened.filter((i) => i.isOverdue).length;
  const pendingCount = flattened.filter((i) => i.followUp.status === 'scheduled').length;
  const completedCount = flattened.filter((i) => i.followUp.status === 'completed').length;

  const onCompleteSubmit = async (data: {
    outcome: string;
    remarks: string;
    nextFollowUpDate?: string;
    updateLeadStatus?: string;
  }) => {
    if (!selectedFollowUp) return;
    try {
      await admissionsApi.completeFollowUp(selectedFollowUp.leadId, selectedFollowUp.followUp.id, {
        outcome: data.outcome,
        remarks: data.remarks,
        nextFollowUpDate: data.nextFollowUpDate || undefined,
        updateLeadStatus: data.updateLeadStatus || undefined,
      });
      toast.success('Follow-up marked as completed');
      setSelectedFollowUp(null);
      reset();
      fetchFollowUps();
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      {/* ─── Page Header ────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-surface-900">Follow-Ups & Call Center Queue</h1>
          <p className="text-xs text-surface-500 mt-0.5">
            Manage daily candidate outreach, call scheduling, WhatsApp chats, and counsellor interactions
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchFollowUps()}
            className="p-2 rounded-xl bg-white border border-surface-200 text-surface-600 hover:text-brandBlue shadow-2xs transition-colors"
            title="Refresh queue"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <div className="inline-flex rounded-xl bg-surface-100 p-1 border border-surface-200 text-xs font-semibold">
            <button
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1 rounded-lg transition-all ${
                viewMode === 'cards' ? 'bg-white text-surface-900 shadow-2xs' : 'text-surface-500 hover:text-surface-900'
              }`}
            >
              Cards
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 rounded-lg transition-all ${
                viewMode === 'table' ? 'bg-white text-surface-900 shadow-2xs' : 'text-surface-500 hover:text-surface-900'
              }`}
            >
              Table
            </button>
          </div>
        </div>
      </div>

      {/* ─── Metric Cards ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-brandBlue flex items-center justify-center shrink-0">
            <CalendarCheck2 className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-surface-400 block">Active In Queue</span>
            <span className="text-lg font-bold text-surface-900">{totalInQueue}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-surface-400 block">Pending Calls</span>
            <span className="text-lg font-bold text-amber-600">{pendingCount}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-rose-100 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-500 block">Overdue Tasks</span>
            <span className="text-lg font-bold text-rose-600">{overdueCount}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-surface-400 block">Completed</span>
            <span className="text-lg font-bold text-emerald-600">{completedCount}</span>
          </div>
        </div>
      </div>

      {/* ─── Filter & Search Toolbar ─────────────────────────────── */}
      <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Quick Filter Queue Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              onClick={() => setFilterMode('pending')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                filterMode === 'pending'
                  ? 'bg-brandBlue text-white shadow-2xs'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              }`}
            >
              Pending Tasks ({pendingCount})
            </button>
            <button
              onClick={() => setFilterMode('overdue')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                filterMode === 'overdue'
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              }`}
            >
              Overdue Only ({overdueCount})
            </button>
            <button
              onClick={() => setFilterMode('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                filterMode === 'all'
                  ? 'bg-surface-800 text-white shadow-2xs'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              }`}
            >
              All Follow-Ups
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-surface-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search candidate name, mobile, lead code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>
        </div>

        {/* Dropdowns Row */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-surface-100">
          <div className="flex items-center gap-1.5 text-xs text-surface-500">
            <Filter className="w-3.5 h-3.5" />
            <span className="font-medium">Filter By:</span>
          </div>

          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-lg text-surface-700 focus:outline-none focus:ring-1 focus:ring-brandBlue"
          >
            <option value="">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.code})
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-lg text-surface-700 focus:outline-none focus:ring-1 focus:ring-brandBlue"
          >
            <option value="">All Interaction Types</option>
            <option value="phone_call">Phone Call</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="in_person">In-Person Meeting</option>
            <option value="email">Email</option>
          </select>

          {(selectedBranch || selectedType || search) && (
            <button
              onClick={() => {
                setSelectedBranch('');
                setSelectedType('');
                setSearch('');
              }}
              className="text-xs text-rose-600 hover:underline font-semibold ml-auto"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* ─── Follow-Up Items ────────────────────────────────────── */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-16 space-y-3">
          <div className="w-8 h-8 border-3 border-brandBlue border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium text-surface-500">Loading call center queue...</span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-12 bg-white rounded-2xl border border-surface-200 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
          <h3 className="text-sm font-bold text-surface-800">Queue is Clear!</h3>
          <p className="text-xs text-surface-500">
            No scheduled follow-up interactions match your current filter parameters.
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        /* Card Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.followUp.id}
              className={`p-5 bg-white rounded-2xl border shadow-2xs flex flex-col justify-between space-y-3 transition-all hover:shadow-sm ${
                item.isOverdue ? 'border-rose-200 ring-1 ring-rose-100' : 'border-surface-200'
              }`}
            >
              <div className="space-y-2.5">
                {/* Header: Lead Code & Status/Overdue */}
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-brandBlue px-2 py-0.5 bg-blue-50 rounded border border-blue-200">
                    {item.leadNo}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {item.isOverdue && (
                      <span className="text-[10px] font-bold px-2 py-0.5 bg-rose-50 text-rose-700 rounded-md border border-rose-200 animate-pulse">
                        OVERDUE
                      </span>
                    )}
                    <StatusBadge status={item.followUp.status} />
                  </div>
                </div>

                {/* Candidate Name & Program */}
                <div>
                  <h3 className="text-sm font-bold text-surface-900">{item.leadName}</h3>
                  <span className="text-xs text-brandBlue font-medium block truncate mt-0.5">
                    {item.courseName}
                  </span>
                  <span className="text-[11px] text-surface-400 block">{item.branchName}</span>
                </div>

                {/* Scheduled Time & Details Box */}
                <div className="p-3 bg-surface-50 rounded-xl space-y-1.5 text-xs border border-surface-100">
                  <div className="flex items-center justify-between text-surface-700">
                    <span className="flex items-center gap-1.5 text-surface-600">
                      <Clock className={`w-3.5 h-3.5 ${item.isOverdue ? 'text-rose-600' : 'text-amber-500'}`} />
                      <strong className={item.isOverdue ? 'text-rose-700' : 'text-surface-800'}>
                        {formatDateTime(item.followUp.scheduledAt)}
                      </strong>
                    </span>
                    <span className="uppercase text-[10px] font-bold text-surface-500 px-1.5 py-0.5 bg-white rounded border border-surface-200">
                      {item.followUp.type || item.followUp.mode || 'phone_call'}
                    </span>
                  </div>

                  {item.assignedToName && (
                    <div className="flex items-center gap-1 text-[11px] text-surface-500">
                      <User className="w-3 h-3 text-surface-400" />
                      <span>Counsellor: {item.assignedToName}</span>
                    </div>
                  )}

                  {item.followUp.remarks && (
                    <p className="text-surface-600 text-[11px] pt-1.5 border-t border-surface-200 line-clamp-2">
                      {item.followUp.remarks}
                    </p>
                  )}

                  {item.followUp.outcome && (
                    <div className="text-[11px] text-emerald-800 bg-emerald-50 p-1.5 rounded border border-emerald-100">
                      <strong>Outcome:</strong> {item.followUp.outcome}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Toolbar */}
              <div className="pt-2 border-t border-surface-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <a
                    href={`tel:${item.leadPhone}`}
                    className="p-1.5 rounded-lg bg-surface-100 hover:bg-emerald-50 text-surface-600 hover:text-emerald-700 transition-colors"
                    title={`Call ${item.leadPhone}`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>

                  <a
                    href={`https://wa.me/${item.leadPhone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg bg-surface-100 hover:bg-emerald-50 text-surface-600 hover:text-emerald-700 transition-colors"
                    title="Send WhatsApp Message"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </a>

                  <Link
                    to={`/crm/leads/${item.leadId}`}
                    className="text-xs text-brandBlue font-semibold hover:underline inline-flex items-center gap-1 ml-1"
                  >
                    <span>Lead 360</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                {item.followUp.status === 'scheduled' && (
                  <button
                    onClick={() =>
                      setSelectedFollowUp({
                        leadId: item.leadId,
                        leadName: item.leadName,
                        followUp: item.followUp,
                      })
                    }
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-2xs flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Done</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Table View */
        <div className="bg-white rounded-2xl border border-surface-200 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-50 border-b border-surface-200 text-surface-500 uppercase tracking-wider text-[10px] font-bold">
                <tr>
                  <th className="py-3 px-4">Enquiry / Candidate</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Scheduled Date & Time</th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4">Counsellor</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {filteredItems.map((item) => (
                  <tr key={item.followUp.id} className="hover:bg-surface-50/50">
                    <td className="py-3 px-4">
                      <div className="font-bold text-surface-900">{item.leadName}</div>
                      <span className="font-mono text-[10px] text-brandBlue">{item.leadNo}</span>
                      <span className="block text-[11px] text-surface-500">{item.courseName}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 font-medium text-surface-800">
                        <Phone className="w-3 h-3 text-surface-400" />
                        <span>{item.leadPhone}</span>
                      </div>
                      {item.leadEmail && <span className="block text-[11px] text-surface-400">{item.leadEmail}</span>}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`font-semibold ${item.isOverdue ? 'text-rose-600' : 'text-surface-800'}`}>
                        {formatDateTime(item.followUp.scheduledAt)}
                      </span>
                      {item.isOverdue && (
                        <span className="block text-[10px] font-bold text-rose-600 uppercase">Overdue</span>
                      )}
                    </td>
                    <td className="py-3 px-4 uppercase text-[11px] text-surface-600 font-medium">
                      {item.followUp.type || item.followUp.mode || 'phone_call'}
                    </td>
                    <td className="py-3 px-4 text-surface-600">{item.assignedToName || '—'}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={item.followUp.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/crm/leads/${item.leadId}`}
                          className="p-1.5 rounded-lg bg-surface-100 hover:bg-surface-200 text-surface-600"
                          title="Open Lead 360"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        {item.followUp.status === 'scheduled' && (
                          <button
                            onClick={() =>
                              setSelectedFollowUp({
                                leadId: item.leadId,
                                leadName: item.leadName,
                                followUp: item.followUp,
                              })
                            }
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs"
                          >
                            Mark Done
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── Complete Follow-Up Modal ────────────────────────────── */}
      <Modal
        isOpen={Boolean(selectedFollowUp)}
        onClose={() => setSelectedFollowUp(null)}
        title="Complete Follow-Up Call / Meeting"
      >
        <form onSubmit={handleSubmit(onCompleteSubmit)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Log completed outreach for prospect{' '}
            <strong className="text-brandBlue">{selectedFollowUp?.leadName}</strong>.
          </p>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Interaction Outcome *</label>
            <input
              type="text"
              {...register('outcome', { required: true })}
              placeholder="e.g. Student confirmed campus visit on Monday with father"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Call / Meeting Remarks *</label>
            <textarea
              {...register('remarks', { required: true })}
              rows={3}
              placeholder="Discussion details, candidate questions, fee discussions, special concerns..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Update Enquiry Status</label>
              <select
                {...register('updateLeadStatus')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Keep current status</option>
                <option value="contacted">Contacted</option>
                <option value="counselling_scheduled">Counselling Scheduled</option>
                <option value="counselled">Counselled</option>
                <option value="application_created">Application Created</option>
                <option value="lost">Lost / Not Interested</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Next Follow-Up Target Date</label>
              <input
                type="datetime-local"
                {...register('nextFollowUpDate')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setSelectedFollowUp(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm"
            >
              Save Interaction
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
