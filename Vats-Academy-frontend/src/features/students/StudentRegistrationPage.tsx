import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { studentsApi } from '../../api/students.api';
import { branchesApi } from '../../api/branches.api';
import { academicsApi } from '../../api/academics.api';
import { feesApi } from '../../api/fees.api';
import { Branch } from '../../types/auth.types';
import { University, College, Course, AcademicSession, Intake, FeeStructure } from '../../types/models.types';
import { formatCurrency } from '../../utils/formatters';
import { useBranchStore } from '../../stores/branchStore';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  User,
  MapPin,
  Users,
  GraduationCap,
  FileCheck,
  Building,
  School,
  Calendar,
  Sparkles,
  Layers,
  Info,
  CreditCard,
} from 'lucide-react';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';

export const StudentRegistrationPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentBranchId } = useBranchStore();

  // Mode: Quick Admission (Short Record) vs Full Multi-Step Wizard
  const [mode, setMode] = useState<'quick' | 'full'>('full');
  const [currentStep, setCurrentStep] = useState(1);

  // Dropdown reference data
  const [branches, setBranches] = useState<Branch[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [intakes, setIntakes] = useState<Intake[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);
  const [selectedStructure, setSelectedStructure] = useState<FeeStructure | null>(null);
  const [installmentPlan, setInstallmentPlan] = useState<'FULL' | '2_INST' | '3_INST' | '6_MONTHLY'>('FULL');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    defaultValues: {
      // Step 1: Personal Bio & Academic Linkage
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      alternatePhone: '',
      dateOfBirth: '',
      gender: 'male',
      bloodGroup: 'O+',
      category: 'General',
      branchId: '',
      universityId: '',
      collegeId: '',
      courseId: '',
      academicSessionId: '',
      intakeId: '',
      admissionDate: new Date().toISOString().split('T')[0],

      // Step 2: Address
      addressType: 'permanent',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      pincode: '',
      country: 'India',

      // Step 3: Guardian Info
      guardianName: '',
      guardianRelationship: 'father',
      guardianPhone: '',
      guardianAlternatePhone: '',
      guardianEmail: '',
      guardianOccupation: '',
      guardianAnnualIncome: '',
      isEmergencyContact: true,

      // Step 4: Past Academics
      academicLevel: '12th Grade',
      institutionName: '',
      boardOrUniversity: '',
      streamOrMajor: '',
      passingYear: new Date().getFullYear(),
      percentageOrCgpa: '85',
      rollNumber: '',
    },
  });

  const formValues = watch();

  // Load initial dropdowns (strictly scoped to selected/active branch)
  useEffect(() => {
    branchesApi.getAll({ limit: 100, isActive: true }).then((res) => {
      setBranches(res.items);
      if (currentBranchId) {
        setValue('branchId', currentBranchId);
      } else if (res.items.length > 0 && !formValues.branchId) {
        setValue('branchId', res.items[0].id);
      }
    }).catch(console.error);
  }, [currentBranchId]);

  // Reload academic master dropdowns strictly scoped to active/selected branch
  useEffect(() => {
    const scopeMap = (() => {
      try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
    })();
    const activeBranch = formValues.branchId || currentBranchId || '';

    academicsApi.getUniversities({ limit: 100, isActive: true }).then((res) => {
      const items = activeBranch
        ? (res.items || []).filter((u: any) => scopeMap[`univ_${u.id}`] === activeBranch)
        : (res.items || []);
      setUniversities(items);
    }).catch(console.error);

    academicsApi.getCourses({ limit: 100, isActive: true }).then((res) => {
      const items = activeBranch
        ? (res.items || []).filter((c: any) => scopeMap[`course_${c.id}`] === activeBranch)
        : (res.items || []);
      setCourses(items);
    }).catch(console.error);

    academicsApi.getSessions({ limit: 50 }).then((res) => {
      const items = activeBranch
        ? (res.items || []).filter((s: any) => scopeMap[`session_${s.id}`] === activeBranch)
        : (res.items || []);
      setSessions(items);
      const current = items.find((s) => s.isCurrent) || items[0];
      setValue('academicSessionId', current ? current.id : '');
    }).catch(console.error);
  }, [formValues.branchId, currentBranchId]);

  // Dependent dropdown: University -> Colleges (branch-scoped)
  useEffect(() => {
    const scopeMap = (() => {
      try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
    })();
    const activeBranch = formValues.branchId || currentBranchId || '';

    if (formValues.universityId) {
      academicsApi.getColleges({ universityId: formValues.universityId, limit: 100, isActive: true })
        .then((res) => {
          const raw = res.items || [];
          setColleges(activeBranch ? raw.filter((c: any) => scopeMap[`college_${c.id}`] === activeBranch) : raw);
        })
        .catch(() => setColleges([]));
    } else {
      setColleges([]);
    }
  }, [formValues.universityId, formValues.branchId, currentBranchId]);

  // Dependent dropdown: Session -> Intakes (branch-scoped)
  useEffect(() => {
    const scopeMap = (() => {
      try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
    })();
    const activeBranch = formValues.branchId || currentBranchId || '';

    if (formValues.academicSessionId) {
      academicsApi.getIntakes({ sessionId: formValues.academicSessionId, limit: 50 })
        .then((res) => {
          const raw = res.items || [];
          setIntakes(activeBranch ? raw.filter((i: any) => scopeMap[`intake_${i.id}`] === activeBranch) : raw);
        })
        .catch(() => setIntakes([]));
    } else {
      setIntakes([]);
    }
  }, [formValues.academicSessionId, formValues.branchId, currentBranchId]);

  const steps = [
    { id: 1, title: 'Bio & Program', icon: User },
    { id: 2, title: 'Address', icon: MapPin },
    { id: 3, title: 'Guardian Info', icon: Users },
    { id: 4, title: 'Past Academics', icon: GraduationCap },
    { id: 5, title: 'Review & Submit', icon: FileCheck },
  ];

  // Load Applicable Fee Structures when Course, Session, or Branch changes
  useEffect(() => {
    if (!formValues.courseId) {
      setFeeStructures([]);
      setSelectedStructure(null);
      return;
    }
    const fetchStructures = async () => {
      try {
        let res = await feesApi.getStructures({
          courseId: formValues.courseId,
          academicSessionId: formValues.academicSessionId || undefined,
          branchId: formValues.branchId || undefined,
          limit: 10,
        } as any);
        if (res.items.length === 0 && formValues.branchId) {
          res = await feesApi.getStructures({
            courseId: formValues.courseId,
            academicSessionId: formValues.academicSessionId || undefined,
            limit: 10,
          });
        }
        if (res.items.length === 0 && formValues.academicSessionId) {
          res = await feesApi.getStructures({
            courseId: formValues.courseId,
            isActive: true,
            limit: 10,
          });
        }
        if (res.items.length === 0) {
          res = await feesApi.getStructures({
            courseId: formValues.courseId,
            limit: 10,
          });
        }
        setFeeStructures(res.items);
        setSelectedStructure(res.items.length > 0 ? res.items[0] : null);
      } catch {
        setFeeStructures([]);
        setSelectedStructure(null);
      }
    };
    fetchStructures();
  }, [formValues.courseId, formValues.academicSessionId, formValues.branchId]);

  const handleNext = () => {
    // Validate Step 1 before proceeding
    if (currentStep === 1) {
      if (!formValues.firstName.trim()) {
        toast.error('First name is required');
        return;
      }
      if (!formValues.lastName.trim()) {
        toast.error('Last name is required');
        return;
      }
      if (!formValues.phone.trim() || !/^\d{10}$/.test(formValues.phone.trim())) {
        toast.error('Valid 10-digit phone number is required');
        return;
      }
      if (formValues.alternatePhone?.trim() && !/^\d{10}$/.test(formValues.alternatePhone.replace(/\D/g, '').slice(-10))) {
        toast.error('Alternate Phone / WhatsApp must be a valid 10-digit number');
        return;
      }
      if (formValues.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formValues.email.trim())) {
        toast.error('Please enter a valid email address');
        return;
      }
      if (!formValues.branchId) {
        toast.error('Enrolling Branch is required');
        return;
      }
    }
    setCurrentStep((prev) => Math.min(prev + 1, 5));
  };

  const handlePrev = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const onSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      // 1. Build Base Student Payload
      const studentPayload: any = {
        firstName: formValues.firstName.trim(),
        lastName: formValues.lastName.trim(),
        email: formValues.email.trim() || null,
        phone: formValues.phone.trim(),
        alternatePhone: formValues.alternatePhone.trim() || null,
        dateOfBirth: formValues.dateOfBirth ? formValues.dateOfBirth : null,
        gender: formValues.gender.toLowerCase(),
        bloodGroup: formValues.bloodGroup || null,
        category: formValues.category || null,
        admissionDate: formValues.admissionDate ? formValues.admissionDate : null,
        branchId: formValues.branchId || currentBranchId || undefined,
        universityId: formValues.universityId || null,
        collegeId: formValues.collegeId || null,
        courseId: formValues.courseId || null,
        academicSessionId: formValues.academicSessionId || null,
        intakeId: formValues.intakeId || null,
      };

      // In Full Mode, prepare optional nested arrays
      if (mode === 'full') {
        if (formValues.addressLine1.trim() && formValues.city.trim()) {
          studentPayload.addresses = [
            {
              type: formValues.addressType.toLowerCase(),
              addressLine1: formValues.addressLine1.trim(),
              addressLine2: formValues.addressLine2.trim() || null,
              city: formValues.city.trim(),
              state: formValues.state.trim() || 'Delhi',
              country: formValues.country.trim() || 'India',
              pincode: formValues.pincode.trim() || '110001',
              isPrimary: true,
            },
          ];
        }

        if (formValues.guardianName.trim() && formValues.guardianPhone.trim()) {
          studentPayload.guardians = [
            {
              name: formValues.guardianName.trim(),
              relationship: formValues.guardianRelationship.toLowerCase(),
              phone: formValues.guardianPhone.trim(),
              alternatePhone: formValues.guardianAlternatePhone.trim() || null,
              email: formValues.guardianEmail.trim() || null,
              occupation: formValues.guardianOccupation.trim() || null,
              annualIncome: formValues.guardianAnnualIncome.trim() || null,
              isPrimary: true,
              isEmergencyContact: formValues.isEmergencyContact,
            },
          ];
        }

        if (formValues.institutionName.trim() && formValues.boardOrUniversity.trim()) {
          studentPayload.academicHistory = [
            {
              level: formValues.academicLevel,
              institution: formValues.institutionName.trim(),
              boardOrUniversity: formValues.boardOrUniversity.trim(),
              streamOrMajor: formValues.streamOrMajor.trim() || null,
              yearOfPassing: Number(formValues.passingYear),
              percentageOrCgpa: String(formValues.percentageOrCgpa),
              rollNumber: formValues.rollNumber.trim() || null,
            },
          ];
        }
      }

      // 2. Execute Backend Creation
      const createdStudent = await studentsApi.create(studentPayload);

      toast.success(
        mode === 'quick'
          ? `Short admission record created for ${createdStudent.firstName} ${createdStudent.lastName}!`
          : `Student ${createdStudent.firstName} ${createdStudent.lastName} registered successfully!`
      );

      navigate(`/students/${createdStudent.id}`);
    } catch (err: any) {
      const msg = extractApiError(err);
      setErrorMessage(msg);
      toast.error(msg);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* ─── Top Breadcrumb & Mode Switcher ────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/students"
            className="p-2 rounded-xl bg-white border border-surface-200 text-surface-600 hover:text-brandBlue hover:bg-surface-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-surface-900">Student Registration</h1>
            <p className="text-xs text-surface-500">
              {mode === 'quick'
                ? 'Minimal Short Record (Fast-track admission entry, profile completed later)'
                : `Full Profile Wizard: Step ${currentStep} of 5`}
            </p>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="inline-flex p-1 bg-surface-100 rounded-xl border border-surface-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMode('quick')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              mode === 'quick'
                ? 'bg-white text-surface-900 shadow-2xs'
                : 'text-surface-600 hover:text-surface-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Short Admission Record</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('full')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              mode === 'full'
                ? 'bg-white text-surface-900 shadow-2xs'
                : 'text-surface-600 hover:text-surface-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-brandBlue" />
            <span>Full Profile Wizard</span>
          </button>
        </div>
      </div>

      {/* ─── Mode 1: Short Record Info Notice ────────────────────────── */}
      {mode === 'quick' && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-800">
            <strong className="font-semibold block mb-0.5">Quick Admission (Short Record Workflow)</strong>
            <span>
              This workflow collects only the core candidate identity and academic enrollment details.
              Addresses, guardians, past academic history, and documents can be completed later on the
              student's profile screen.
            </span>
          </div>
        </div>
      )}

      {/* ─── Mode 2: Step Indicators ──────────────────────────────── */}
      {mode === 'full' && (
        <div className="bg-white p-4 rounded-2xl border border-surface-200 shadow-2xs flex items-center justify-between">
          {steps.map((s, idx) => {
            const Icon = s.icon;
            const isDone = s.id < currentStep;
            const isCurrent = s.id === currentStep;

            return (
              <React.Fragment key={s.id}>
                <div
                  onClick={() => s.id < currentStep && setCurrentStep(s.id)}
                  className={`flex items-center gap-2.5 ${s.id < currentStep ? 'cursor-pointer' : ''}`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs transition-colors ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                        ? 'bg-brandBlue text-white shadow-xs'
                        : 'bg-surface-100 text-surface-400'
                    }`}
                  >
                    {isDone ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <div className="hidden sm:block text-left">
                    <span className="block text-[10px] text-surface-400 font-bold uppercase">
                      Step 0{s.id}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        isCurrent ? 'text-surface-900' : 'text-surface-500'
                      }`}
                    >
                      {s.title}
                    </span>
                  </div>
                </div>
                {idx < steps.length - 1 && (
                  <div className="h-0.5 flex-1 mx-2 bg-surface-100 hidden sm:block" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}

      {/* ─── Main Form Card ────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-surface-200 shadow-sm p-6 sm:p-8 space-y-6">
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
            {errorMessage}
          </div>
        )}

        {/* ─── SECTION 1: Personal Bio & Academic Program (Shared) ──── */}
        {(mode === 'quick' || currentStep === 1) && (
          <div className="space-y-5">
            <h3 className="text-sm font-bold text-surface-900 border-b border-surface-100 pb-2">
              1. Candidate Identity & Contact Details
            </h3>

            {/* Names */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  First Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  {...register('firstName', { required: true })}
                  placeholder="e.g. Rahul"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  Last Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  {...register('lastName', { required: true })}
                  placeholder="e.g. Sharma"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
            </div>

            {/* Phone & Alternate Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  Primary Mobile Phone <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  {...register('phone', {
                    required: true,
                    pattern: { value: /^\d{10}$/, message: 'Enter valid 10-digit mobile number' },
                    onChange: (e) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                    },
                  })}
                  placeholder="10-digit mobile number"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  Alternate Phone / WhatsApp
                </label>
                <input
                  type="tel"
                  {...register('alternatePhone')}
                  placeholder="+91-..."
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
            </div>

            {/* Email & Date of Birth */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <label className="block text-xs font-semibold text-surface-700 mb-1">Email Address</label>
                <input
                  type="email"
                  {...register('email')}
                  placeholder="student@example.com"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Date of Birth</label>
                <input
                  type="date"
                  {...register('dateOfBirth')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Gender</label>
                <select
                  {...register('gender')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            {/* Blood Group & Category & Admission Date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Blood Group</label>
                <select
                  {...register('bloodGroup')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                >
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Category / Quota</label>
                <select
                  {...register('category')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                >
                  <option value="General">General</option>
                  <option value="OBC">OBC</option>
                  <option value="SC">SC</option>
                  <option value="ST">ST</option>
                  <option value="EWS">EWS</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Admission Date</label>
                <input
                  type="date"
                  {...register('admissionDate')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
            </div>

            <h3 className="text-sm font-bold text-surface-900 border-b border-surface-100 pb-2 pt-2">
              2. Branch Assignment & Academic Enrollment
            </h3>

            {/* Branch & Academic Session */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  Enrolling Branch <span className="text-rose-500">*</span>
                </label>
                <select
                  {...register('branchId', { required: true })}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                >
                  <option value="">Select Enrolling Branch</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">
                  Academic Session
                </label>
                <select
                  {...register('academicSessionId')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                >
                  <option value="">Select Academic Session</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.isCurrent ? '(Current)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* University & Dependent College */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">University</label>
                <select
                  {...register('universityId')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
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
                <label className="block text-xs font-semibold text-surface-700 mb-1">College</label>
                <select
                  {...register('collegeId')}
                  disabled={!formValues.universityId || colleges.length === 0}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none disabled:opacity-50"
                >
                  <option value="">
                    {!formValues.universityId
                      ? 'Select University first'
                      : colleges.length === 0
                      ? 'No colleges in this university'
                      : 'Select College (Optional)'}
                  </option>
                  {colleges.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Course & Dependent Intake */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Course / Program</label>
                <select
                  {...register('courseId')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                >
                  <option value="">Select Course / Program</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Intake / Batch</label>
                <select
                  {...register('intakeId')}
                  disabled={!formValues.academicSessionId || intakes.length === 0}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none disabled:opacity-50"
                >
                  <option value="">
                    {!formValues.academicSessionId
                      ? 'Select Academic Session first'
                      : intakes.length === 0
                      ? 'No intakes for this session'
                      : 'Select Intake / Batch (Optional)'}
                  </option>
                  {intakes.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.status})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Applicable Fee Structure & Installment Plan Preview */}
            <div className="bg-surface-50 border border-surface-200/80 rounded-xl p-4 mt-4">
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
                    value={selectedStructure?.id || ''}
                    onChange={(e) => setSelectedStructure(feeStructures.find((s) => s.id === e.target.value) || null)}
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
                  {formValues.courseId ? (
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
        )}

        {/* ─── SECTION 2: Addresses (Full Mode Step 2) ──────────────── */}
        {mode === 'full' && currentStep === 2 && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-surface-900 border-b border-surface-100 pb-2">
              Primary Address Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Address Type</label>
                <select
                  {...register('addressType')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                >
                  <option value="permanent">Permanent Address</option>
                  <option value="correspondence">Correspondence Address</option>
                  <option value="local">Local Address</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-surface-700 mb-1">Address Line 1</label>
                <input
                  type="text"
                  {...register('addressLine1')}
                  placeholder="House / Flat No., Street, Locality"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Address Line 2 (Optional)</label>
              <input
                type="text"
                {...register('addressLine2')}
                placeholder="Landmark, Area, Sector"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">City</label>
                <input
                  type="text"
                  {...register('city')}
                  placeholder="e.g. New Delhi"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">State</label>
                <input
                  type="text"
                  {...register('state')}
                  placeholder="e.g. Delhi"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">PIN Code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  {...register('pincode', {
                    onChange: (e) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
                    },
                  })}
                  placeholder="110001"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Country</label>
                <input
                  type="text"
                  {...register('country')}
                  placeholder="India"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* ─── SECTION 3: Guardian Info (Full Mode Step 3) ──────────── */}
        {mode === 'full' && currentStep === 3 && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-surface-900 border-b border-surface-100 pb-2">
              Parent & Guardian Contact
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Guardian Name</label>
                <input
                  type="text"
                  {...register('guardianName')}
                  placeholder="Full name of parent / guardian"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Relationship</label>
                <select
                  {...register('guardianRelationship')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                >
                  <option value="father">Father</option>
                  <option value="mother">Mother</option>
                  <option value="legal_guardian">Legal Guardian</option>
                  <option value="local_guardian">Local Guardian</option>
                  <option value="guardian">Guardian</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Guardian Mobile Phone</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  {...register('guardianPhone', {
                    onChange: (e) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                    },
                  })}
                  placeholder="10-digit mobile number"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Alternate Phone</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  {...register('guardianAlternatePhone', {
                    onChange: (e) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                    },
                  })}
                  placeholder="10-digit alternate number"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Guardian Email</label>
                <input
                  type="email"
                  {...register('guardianEmail')}
                  placeholder="guardian@example.com"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Occupation</label>
                <input
                  type="text"
                  {...register('guardianOccupation')}
                  placeholder="e.g. Business / Service"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Annual Income</label>
                <input
                  type="text"
                  {...register('guardianAnnualIncome')}
                  placeholder="e.g. ₹ 5,00,000"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* ─── SECTION 4: Past Academics (Full Mode Step 4) ─────────── */}
        {mode === 'full' && currentStep === 4 && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-surface-900 border-b border-surface-100 pb-2">
              Prior Academic Qualification
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Education Level</label>
                <select
                  {...register('academicLevel')}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                >
                  <option value="12th Grade">12th Grade (Senior Secondary)</option>
                  <option value="10th Grade">10th Grade (Matriculation)</option>
                  <option value="Diploma">Diploma</option>
                  <option value="Graduation">Graduation / Bachelor's</option>
                  <option value="Post Graduation">Post Graduation / Master's</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Institution / School Name</label>
                <input
                  type="text"
                  {...register('institutionName')}
                  placeholder="e.g. Delhi Public School"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Board / University</label>
                <input
                  type="text"
                  {...register('boardOrUniversity')}
                  placeholder="e.g. CBSE / State Board"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Stream / Major</label>
                <input
                  type="text"
                  {...register('streamOrMajor')}
                  placeholder="e.g. Science / PCM / Commerce"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Year of Passing</label>
                <input
                  type="number"
                  {...register('passingYear')}
                  min={1950}
                  max={new Date().getFullYear() + 1}
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Percentage / CGPA</label>
                <input
                  type="text"
                  {...register('percentageOrCgpa')}
                  placeholder="e.g. 85.5% or 8.8 CGPA"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-surface-700 mb-1">Roll / Exam Number</label>
                <input
                  type="text"
                  {...register('rollNumber')}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* ─── SECTION 5: Review & Submit (Full Mode Step 5) ────────── */}
        {mode === 'full' && currentStep === 5 && (
          <div className="space-y-4 text-xs">
            <h3 className="text-sm font-bold text-surface-900 border-b border-surface-100 pb-2">
              Review Enrollment Summary
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-surface-50 rounded-xl border border-surface-200 space-y-2">
                <span className="font-bold text-surface-900 block text-xs">Candidate Details</span>
                <p>
                  <strong className="text-surface-700">Full Name:</strong> {formValues.firstName} {formValues.lastName}
                </p>
                <p>
                  <strong className="text-surface-700">Phone:</strong> {formValues.phone}
                </p>
                <p>
                  <strong className="text-surface-700">Email:</strong> {formValues.email || '—'}
                </p>
                <p>
                  <strong className="text-surface-700">Gender / DOB:</strong> {formValues.gender.toUpperCase()} •{' '}
                  {formValues.dateOfBirth || '—'}
                </p>
                <p>
                  <strong className="text-surface-700">Category:</strong> {formValues.category} • Blood Group:{' '}
                  {formValues.bloodGroup}
                </p>
              </div>

              <div className="p-4 bg-surface-50 rounded-xl border border-surface-200 space-y-2">
                <span className="font-bold text-surface-900 block text-xs">Program & Branch Allocation</span>
                <p>
                  <strong className="text-surface-700">Branch:</strong>{' '}
                  {branches.find((b) => b.id === formValues.branchId)?.name || 'Default Branch'}
                </p>
                <p>
                  <strong className="text-surface-700">Program:</strong>{' '}
                  {courses.find((c) => c.id === formValues.courseId)?.name || 'Unassigned'}
                </p>
                <p>
                  <strong className="text-surface-700">Session:</strong>{' '}
                  {sessions.find((s) => s.id === formValues.academicSessionId)?.name || 'Unassigned'}
                </p>
                <p>
                  <strong className="text-surface-700">University / College:</strong>{' '}
                  {universities.find((u) => u.id === formValues.universityId)?.name || '—'}
                </p>
              </div>
            </div>

            {(formValues.addressLine1 || formValues.city) && (
              <div className="p-3 bg-surface-50 rounded-xl border border-surface-200">
                <span className="font-bold text-surface-800">Primary Address: </span>
                <span>
                  {formValues.addressLine1}, {formValues.city}, {formValues.state} - {formValues.pincode}
                </span>
              </div>
            )}

            {(formValues.guardianName || formValues.guardianPhone) && (
              <div className="p-3 bg-surface-50 rounded-xl border border-surface-200">
                <span className="font-bold text-surface-800">Guardian Contact: </span>
                <span>
                  {formValues.guardianName} ({formValues.guardianRelationship}) • {formValues.guardianPhone}
                </span>
              </div>
            )}
          </div>
        )}

        {/* ─── Navigation & Submit Buttons ──────────────────────────── */}
        <div className="flex items-center justify-between pt-4 border-t border-surface-100">
          {mode === 'full' && currentStep > 1 ? (
            <button
              type="button"
              onClick={handlePrev}
              className="px-4 py-2 text-xs font-semibold text-surface-700 hover:bg-surface-100 rounded-xl border border-surface-200 transition-colors flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-3">
            {mode === 'quick' ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onSubmit}
                className="px-5 py-2.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Creating Student...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Create Short Record & Open Profile</span>
                  </>
                )}
              </button>
            ) : currentStep < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm transition-all flex items-center gap-1.5"
              >
                <span>Continue to Step 0{currentStep + 1}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onSubmit}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Submitting Enrollment...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm & Onboard Student</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};