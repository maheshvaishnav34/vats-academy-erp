import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { admissionsApi } from '../../api/admissions.api';
import { branchesApi } from '../../api/branches.api';
import { academicsApi } from '../../api/academics.api';
import { Lead, LeadFollowUp, CounsellingSession, LeadAssignment, Course, Intake } from '../../types/models.types';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatDate, formatDateTime, getStatusColor } from '../../utils/formatters';
import { filterMasterByBranch } from '../../utils/branchScope';
import { useBranchStore } from '../../stores/branchStore';
import { usersApi } from '../../api/users.api';
import { useAuthStore } from '../../stores/authStore';
import {
  ArrowLeft,
  Phone,
  Mail,
  UserCheck,
  Calendar,
  MessageSquare,
  FileCheck2,
  Clock,
  CheckCircle2,
  Plus,
  BookOpen,
  MapPin,
  Building,
  GraduationCap,
  AlertCircle,
  History,
  Send,
  UserPlus,
  CheckCircle,
  ExternalLink,
  Edit,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';

export const LeadDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [lead, setLead] = useState<Lead | null>(null);
  const [assignments, setAssignments] = useState<LeadAssignment[]>([]);
  const [branchStaff, setBranchStaff] = useState<any[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [intakes, setIntakes] = useState<Intake[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'timeline' | 'followups' | 'counselling' | 'assignments' | 'applications'>('timeline');

  // Modals state
  const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
  const [completeFollowUpTarget, setCompleteFollowUpTarget] = useState<LeadFollowUp | null>(null);
  const [counsellingModalOpen, setCounsellingModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [createAppModalOpen, setCreateAppModalOpen] = useState(false);

  // Forms
  const { register: regFollowUp, handleSubmit: handleFollowUpSubmit, reset: resetFollowUp } = useForm<{
    type: string;
    scheduledAt: string;
    remarks: string;
    nextFollowUpDate?: string;
  }>();

  const { register: regCompleteFollowUp, handleSubmit: handleCompleteFollowUpSubmit, reset: resetCompleteFollowUp } = useForm<{
    outcome: string;
    remarks: string;
    nextFollowUpDate?: string;
    updateLeadStatus?: string;
  }>();

  const { register: regCounselling, handleSubmit: handleCounsellingSubmit, reset: resetCounselling } = useForm<{
    sessionDate?: string;
    mode: string;
    studentBackground?: string;
    careerAspirations?: string;
    recommendedCourses?: string;
    outcome: string;
    nextAction: string;
    remarks: string;
  }>();

  const { register: regAssign, handleSubmit: handleAssignSubmit, reset: resetAssign } = useForm<{
    assignedToId: string;
    reason?: string;
  }>();

  const { register: regApp, handleSubmit: handleAppSubmit, reset: resetApp } = useForm<{
    courseId: string;
    intakeId?: string;
    notes?: string;
  }>();

  const fetchLeadData = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await admissionsApi.getLeadById(id);
      setLead(data);

      // Fetch assignments audit trail
      try {
        const assignData = await admissionsApi.getLeadAssignments(id);
        setAssignments(assignData || []);
      } catch (e) {
        setAssignments(data.assignments || []);
      }

      // Fetch branch staff for counsellor assignment
      if (data.branchId) {
        branchesApi.getBranchUsers(data.branchId).then(async (res) => {
          const list = res.items || (Array.isArray(res) ? res : []);
          if (list.length > 0) {
            setBranchStaff(list);
          } else {
            const uRes = await usersApi.getAll({ branchId: data.branchId, limit: 100 } as any).catch(() => ({ items: [] }));
            const uList = (uRes.items || []).filter((u: any) => (u.branchId || u.branch?.id) === data.branchId);
            const me = useAuthStore.getState().user as any;
            setBranchStaff(uList.length > 0 ? uList : (me?.id ? [{ userId: me.id, user: me }] : []));
          }
        }).catch(async () => {
          const uRes = await usersApi.getAll({ branchId: data.branchId, limit: 100 } as any).catch(() => ({ items: [] }));
          const uList = (uRes.items || []).filter((u: any) => (u.branchId || u.branch?.id) === data.branchId);
          const me = useAuthStore.getState().user as any;
          setBranchStaff(uList.length > 0 ? uList : (me?.id ? [{ userId: me.id, user: me }] : []));
        });
      }
    } catch (err) {
      toast.error(extractApiError(err));
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeadData();
    academicsApi.getCourses({ limit: 100 }).then((res) => setCourses(res.items)).catch(() => {});
    academicsApi.getIntakes({ limit: 100 }).then((res) => setIntakes(res.items)).catch(() => {});
  }, [id]);

  /* ─── Actions ──────────────────────────────────────────────── */
  const onScheduleFollowUp = async (formData: {
    type: string;
    scheduledAt: string;
    remarks: string;
    nextFollowUpDate?: string;
  }) => {
    if (!id) return;
    try {
      await admissionsApi.scheduleFollowUp(id, {
        type: formData.type,
        scheduledAt: formData.scheduledAt,
        remarks: formData.remarks,
        nextFollowUpDate: formData.nextFollowUpDate || undefined,
      });
      toast.success('Follow-up interaction scheduled successfully');
      setFollowUpModalOpen(false);
      resetFollowUp();
      fetchLeadData();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onCompleteFollowUp = async (formData: {
    outcome: string;
    remarks: string;
    nextFollowUpDate?: string;
    updateLeadStatus?: string;
  }) => {
    if (!id || !completeFollowUpTarget) return;
    try {
      await admissionsApi.completeFollowUp(id, completeFollowUpTarget.id, {
        outcome: formData.outcome,
        remarks: formData.remarks,
        nextFollowUpDate: formData.nextFollowUpDate || undefined,
        updateLeadStatus: formData.updateLeadStatus || undefined,
      });
      toast.success('Follow-up marked as completed');
      setCompleteFollowUpTarget(null);
      resetCompleteFollowUp();
      fetchLeadData();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onRecordCounselling = async (formData: {
    sessionDate?: string;
    mode: string;
    studentBackground?: string;
    careerAspirations?: string;
    recommendedCourses?: string;
    outcome: string;
    nextAction: string;
    remarks: string;
  }) => {
    if (!id) return;
    try {
      await admissionsApi.recordCounsellingSession(id, formData);
      toast.success('Counselling session assessment logged');
      setCounsellingModalOpen(false);
      resetCounselling();
      fetchLeadData();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onAssignSubmitHandler = async (formData: { assignedToId: string; reason?: string }) => {
    if (!id) return;
    try {
      await admissionsApi.assignLead(id, {
        assignedToId: formData.assignedToId,
        reason: formData.reason || undefined,
      });
      toast.success('Staff counsellor assigned successfully');
      setAssignModalOpen(false);
      resetAssign();
      fetchLeadData();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onCreateApplication = async (formData: { courseId: string; intakeId?: string; notes?: string }) => {
    if (!lead) return;
    try {
      const app = await admissionsApi.createAdmission({
        branchId: lead.branchId,
        courseId: formData.courseId || lead.courseId || lead.interestedCourseId || courses[0]?.id,
        leadId: lead.id,
        universityId: lead.universityId || undefined,
        collegeId: lead.collegeId || undefined,
        academicSessionId: lead.academicSessionId || undefined,
        intakeId: formData.intakeId || lead.intakeId || undefined,
        firstName: lead.firstName,
        lastName: lead.lastName,
        email: lead.email || undefined,
        phone: lead.phone,
        dateOfBirth: lead.dateOfBirth || undefined,
        gender: lead.gender || undefined,
        notes: formData.notes || `Created from Enquiry ${lead.leadNo || lead.leadCode}`,
      });
      toast.success(`Application ${app.applicationNo || app.applicationCode || ''} submitted successfully!`);
      setCreateAppModalOpen(false);
      resetApp();
      fetchLeadData();
      navigate('/crm/admissions');
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-3">
        <div className="w-8 h-8 border-3 border-brandBlue border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium text-surface-500">Loading Enquiry 360 Profile...</span>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="p-12 bg-white rounded-2xl border border-surface-200 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
        <h2 className="text-base font-bold text-surface-800">Enquiry Record Not Found</h2>
        <p className="text-xs text-surface-500">The requested lead does not exist or you lack authorization for this branch.</p>
        <Link to="/crm/leads" className="inline-flex items-center gap-1.5 px-4 py-2 bg-brandBlue text-white text-xs font-semibold rounded-xl">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Enquiries
        </Link>
      </div>
    );
  }

  const assignedStaff = lead.assignedTo || lead.assignedCounsellor;
  const leadFollowUps = lead.followUps || [];
  const leadSessions = lead.counsellingSessions || [];
  const leadAdmissions = lead.admissions || [];

  return (
    <div className="space-y-6">
      {/* ─── Top Header Navigation & Primary Actions ───────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-surface-200 shadow-2xs">
        <div className="flex items-center gap-3">
          <Link
            to="/crm/leads"
            className="p-2 rounded-xl bg-surface-50 border border-surface-200 text-surface-600 hover:text-brandBlue hover:bg-surface-100 transition-colors"
            title="Back to Leads Listing"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-surface-900">
                {lead.firstName} {lead.lastName}
              </h1>
              <span className="font-mono text-xs px-2.5 py-0.5 bg-blue-50 text-brandBlue font-bold rounded-lg border border-blue-200">
                {lead.leadNo || lead.leadCode || 'LEAD'}
              </span>
              <StatusBadge status={lead.status} />
              <span
                className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                  lead.priority === 'urgent'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : lead.priority === 'high'
                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                    : 'bg-surface-100 text-surface-600 border-surface-200'
                }`}
              >
                {lead.priority || 'medium'} priority
              </span>
            </div>
            <p className="text-xs text-surface-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>Captured: <strong>{formatDate(lead.createdAt)}</strong></span>
              <span>•</span>
              <span>Source: <strong className="text-surface-700 uppercase">{lead.source}</strong></span>
              <span>•</span>
              <span>Branch: <strong className="text-surface-700">{lead.branch?.name || 'Assigned Branch'}</strong></span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setAssignModalOpen(true)}
            className="px-3 py-2 bg-surface-50 hover:bg-surface-100 border border-surface-200 text-surface-700 text-xs font-semibold rounded-xl transition-all shadow-2xs flex items-center gap-1.5"
          >
            <UserCheck className="w-3.5 h-3.5 text-surface-500" />
            <span>{assignedStaff ? 'Reassign' : 'Assign Counsellor'}</span>
          </button>

          <button
            onClick={() => setFollowUpModalOpen(true)}
            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Schedule Follow-Up</span>
          </button>

          <button
            onClick={() => setCounsellingModalOpen(true)}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Log Counselling</span>
          </button>

          <button
            onClick={() => setCreateAppModalOpen(true)}
            className="px-3.5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-xs transition-all flex items-center gap-1.5"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Convert to Application</span>
          </button>
        </div>
      </div>

      {/* ─── Grid: 2 Columns (Main Info / Activity Tabs) & 1 Column (Counsellor & Quick Actions) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Candidate Overview Card */}
          <div className="bg-white rounded-2xl border border-surface-200 p-6 shadow-2xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400 mb-4 pb-2 border-b border-surface-100 flex items-center justify-between">
              <span>Candidate & Contact Profile</span>
              <span className="text-[11px] font-normal text-surface-400">ID: {lead.id}</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-brandBlue shrink-0 mt-0.5" />
                <div>
                  <span className="text-surface-400 block text-[11px]">Primary Mobile</span>
                  <a href={`tel:${lead.phone}`} className="font-semibold text-surface-900 hover:text-brandBlue">
                    {lead.phone}
                  </a>
                  {lead.alternatePhone && (
                    <span className="block text-[11px] text-surface-400 mt-0.5">Alt: {lead.alternatePhone}</span>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-brandOrange shrink-0 mt-0.5" />
                <div>
                  <span className="text-surface-400 block text-[11px]">Email Address</span>
                  {lead.email ? (
                    <a href={`mailto:${lead.email}`} className="font-semibold text-surface-900 hover:text-brandOrange truncate block">
                      {lead.email}
                    </a>
                  ) : (
                    <span className="text-surface-400 italic">Not provided</span>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-surface-400 block text-[11px]">Date of Birth / Gender</span>
                  <p className="font-semibold text-surface-900">
                    {lead.dateOfBirth ? formatDate(lead.dateOfBirth) : '—'} ({lead.gender || 'Not specified'})
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <GraduationCap className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-surface-400 block text-[11px]">Interested Course</span>
                  <p className="font-bold text-brandBlue">
                    {lead.course?.name || lead.interestedCourse?.name || 'Open Enquiry'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Building className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-surface-400 block text-[11px]">University / College</span>
                  <p className="font-medium text-surface-800">
                    {lead.university?.name || lead.college?.name || 'Universal / Any'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-surface-400 block text-[11px]">Session / Intake</span>
                  <p className="font-medium text-surface-800">
                    {lead.academicSession?.name || 'Standard'} {lead.intake?.name ? `(${lead.intake.name})` : ''}
                  </p>
                </div>
              </div>

              <div className="sm:col-span-2 md:col-span-3 flex items-start gap-2.5 pt-2 border-t border-surface-100">
                <MapPin className="w-4 h-4 text-surface-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-surface-400 block text-[11px]">Location / Address</span>
                  <p className="text-surface-700">
                    {[lead.address, lead.city, lead.state, lead.pincode].filter(Boolean).join(', ') || 'No address provided'}
                  </p>
                </div>
              </div>

              {lead.notes && (
                <div className="sm:col-span-2 md:col-span-3 bg-surface-50 p-3 rounded-xl border border-surface-200 text-xs">
                  <span className="font-semibold text-surface-700 block mb-1">Counsellor / Initial Notes:</span>
                  <p className="text-surface-600 whitespace-pre-wrap">{lead.notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* ─── Activity Streams Tabbed Interface ─────────────────── */}
          <div className="bg-white rounded-2xl border border-surface-200 shadow-2xs overflow-hidden">
            <div className="flex items-center border-b border-surface-200 px-6 pt-3 gap-6 overflow-x-auto">
              <button
                onClick={() => setActiveTab('timeline')}
                className={`pb-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'timeline'
                    ? 'border-brandBlue text-brandBlue'
                    : 'border-transparent text-surface-500 hover:text-surface-800'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>All Interactions</span>
              </button>

              <button
                onClick={() => setActiveTab('followups')}
                className={`pb-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'followups'
                    ? 'border-brandBlue text-brandBlue'
                    : 'border-transparent text-surface-500 hover:text-surface-800'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Follow-Ups ({leadFollowUps.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('counselling')}
                className={`pb-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'counselling'
                    ? 'border-brandBlue text-brandBlue'
                    : 'border-transparent text-surface-500 hover:text-surface-800'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Counselling Logs ({leadSessions.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('assignments')}
                className={`pb-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'assignments'
                    ? 'border-brandBlue text-brandBlue'
                    : 'border-transparent text-surface-500 hover:text-surface-800'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Assignment History ({assignments.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('applications')}
                className={`pb-3 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  activeTab === 'applications'
                    ? 'border-brandBlue text-brandBlue'
                    : 'border-transparent text-surface-500 hover:text-surface-800'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Applications ({leadAdmissions.length})</span>
              </button>
            </div>

            <div className="p-6">
              {/* Tab 1: All Timeline */}
              {activeTab === 'timeline' && (
                <div className="space-y-4">
                  {leadFollowUps.length === 0 && leadSessions.length === 0 && assignments.length === 0 ? (
                    <div className="text-center py-10 text-xs text-surface-400">
                      No interactions or counselling logs recorded yet for this enquiry.
                    </div>
                  ) : (
                    <div className="space-y-3 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-surface-200">
                      {leadFollowUps.map((f) => (
                        <div key={f.id} className="relative flex items-start gap-3 pl-8">
                          <div className="absolute left-2 top-1.5 w-3.5 h-3.5 rounded-full bg-amber-500 border-2 border-white ring-2 ring-amber-100" />
                          <div className="flex-1 p-3.5 bg-surface-50 rounded-xl border border-surface-200 text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-surface-900 flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-amber-600" />
                                Follow-Up ({f.type || f.mode || 'phone_call'})
                              </span>
                              <StatusBadge status={f.status} />
                            </div>
                            <p className="text-[11px] text-surface-500">Scheduled: {formatDateTime(f.scheduledAt)}</p>
                            <p className="text-surface-700">{f.remarks}</p>
                            {f.outcome && (
                              <p className="text-emerald-700 font-semibold text-[11px] pt-1 border-t border-surface-200">
                                Outcome: {f.outcome}
                              </p>
                            )}
                            {f.status === 'scheduled' && (
                              <div className="pt-2">
                                <button
                                  onClick={() => setCompleteFollowUpTarget(f)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold rounded-lg shadow-2xs"
                                >
                                  Complete Follow-Up
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}

                      {leadSessions.map((cs) => (
                        <div key={cs.id} className="relative flex items-start gap-3 pl-8">
                          <div className="absolute left-2 top-1.5 w-3.5 h-3.5 rounded-full bg-indigo-600 border-2 border-white ring-2 ring-indigo-100" />
                          <div className="flex-1 p-3.5 bg-indigo-50/50 rounded-xl border border-indigo-100 text-xs space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-indigo-900">
                                Counselling Session ({cs.mode || 'in_person'})
                              </span>
                              <span className="text-[10px] text-surface-500">{formatDateTime(cs.sessionDate || cs.createdAt)}</span>
                            </div>
                            <p className="text-surface-800">{cs.remarks || cs.summary}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] bg-white p-2.5 rounded-lg border border-indigo-100">
                              <div>
                                <span className="text-surface-400 block">Outcome:</span>
                                <span className="font-semibold text-emerald-700">{cs.outcome}</span>
                              </div>
                              <div>
                                <span className="text-surface-400 block">Next Action:</span>
                                <span className="font-semibold text-brandBlue">{cs.nextAction}</span>
                              </div>
                            </div>
                            {(cs.recommendedCourses || cs.recommendation) && (
                              <p className="text-[11px] text-purple-700 font-medium">
                                Recommended: {cs.recommendedCourses || cs.recommendation}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tab 2: Follow-Ups Only */}
              {activeTab === 'followups' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-surface-500">{leadFollowUps.length} follow-up interactions recorded</span>
                    <button
                      onClick={() => setFollowUpModalOpen(true)}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold rounded-lg flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Follow-Up</span>
                    </button>
                  </div>

                  {leadFollowUps.length === 0 ? (
                    <div className="text-center py-8 text-xs text-surface-400">No scheduled follow-up tasks.</div>
                  ) : (
                    leadFollowUps.map((f) => (
                      <div key={f.id} className="p-4 bg-surface-50 rounded-xl border border-surface-200 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-surface-900 flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-amber-600" />
                            {formatDateTime(f.scheduledAt)} • <span className="uppercase text-surface-500">{f.type || f.mode}</span>
                          </span>
                          <StatusBadge status={f.status} />
                        </div>
                        <p className="text-surface-700">{f.remarks}</p>
                        {f.outcome && (
                          <div className="p-2 bg-emerald-50 rounded border border-emerald-200 text-emerald-800 text-[11px]">
                            <strong>Outcome:</strong> {f.outcome}
                          </div>
                        )}
                        {f.nextFollowUpDate && (
                          <p className="text-[11px] text-brandBlue">
                            Next Follow-up Due: <strong>{formatDateTime(f.nextFollowUpDate)}</strong>
                          </p>
                        )}
                        {f.status === 'scheduled' && (
                          <div className="pt-1 flex justify-end">
                            <button
                              onClick={() => setCompleteFollowUpTarget(f)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-2xs"
                            >
                              Mark Completed
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 3: Counselling Sessions */}
              {activeTab === 'counselling' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-surface-500">{leadSessions.length} sessions logged</span>
                    <button
                      onClick={() => setCounsellingModalOpen(true)}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Log Session</span>
                    </button>
                  </div>

                  {leadSessions.length === 0 ? (
                    <div className="text-center py-8 text-xs text-surface-400">No counselling sessions logged yet.</div>
                  ) : (
                    leadSessions.map((cs) => (
                      <div key={cs.id} className="p-4 bg-indigo-50/40 rounded-xl border border-indigo-100 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-indigo-900">
                            Counselling Session • Mode: <span className="uppercase">{cs.mode || 'in_person'}</span>
                          </span>
                          <span className="text-[11px] text-surface-400">{formatDateTime(cs.sessionDate || cs.createdAt)}</span>
                        </div>
                        <p className="text-surface-800 leading-relaxed">{cs.remarks || cs.summary}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-white rounded-lg border border-indigo-100">
                          <div>
                            <span className="text-surface-400 text-[11px] block">Session Outcome</span>
                            <span className="font-bold text-emerald-700">{cs.outcome}</span>
                          </div>
                          <div>
                            <span className="text-surface-400 text-[11px] block">Recommended Next Action</span>
                            <span className="font-bold text-brandBlue">{cs.nextAction}</span>
                          </div>
                        </div>
                        {(cs.recommendedCourses || cs.recommendation) && (
                          <div className="text-surface-700 text-[11px]">
                            <strong>Course Suggestions:</strong> {cs.recommendedCourses || cs.recommendation}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 4: Assignment History Audit Trail */}
              {activeTab === 'assignments' && (
                <div className="space-y-3">
                  <span className="text-xs text-surface-500 block mb-2">
                    Immutable audit history of staff reassignments for this prospect
                  </span>

                  {assignments.length === 0 ? (
                    <div className="text-center py-8 text-xs text-surface-400">
                      No reassignment history recorded. Currently assigned to {assignedStaff?.firstName || 'unassigned'}.
                    </div>
                  ) : (
                    assignments.map((as) => (
                      <div key={as.id} className="p-3 bg-surface-50 rounded-xl border border-surface-200 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-surface-800">
                            Assigned to: <strong className="text-brandBlue">{as.assignedTo?.firstName} {as.assignedTo?.lastName}</strong>
                          </span>
                          <span className="text-[10px] text-surface-400">{formatDateTime(as.createdAt)}</span>
                        </div>
                        <p className="text-surface-500 text-[11px]">
                          By: {as.assignedBy?.firstName || 'System'} {as.assignedBy?.lastName || ''}
                          {as.assignedFrom && ` • Previous: ${as.assignedFrom.firstName} ${as.assignedFrom.lastName}`}
                        </p>
                        {as.reason && (
                          <p className="text-surface-700 text-[11px] italic bg-white p-2 rounded border border-surface-200 mt-1">
                            Reason: "{as.reason}"
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 5: Applications */}
              {activeTab === 'applications' && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs text-surface-500">{leadAdmissions.length} applications linked</span>
                    <button
                      onClick={() => setCreateAppModalOpen(true)}
                      className="px-3 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-lg flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Submit Application</span>
                    </button>
                  </div>

                  {leadAdmissions.length === 0 ? (
                    <div className="text-center py-8 bg-surface-50 rounded-xl border border-surface-200 space-y-2">
                      <p className="text-xs text-surface-400">No formal admission application created yet.</p>
                      <button
                        onClick={() => setCreateAppModalOpen(true)}
                        className="px-3.5 py-1.5 bg-brandBlue text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>Create Application Now</span>
                      </button>
                    </div>
                  ) : (
                    leadAdmissions.map((adm) => (
                      <div key={adm.id} className="p-4 bg-white rounded-xl border border-surface-200 shadow-2xs text-xs space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-brandBlue text-sm">
                            {adm.applicationNo || adm.applicationCode || 'Application'}
                          </span>
                          <StatusBadge status={adm.status} />
                        </div>
                        {adm.admissionNo && (
                          <div className="font-mono text-xs text-emerald-700 font-bold">
                            Admission ID: {adm.admissionNo}
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-2 border-t border-surface-100">
                          <span className="text-[11px] text-surface-400">Created: {formatDate(adm.createdAt)}</span>
                          <Link
                            to="/crm/admissions"
                            className="text-xs text-brandBlue font-semibold hover:underline inline-flex items-center gap-1"
                          >
                            <span>Open in Applications</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right 1 Column: Assigned Counsellor & Quick Next Actions */}
        <div className="space-y-6">
          {/* Assigned Counsellor Card */}
          <div className="bg-white rounded-2xl border border-surface-200 p-6 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-400 pb-2 border-b border-surface-100 flex items-center justify-between">
              <span>Assigned Counsellor</span>
              {assignedStaff && (
                <button
                  onClick={() => setAssignModalOpen(true)}
                  className="text-brandBlue hover:underline text-[11px] font-semibold"
                >
                  Change
                </button>
              )}
            </h3>

            {assignedStaff ? (
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brandBlue to-indigo-600 text-white flex items-center justify-center font-bold text-base shadow-sm">
                  {assignedStaff.firstName?.[0] || 'C'}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-surface-900">
                    {assignedStaff.firstName} {assignedStaff.lastName}
                  </h4>
                  <p className="text-xs text-surface-500">{assignedStaff.email}</p>
                  {assignedStaff.phone && (
                    <a href={`tel:${assignedStaff.phone}`} className="text-xs text-brandBlue hover:underline block mt-0.5">
                      {assignedStaff.phone}
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-4 space-y-2 bg-amber-50/50 rounded-xl border border-amber-200/60 p-4">
                <AlertCircle className="w-6 h-6 text-amber-500 mx-auto" />
                <p className="text-xs text-amber-800 font-semibold">No Counsellor Assigned</p>
                <p className="text-[11px] text-surface-500">Assign a staff counsellor to begin follow-up interactions</p>
                <button
                  onClick={() => setAssignModalOpen(true)}
                  className="px-3.5 py-1.5 bg-brandBlue text-white text-xs font-semibold rounded-lg shadow-sm hover:bg-brandBlueHover transition-all mt-1"
                >
                  Assign Counsellor
                </button>
              </div>
            )}
          </div>

          {/* Quick Conversion Card */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 shadow-2xs space-y-3">
            <div className="w-8 h-8 rounded-xl bg-brandBlue text-white flex items-center justify-center">
              <FileCheck2 className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-surface-900">Formal Admission Application</h3>
            <p className="text-xs text-surface-600 leading-relaxed">
              When the prospective student has decided on their desired program, initiate a formal college admission application.
            </p>
            <button
              onClick={() => setCreateAppModalOpen(true)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-bold rounded-xl shadow-xs transition-all"
            >
              <span>+ Convert to Application</span>
            </button>
          </div>

          {/* Lead Meta Information */}
          <div className="bg-white rounded-2xl border border-surface-200 p-5 shadow-2xs text-xs space-y-2.5">
            <span className="font-bold text-surface-700 block">System Audit Metadata</span>
            <div className="flex justify-between text-surface-500">
              <span>Created On:</span>
              <span className="font-medium text-surface-800">{formatDateTime(lead.createdAt)}</span>
            </div>
            <div className="flex justify-between text-surface-500">
              <span>Last Updated:</span>
              <span className="font-medium text-surface-800">{formatDateTime(lead.updatedAt)}</span>
            </div>
            {lead.lastContactedAt && (
              <div className="flex justify-between text-surface-500">
                <span>Last Contacted:</span>
                <span className="font-medium text-surface-800">{formatDateTime(lead.lastContactedAt)}</span>
              </div>
            )}
            {lead.nextFollowUpDate && (
              <div className="flex justify-between text-brandOrange font-semibold pt-1 border-t border-surface-100">
                <span>Next Follow-Up Due:</span>
                <span>{formatDateTime(lead.nextFollowUpDate)}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── MODALS ────────────────────────────────────────────── */}

      {/* 1. Schedule Follow-up Modal */}
      <Modal isOpen={followUpModalOpen} onClose={() => setFollowUpModalOpen(false)} title="Schedule Follow-Up Interaction">
        <form onSubmit={handleFollowUpSubmit(onScheduleFollowUp)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Interaction Mode *</label>
            <select
              {...regFollowUp('type', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="phone_call">Phone Call</option>
              <option value="whatsapp">WhatsApp Message</option>
              <option value="in_person">In-Person Campus Visit / Meeting</option>
              <option value="email">Email</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Scheduled Date & Time *</label>
            <input
              type="datetime-local"
              {...regFollowUp('scheduledAt', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Agenda / Discussion Points *</label>
            <textarea
              {...regFollowUp('remarks', { required: true })}
              rows={2}
              placeholder="e.g. Call to discuss course curriculum, fee structure and scholarship..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Next Follow-Up Target Date (Optional)</label>
            <input
              type="datetime-local"
              {...regFollowUp('nextFollowUpDate')}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setFollowUpModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-amber-500 hover:bg-amber-600 rounded-lg shadow-sm"
            >
              Confirm Schedule
            </button>
          </div>
        </form>
      </Modal>

      {/* 2. Complete Follow-up Modal */}
      <Modal
        isOpen={Boolean(completeFollowUpTarget)}
        onClose={() => setCompleteFollowUpTarget(null)}
        title="Complete Follow-Up Call / Meeting"
      >
        <form onSubmit={handleCompleteFollowUpSubmit(onCompleteFollowUp)} className="space-y-4">
          <p className="text-xs text-surface-500">
            Record interaction outcome for scheduled task on{' '}
            <strong className="text-surface-700">
              {completeFollowUpTarget && formatDateTime(completeFollowUpTarget.scheduledAt)}
            </strong>
          </p>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Interaction Outcome *</label>
            <input
              type="text"
              {...regCompleteFollowUp('outcome', { required: true })}
              placeholder="e.g. Student interested, parent requested campus visit on Friday"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Discussion Remarks & Summary *</label>
            <textarea
              {...regCompleteFollowUp('remarks', { required: true })}
              rows={3}
              placeholder="Key discussion points, fee queries, branch visit confirmation..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Update Enquiry Status</label>
              <select
                {...regCompleteFollowUp('updateLeadStatus')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="">Keep current ({lead.status})</option>
                <option value="contacted">Contacted</option>
                <option value="counselling_scheduled">Counselling Scheduled</option>
                <option value="counselled">Counselled</option>
                <option value="application_created">Application Created</option>
                <option value="lost">Lost</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Next Follow-Up Date</label>
              <input
                type="datetime-local"
                {...regCompleteFollowUp('nextFollowUpDate')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setCompleteFollowUpTarget(null)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm"
            >
              Save Follow-Up
            </button>
          </div>
        </form>
      </Modal>

      {/* 3. Record Counselling Modal */}
      <Modal isOpen={counsellingModalOpen} onClose={() => setCounsellingModalOpen(false)} title="Log Counselling Session">
        <form onSubmit={handleCounsellingSubmit(onRecordCounselling)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Counselling Mode *</label>
              <select
                {...regCounselling('mode', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="in_person">In-Person Counselling</option>
                <option value="online">Online / Video Call</option>
                <option value="phone">Detailed Tele-Counselling</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Session Date & Time</label>
              <input
                type="datetime-local"
                {...regCounselling('sessionDate')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Student Background & Prior Education</label>
            <input
              type="text"
              {...regCounselling('studentBackground')}
              placeholder="e.g. 12th PCM with 78%, looking for computer science programs"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Career Aspirations</label>
            <input
              type="text"
              {...regCounselling('careerAspirations')}
              placeholder="e.g. Software engineer or data analyst in IT industry"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Recommended Courses</label>
            <input
              type="text"
              {...regCounselling('recommendedCourses')}
              placeholder="e.g. B.Tech Computer Science, BCA with AI specialization"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Counselling Outcome *</label>
              <input
                type="text"
                {...regCounselling('outcome', { required: true })}
                placeholder="e.g. highly_interested, admitted_tentative, fee_negotiation"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Next Action *</label>
              <input
                type="text"
                {...regCounselling('nextAction', { required: true })}
                placeholder="e.g. Submit application form, send fee structure PDF"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Session Discussion Remarks *</label>
            <textarea
              {...regCounselling('remarks', { required: true })}
              rows={3}
              placeholder="Detailed feedback from candidate and guardian..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setCounsellingModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm"
            >
              Save Session Log
            </button>
          </div>
        </form>
      </Modal>

      {/* 4. Assign Counsellor Modal */}
      <Modal isOpen={assignModalOpen} onClose={() => setAssignModalOpen(false)} title="Assign Staff Counsellor">
        <form onSubmit={handleAssignSubmit(onAssignSubmitHandler)} className="space-y-4">
          <p className="text-xs text-surface-500">
            Select an authorized counsellor for branch{' '}
            <strong className="text-surface-700">{lead.branch?.name || 'Assigned Branch'}</strong>:
          </p>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Staff Counsellor *</label>
            <select
              {...regAssign('assignedToId', { required: true })}
              defaultValue={assignedStaff?.id || ''}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="">Select a staff member...</option>
              {(() => {
                const counsellors = branchStaff.filter((s) => {
                  const u = s.user || s;
                  const slug = (u.role?.slug || u.role?.name || '').toLowerCase();
                  return slug === 'counsellor' || slug.includes('counsellor');
                });
                const courseId = lead?.courseId || lead?.interestedCourseId;
                const matched = courseId
                  ? counsellors.filter((s) => {
                      try {
                        const u = s.user || s;
                        const map = JSON.parse(localStorage.getItem('vats_counsellor_expertise') || '{}');
                        const uid = s.userId || u.id;
                        const saved = map[uid] || (u.email ? map[String(u.email).toLowerCase()] : null);
                        const courses: string[] = saved?.courses || [];
                        return courses.includes(courseId);
                      } catch {
                        return false;
                      }
                    })
                  : [];
                const finalStaff = matched.length > 0 ? matched : counsellors;
                return finalStaff.map((s) => {
                  const userId = s.userId || s.user?.id || s.id;
                  const name = s.user ? `${s.user.firstName} ${s.user.lastName}` : s.name || s.email;
                  const email = s.user?.email || s.email;
                  const isMatched = matched.includes(s);
                  return (
                    <option key={userId} value={userId}>
                      {isMatched ? '⭐ ' : ''}{name} ({email})
                    </option>
                  );
                });
              })()}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Assignment / Reassignment Reason</label>
            <input
              type="text"
              {...regAssign('reason')}
              placeholder="e.g. Specialized in engineering programs, workload balancing..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setAssignModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg shadow-sm"
            >
              Assign Counsellor
            </button>
          </div>
        </form>
      </Modal>

      {/* 5. Convert to Application Modal */}
      <Modal isOpen={createAppModalOpen} onClose={() => setCreateAppModalOpen(false)} title="Convert Enquiry to Application">
        <form onSubmit={handleAppSubmit(onCreateApplication)} className="space-y-4">
          <p className="text-xs text-surface-600">
            Submit a formal admission application for{' '}
            <strong className="text-brandBlue">{lead.firstName} {lead.lastName}</strong>.
            Candidate profile details will be pre-populated automatically.
          </p>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Target Academic Program *</label>
            <select
              {...regApp('courseId', { required: true })}
              defaultValue={lead.courseId || lead.interestedCourseId || ''}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              {filterMasterByBranch(courses, 'course', lead?.branchId || useBranchStore.getState().currentBranchId, useBranchStore.getState().branches).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Intake Batch</label>
            <select
              {...regApp('intakeId')}
              defaultValue={lead.intakeId || ''}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            >
              <option value="">Default Intake</option>
              {intakes.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Application Submission Notes</label>
            <textarea
              {...regApp('notes')}
              rows={2}
              placeholder="e.g. Converted from walk-in inquiry with 10% merit fee concession discussed..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-surface-100">
            <button
              type="button"
              onClick={() => setCreateAppModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-lg shadow-sm"
            >
              Submit Application
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
