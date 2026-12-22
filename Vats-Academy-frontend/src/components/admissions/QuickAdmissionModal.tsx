import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUIStore } from '../../stores/uiStore';
import { useBranchStore } from '../../stores/branchStore';
import { academicsApi } from '../../api/academics.api';
import { studentsApi } from '../../api/students.api';
import { feesApi } from '../../api/fees.api';
import { admissionsApi } from '../../api/admissions.api';
import { AcademicSession, University, Course, Intake, FeeStructure } from '../../types/models.types';
import { formatCurrency } from '../../utils/formatters';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';
import {
  X,
  UserPlus,
  Building,
  School,
  GraduationCap,
  Calendar,
  Phone,
  User,
  CreditCard,
  FileText,
  Printer,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export const QuickAdmissionModal: React.FC = () => {
  const { quickAdmissionOpen, setQuickAdmissionOpen, quickAdmissionLeadData } = useUIStore();
  const { currentBranchId, currentBranchName } = useBranchStore();
  const navigate = useNavigate();

  // Academic Dropdown Data
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [intakes, setIntakes] = useState<Intake[]>([]);
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);

  // Selected Form State
  const [installmentPlan, setInstallmentPlan] = useState<'FULL' | '2_INST' | '3_INST' | '6_MONTHLY'>('FULL');
  const [formData, setFormData] = useState({
    username: '',
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    sessionId: '',
    universityId: '',
    courseId: '',
    intakeId: '',
    feeStructureId: '',
  });

  const [selectedStructure, setSelectedStructure] = useState<FeeStructure | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [courseError, setCourseError] = useState<string | null>(null);
  const courseSelectRef = React.useRef<HTMLSelectElement>(null);

  // Initialize Data when modal opens
  useEffect(() => {
    if (quickAdmissionOpen) {
      setErrorMessage(null);
      setCourseError(null);
      // Auto-generate temporary student roll / username
      const randomCode = `STU-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      setFormData({
        username: randomCode,
        firstName: quickAdmissionLeadData?.firstName || '',
        lastName: quickAdmissionLeadData?.lastName || '',
        phone: quickAdmissionLeadData?.phone || '',
        email: quickAdmissionLeadData?.email || '',
        sessionId: '',
        universityId: '',
        courseId: quickAdmissionLeadData?.courseId || '',
        intakeId: '',
        feeStructureId: '',
      });
      setSelectedStructure(null);

      // Fetch base academic hierarchy (strictly scoped to active branch when selected)
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const activeBranch = (formData as any).branchId || currentBranchId || '';

      academicsApi.getAcademicSessions().then((res) => {
        const items = activeBranch
          ? (res.items || []).filter((s: any) => scopeMap[`session_${s.id}`] === activeBranch)
          : (res.items || []);
        setSessions(items);
        const current = items.find((s) => s.isCurrent) || items[0];
        if (current) {
          setFormData((prev) => ({ ...prev, sessionId: current.id }));
        }
      });

      academicsApi.getUniversities({ isActive: true, limit: 100 }).then((res) => {
        const items = activeBranch
          ? (res.items || []).filter((u: any) => scopeMap[`univ_${u.id}`] === activeBranch)
          : (res.items || []);
        setUniversities(items);
      });
    }
  }, [quickAdmissionOpen, currentBranchId]);

  // Load Courses when University changes (strictly scoped to active branch when selected)
  useEffect(() => {
    const scopeMap = (() => {
      try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
    })();
    const activeBranch = (formData as any).branchId || currentBranchId || '';
    const applyScope = (list: any[]) =>
      activeBranch ? list.filter((c: any) => scopeMap[`course_${c.id}`] === activeBranch) : list;

    if (formData.universityId) {
      academicsApi
        .getUniversityCourses(formData.universityId)
        .then((items) => {
          if (Array.isArray(items) && items.length > 0) {
            setCourses(applyScope(items));
          } else {
            academicsApi.getCourses({ isActive: true, limit: 100 }).then((res) => {
              const all = applyScope(res.items || []);
              const filtered = all.filter(
                (c: any) => (c.universityId || localStorage.getItem(`vats_course_university_${c.id}`)) === formData.universityId,
              );
              setCourses(filtered);
            });
          }
        })
        .catch(() => {
          academicsApi.getCourses({ isActive: true, limit: 100 }).then((res) => setCourses(applyScope(res.items || [])));
        });
    } else {
      academicsApi.getCourses({ isActive: true, limit: 100 }).then((res) => setCourses(applyScope(res.items || [])));
    }
  }, [formData.universityId, currentBranchId]);

  // Load Intakes when Session changes (strictly scoped to active branch when selected)
  useEffect(() => {
    const scopeMap = (() => {
      try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
    })();
    const activeBranch = (formData as any).branchId || currentBranchId || '';

    if (formData.sessionId) {
      academicsApi.getIntakes({ sessionId: formData.sessionId }).then((res) => {
        const raw = res.items || [];
        const items = activeBranch ? raw.filter((i: any) => scopeMap[`intake_${i.id}`] === activeBranch) : raw;
        setIntakes(items);
        if (items.length > 0) {
          setFormData((prev) => ({ ...prev, intakeId: items[0].id }));
        } else {
          setFormData((prev) => ({ ...prev, intakeId: '' }));
        }
      });
    } else {
      setIntakes([]);
    }
  }, [formData.sessionId, currentBranchId]);

  // Load Fee Structures when Course, Session, or University changes
  useEffect(() => {
    if (!formData.courseId) {
      setFeeStructures([]);
      setSelectedStructure(null);
      return;
    }
    const fetchApplicableStructures = async () => {
      try {
        const branchFilter = (formData as any).branchId || currentBranchId || undefined;
        let res = await feesApi.getStructures({
          courseId: formData.courseId,
          academicSessionId: formData.sessionId || undefined,
          branchId: branchFilter,
          limit: 10,
        } as any);
        // Fallback 1: course + session without branch restriction
        if (res.items.length === 0 && branchFilter) {
          res = await feesApi.getStructures({
            courseId: formData.courseId,
            academicSessionId: formData.sessionId || undefined,
            limit: 10,
          });
        }
        // Fallback 2: any active fee structure for this course
        if (res.items.length === 0 && formData.sessionId) {
          res = await feesApi.getStructures({
            courseId: formData.courseId,
            isActive: true,
            limit: 10,
          });
        }
        // Fallback 3: any fee structure for this course regardless of active/session
        if (res.items.length === 0) {
          res = await feesApi.getStructures({
            courseId: formData.courseId,
            limit: 10,
          });
        }
        setFeeStructures(res.items);
        if (res.items.length > 0) {
          setFormData((prev) => ({ ...prev, feeStructureId: res.items[0].id }));
          setSelectedStructure(res.items[0]);
        } else {
          setFormData((prev) => ({ ...prev, feeStructureId: '' }));
          setSelectedStructure(null);
        }
      } catch {
        setFeeStructures([]);
        setSelectedStructure(null);
      }
    };
    fetchApplicableStructures();
  }, [formData.courseId, formData.sessionId, formData.universityId]);

  const handleStructureChange = (id: string) => {
    const found = feeStructures.find((s) => s.id === id) || null;
    setSelectedStructure(found);
    setFormData((prev) => ({ ...prev, feeStructureId: id }));
  };

  const handleSave = async (action: 'FULL_PROFILE' | 'PRINT_RECEIPT') => {
    if (!formData.firstName.trim()) {
      setErrorMessage('Student First Name is required.');
      return;
    }
    if (!formData.phone.trim() || !/^\d{10}$/.test(formData.phone.trim())) {
      setErrorMessage('Valid 10-digit mobile number is required.');
      return;
    }
    if (!formData.universityId) {
      setErrorMessage('Please select an Affiliated University.');
      return;
    }
    if (!formData.courseId) {
      setErrorMessage(null);
      setCourseError('Please select a course from the academic hierarchy.');
      setTimeout(() => {
        courseSelectRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        courseSelectRef.current?.focus();
      }, 50);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setCourseError(null);

    try {
      const studentPayload: any = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim() || '.',
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        branchId: currentBranchId || undefined,
        universityId: formData.universityId || undefined,
        courseId: formData.courseId || undefined,
        academicSessionId: formData.sessionId || undefined,
        intakeId: formData.intakeId || undefined,
      };

      const newStudent = await studentsApi.create(studentPayload);

      // If originated from CRM Lead, update lead status to converted/admitted
      if (quickAdmissionLeadData?.leadId) {
        try {
          await admissionsApi.updateLead(quickAdmissionLeadData.leadId, { status: 'admitted' as any });
        } catch (leadErr) {
          console.warn('Lead conversion notice:', leadErr);
        }
      }

      // If a fee structure is selected, allocate it
      if (formData.feeStructureId && newStudent.id) {
        try {
          localStorage.setItem(`vats_student_installment_plan_${newStudent.id}`, installmentPlan);
          if (selectedStructure?.totalAmount) {
            localStorage.setItem(`vats_student_fee_amount_${newStudent.id}`, String(selectedStructure.totalAmount));
          }
          await feesApi.createAllocation({
            studentId: newStudent.id,
            feeStructureId: formData.feeStructureId,
            branchId: currentBranchId || undefined,
          });
        } catch (allocErr) {
          console.warn('Initial fee allocation warning:', allocErr);
        }
      }

      setQuickAdmissionOpen(false);
      toast.success(`Fast-track admission created for ${newStudent.firstName}!`);

      if (action === 'FULL_PROFILE') {
        navigate(`/students/${newStudent.id}`);
      } else if (action === 'PRINT_RECEIPT') {
        navigate(`/fees/payments?studentId=${newStudent.id}`);
      }
    } catch (err: any) {
      const errMsg = extractApiError(err);
      setErrorMessage(errMsg);
      toast.error(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!quickAdmissionOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-surface-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-brandDark text-white px-6 py-4 flex items-center justify-between border-b border-surface-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brandBlue flex items-center justify-center shadow-inner">
              <UserPlus className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold">Quick Admission Entry</h3>
                <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-400 text-brandDark rounded-full uppercase tracking-wider">
                  Fast Track
                </span>
              </div>
              <p className="text-xs text-surface-300">Fast 30-second student enrollment & intake linking</p>
            </div>
          </div>
          <button
            onClick={() => setQuickAdmissionOpen(false)}
            className="p-1.5 text-surface-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-surface-700">
          {quickAdmissionLeadData && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-600" />
                Converting CRM Lead: {quickAdmissionLeadData.firstName} {quickAdmissionLeadData.lastName} ({quickAdmissionLeadData.phone})
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-200/80 px-2 py-0.5 rounded text-amber-900">
                1-Click Converted
              </span>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: Candidate & Branch Scope */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-surface-400 mb-2.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-brandBlue" />
              <span>Candidate Information & Branch</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  Username / Roll No <span className="text-surface-400 font-normal">(Auto)</span>
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-100 border border-surface-200 rounded-xl font-mono text-surface-800 focus:outline-none focus:ring-2 focus:ring-brandBlue"
                  placeholder="e.g. STU-2024-001"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Admission Branch</label>
                <div className="flex items-center gap-2 px-3 py-2 bg-surface-100 border border-surface-200 rounded-xl text-xs font-medium text-surface-700">
                  <Building className="w-4 h-4 text-brandBlue" />
                  <span className="truncate">{currentBranchName || 'Head Office (HQ)'}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  First Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aarav"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Last Name</label>
                <input
                  type="text"
                  placeholder="e.g. Sharma"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  Mobile Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-surface-400">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    placeholder="9876543210"
                    maxLength={10}
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                    }
                    className="w-full pl-11 pr-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="student@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Academic Hierarchy Selection */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-surface-400 mb-2.5 flex items-center gap-1.5">
              <School className="w-3.5 h-3.5 text-brandBlue" />
              <span>Academic Hierarchy & Course Selection</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  Academic Session <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.sessionId}
                  onChange={(e) => setFormData({ ...formData, sessionId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue"
                >
                  <option value="">Select Academic Session</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.isCurrent ? '(Active)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Affiliated University</label>
                <select
                  value={formData.universityId}
                  onChange={(e) => setFormData({ ...formData, universityId: e.target.value, courseId: '', feeStructureId: '' })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue"
                >
                  <option value="">Select University (Optional)</option>
                  {universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  Target Course <span className="text-rose-500">*</span>
                </label>
                <select
                  ref={courseSelectRef}
                  required
                  value={formData.courseId}
                  onChange={(e) => {
                    setFormData({ ...formData, courseId: e.target.value });
                    if (e.target.value) setCourseError(null);
                  }}
                  className={`w-full px-3 py-2 text-xs bg-surface-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue ${
                    courseError ? 'border-rose-400 ring-2 ring-rose-200' : 'border-surface-200'
                  }`}
                >
                  <option value="">Select Enrolling Course</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code}) - {c.level}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Intake Batch</label>
                <select
                  value={formData.intakeId}
                  onChange={(e) => setFormData({ ...formData, intakeId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-brandBlue"
                >
                  <option value="">Select Intake Period</option>
                  {intakes.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {courseError && (
              <div className="mt-2.5 p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
                <span>{courseError}</span>
              </div>
            )}
          </div>

          {/* Section 3: Fee Structure Quick Preview */}
          <div className="bg-surface-50 border border-surface-200/80 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold text-surface-800 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-brandBlue" />
                <span>Applicable Fee Structure Preview</span>
              </h4>
              {selectedStructure && (
                <span className="text-sm font-extrabold text-emerald-600">
                  {formatCurrency(selectedStructure.totalAmount)}
                </span>
              )}
            </div>

            {feeStructures.length > 0 ? (
              <div className="space-y-2">
                <select
                  value={formData.feeStructureId}
                  onChange={(e) => handleStructureChange(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-surface-200 rounded-lg text-surface-800"
                >
                  {feeStructures.map((fs) => (
                    <option key={fs.id} value={fs.id}>
                      {fs.name} (v{fs.version}) — {formatCurrency(fs.totalAmount)}
                    </option>
                  ))}
                </select>

                {selectedStructure && selectedStructure.items && selectedStructure.items.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-2 border-t border-surface-200/60">
                    {selectedStructure.items.map((item, idx) => (
                      <div key={item.id || idx} className="bg-white px-2.5 py-1.5 rounded-md border border-surface-200/60 text-[11px]">
                        <span className="text-surface-500 block truncate">{item.label || item.name}</span>
                        <span className="font-semibold text-surface-800">{formatCurrency(item.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}

                {selectedStructure && (
                  <div className="pt-2 border-t border-surface-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-surface-600">Installment Plan:</span>
                      <select
                        value={installmentPlan}
                        onChange={(e) => setInstallmentPlan(e.target.value as any)}
                        className="px-2 py-1 text-[11px] bg-white border border-surface-200 rounded-md text-surface-800"
                      >
                        <option value="FULL">Full Payment (1x)</option>
                        <option value="2_INST">2 Installments</option>
                        <option value="3_INST">3 Installments</option>
                        <option value="6_MONTHLY">6 Monthly Installments</option>
                      </select>
                    </div>
                    <span className="text-[11px] font-bold text-brandBlue">
                      {installmentPlan === 'FULL' && `1 × ${formatCurrency(selectedStructure.totalAmount)}`}
                      {installmentPlan === '2_INST' && `2 × ${formatCurrency(Math.ceil(selectedStructure.totalAmount / 2))}`}
                      {installmentPlan === '3_INST' && `3 × ${formatCurrency(Math.ceil(selectedStructure.totalAmount / 3))}`}
                      {installmentPlan === '6_MONTHLY' && `6 × ${formatCurrency(Math.ceil(selectedStructure.totalAmount / 6))}/mo`}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-surface-400 italic">
                {formData.courseId ? (
                  <>
                    No fee structure found for this course &amp; session combination.{' '}
                    <a href="/fees/structures" className="text-brandBlue font-semibold underline not-italic">
                      + Create Fee Structure
                    </a>
                  </>
                ) : (
                  'Select a course to view applicable fee schedule and total payable.'
                )}
              </p>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-surface-50 px-6 py-3.5 border-t border-surface-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-[11px] text-surface-400 text-center sm:text-left">
            * Minimal record created instantly. Full academic history & guardians can be added later.
          </p>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setQuickAdmissionOpen(false)}
              className="px-3 py-2 text-xs font-semibold text-surface-600 hover:text-surface-800 transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSave('PRINT_RECEIPT')}
              className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Save & Print Receipt</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSave('FULL_PROFILE')}
              className="px-4 py-2 text-xs font-semibold bg-brandBlue hover:bg-brandBlueHover text-white rounded-xl shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <span>Save & Create Full Profile</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
