import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { studentsApi } from '../../api/students.api';
import { branchesApi } from '../../api/branches.api';
import { academicsApi } from '../../api/academics.api';
import { feesApi } from '../../api/fees.api';
import { OfficialFeeReceiptModal } from '../../components/fees/OfficialFeeReceiptModal';
import { formatCurrency } from '../../utils/formatters';
import {
  Student,
  StudentStatus,
  StudentAddress,
  StudentGuardian,
  StudentAcademicHistory,
  StudentDocument,
  StudentNote,
  StudentBranchTransfer,
  Branch,
  University,
  College,
  Course,
  AcademicSession,
} from '../../types/models.types';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { formatDate, formatDateTime } from '../../utils/formatters';
import {
  ArrowLeft,
  Mail,
  Phone,
  Building,
  GraduationCap,
  Calendar,
  FileText,
  MapPin,
  Users,
  GitBranch,
  Plus,
  CheckCircle,
  FileCheck2,
  Download,
  AlertCircle,
  Clock,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Edit,
  UserCheck,
  XCircle,
  BookOpen,
  CreditCard,
  DollarSign,
  Receipt,
  Printer,
  History,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';

// Backend state machine transitions
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  registered: ['active', 'admitted', 'inactive', 'withdrawn'],
  admitted: ['active', 'enrolled', 'registered', 'inactive'],
  enrolled: ['active', 'suspended', 'alumni', 'completed', 'inactive'],
  active: ['suspended', 'inactive', 'completed', 'transferred', 'withdrawn'],
  inactive: ['active', 'registered', 'enrolled'],
  suspended: ['active', 'enrolled', 'inactive'],
  transferred: ['active'],
  completed: [],
  withdrawn: [],
  alumni: [],
};

export const StudentDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [student, setStudent] = useState<Student | null>(null);
  const [activeTab, setActiveTab] = useState<
    'overview' | 'addresses' | 'guardians' | 'academics' | 'documents' | 'history' | 'ledger' | 'transfers' | 'notes'
  >('overview');
  const [isLoading, setIsLoading] = useState(true);

  // Financial Ledger & History State
  const [studentLedger, setStudentLedger] = useState<any>(null);
  const [studentReceipts, setStudentReceipts] = useState<any[]>([]);
  const [selectedReceiptForPrint, setSelectedReceiptForPrint] = useState<any | null>(null);

  // Reference data
  const [branches, setBranches] = useState<Branch[]>([]);
  const [transferHistory, setTransferHistory] = useState<StudentBranchTransfer[]>([]);

  // Modals
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [verifyDocModalOpen, setVerifyDocModalOpen] = useState(false);
  const [selectedDocForVerification, setSelectedDocForVerification] = useState<StudentDocument | null>(null);

  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [guardianModalOpen, setGuardianModalOpen] = useState(false);
  const [academicModalOpen, setAcademicModalOpen] = useState(false);
  const [editInfoModalOpen, setEditInfoModalOpen] = useState(false);

  // Forms
  const { register: regStatus, handleSubmit: handleStatusSubmit } = useForm<{ status: string; reason: string }>();
  const { register: regTransfer, handleSubmit: handleTransferSubmit } = useForm<{ toBranchId: string; reason: string }>();
  const { register: regDoc, handleSubmit: handleDocSubmit, reset: resetDoc, setValue: setDocValue } = useForm<{
    name: string;
    type: string;
    filePath: string;
    mimeType: string;
    size: number;
  }>();
  const { register: regVerify, handleSubmit: handleVerifySubmit, reset: resetVerify } = useForm<{
    status: 'verified' | 'rejected';
    rejectionReason?: string;
  }>();

  const { register: regAddress, handleSubmit: handleAddressSubmit, reset: resetAddress } = useForm<{
    type: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    isPrimary?: boolean;
  }>();

  const { register: regGuardian, handleSubmit: handleGuardianSubmit, reset: resetGuardian } = useForm<{
    name: string;
    relationship: string;
    phone: string;
    alternatePhone?: string;
    email?: string;
    occupation?: string;
    annualIncome?: string;
    isEmergencyContact?: boolean;
    isPrimary?: boolean;
  }>();

  const { register: regAcademic, handleSubmit: handleAcademicSubmit, reset: resetAcademic } = useForm<{
    level: string;
    institution: string;
    boardOrUniversity: string;
    streamOrMajor?: string;
    yearOfPassing: number;
    percentageOrCgpa: string;
    rollNumber?: string;
  }>();

  const { register: regEditInfo, handleSubmit: handleEditInfoSubmit, reset: resetEditInfo } = useForm<{
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    alternatePhone?: string;
    dateOfBirth?: string;
    bloodGroup?: string;
    category?: string;
  }>();

  // Note form state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteCategory, setNoteCategory] = useState('general');
  const [isSavingNote, setIsSavingNote] = useState(false);

  const fetchStudent = async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await studentsApi.getById(id);
      setStudent(data);

      resetEditInfo({
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email || '',
        phone: data.phone,
        alternatePhone: data.alternatePhone || '',
        dateOfBirth: data.dateOfBirth ? data.dateOfBirth.split('T')[0] : '',
        bloodGroup: data.bloodGroup || 'O+',
        category: data.category || 'General',
      });
    } catch (err) {
      console.error('Failed to fetch student:', err);
      toast.error('Student not found or access denied');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTransferHistory = async () => {
    if (!id) return;
    try {
      const history = await studentsApi.getTransferHistory(id);
      setTransferHistory(history);
    } catch (err) {
      console.warn('Could not load transfer history:', err);
    }
  };

  useEffect(() => {
    fetchStudent();
    fetchTransferHistory();
    branchesApi.getAll({ limit: 100, isActive: true }).then((res) => setBranches(res.items)).catch(console.error);
    if (id) {
      feesApi.getStudentLedger(id).then(setStudentLedger).catch(() => {});
      feesApi.getReceipts({ studentId: id }).then((res) => setStudentReceipts(res.items || [])).catch(() => {});
    }
  }, [id]);

  /* ─── Status Update ────────────────────────────────────────── */
  const onStatusChange = async (data: { status: string; reason: string }) => {
    if (!id) return;
    try {
      await studentsApi.updateStatus(id, data.status, data.reason);
      toast.success(`Status updated to ${data.status}`);
      setStatusModalOpen(false);
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  /* ─── Branch Transfer ──────────────────────────────────────── */
  const onTransferBranch = async (data: { toBranchId: string; reason: string }) => {
    if (!id) return;
    try {
      await studentsApi.transferBranch(id, data.toBranchId, data.reason);
      toast.success('Student branch transferred successfully');
      setTransferModalOpen(false);
      fetchStudent();
      fetchTransferHistory();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  /* ─── Edit Core Information ────────────────────────────────── */
  const onUpdateCoreInfo = async (data: any) => {
    if (!id) return;
    try {
      await studentsApi.update(id, {
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email: data.email?.trim() || null,
        phone: data.phone.trim(),
        alternatePhone: data.alternatePhone?.trim() || null,
        dateOfBirth: data.dateOfBirth || null,
        bloodGroup: data.bloodGroup || null,
        category: data.category || null,
      });
      toast.success('Personal details updated successfully');
      setEditInfoModalOpen(false);
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  /* ─── Document Management ──────────────────────────────────── */
  const onUploadDocument = async (data: any) => {
    if (!id) return;
    try {
      await studentsApi.createDocument(id, {
        name: data.name.trim(),
        type: data.type,
        filePath: data.filePath.trim(),
        mimeType: data.mimeType || 'application/pdf',
        size: Number(data.size || 1024),
      });
      toast.success('Document record created successfully');
      setDocModalOpen(false);
      resetDoc();
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onOpenVerifyDoc = (doc: StudentDocument) => {
    setSelectedDocForVerification(doc);
    resetVerify({ status: 'verified', rejectionReason: '' });
    setVerifyDocModalOpen(true);
  };

  const onExecuteVerifyDoc = async (data: { status: 'verified' | 'rejected'; rejectionReason?: string }) => {
    if (!id || !selectedDocForVerification) return;
    try {
      await studentsApi.verifyDocument(id, selectedDocForVerification.id, {
        status: data.status,
        rejectionReason: data.status === 'rejected' ? data.rejectionReason : undefined,
      });
      toast.success(
        data.status === 'verified'
          ? 'Document verified successfully'
          : 'Document rejected with remarks'
      );
      setVerifyDocModalOpen(false);
      setSelectedDocForVerification(null);
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onDeleteDoc = async (docId: string) => {
    if (!id || !window.confirm('Are you sure you want to delete this document?')) return;
    try {
      await studentsApi.deleteDocument(id, docId);
      toast.success('Document deleted');
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  /* ─── Address Management ───────────────────────────────────── */
  const onAddAddress = async (data: any) => {
    if (!id) return;
    try {
      await studentsApi.createAddress(id, {
        type: data.type.toLowerCase(),
        addressLine1: data.addressLine1.trim(),
        addressLine2: data.addressLine2?.trim() || null,
        city: data.city.trim(),
        state: data.state.trim(),
        country: data.country.trim() || 'India',
        pincode: data.pincode.trim(),
        isPrimary: Boolean(data.isPrimary),
      });
      toast.success('Address added successfully');
      setAddressModalOpen(false);
      resetAddress();
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onDeleteAddress = async (addressId: string) => {
    if (!id || !window.confirm('Delete this address record?')) return;
    try {
      await studentsApi.deleteAddress(id, addressId);
      toast.success('Address deleted');
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  /* ─── Guardian Management ──────────────────────────────────── */
  const onAddGuardian = async (data: any) => {
    if (!id) return;
    try {
      await studentsApi.createGuardian(id, {
        name: data.name.trim(),
        relationship: data.relationship.toLowerCase(),
        phone: data.phone.trim(),
        alternatePhone: data.alternatePhone?.trim() || null,
        email: data.email?.trim() || null,
        occupation: data.occupation?.trim() || null,
        annualIncome: data.annualIncome?.trim() || null,
        isPrimary: Boolean(data.isPrimary),
        isEmergencyContact: Boolean(data.isEmergencyContact),
      });
      toast.success('Guardian contact added');
      setGuardianModalOpen(false);
      resetGuardian();
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onDeleteGuardian = async (guardianId: string) => {
    if (!id || !window.confirm('Delete this guardian record?')) return;
    try {
      await studentsApi.deleteGuardian(id, guardianId);
      toast.success('Guardian removed');
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  /* ─── Academic History Management ──────────────────────────── */
  const onAddAcademicRecord = async (data: any) => {
    if (!id) return;
    try {
      await studentsApi.createAcademicHistory(id, {
        level: data.level,
        institution: data.institution.trim(),
        boardOrUniversity: data.boardOrUniversity.trim(),
        streamOrMajor: data.streamOrMajor?.trim() || null,
        yearOfPassing: Number(data.yearOfPassing),
        percentageOrCgpa: String(data.percentageOrCgpa),
        rollNumber: data.rollNumber?.trim() || null,
      });
      toast.success('Academic history record added');
      setAcademicModalOpen(false);
      resetAcademic();
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  const onDeleteAcademicHistory = async (historyId: string) => {
    if (!id || !window.confirm('Delete this academic record?')) return;
    try {
      await studentsApi.deleteAcademicHistory(id, historyId);
      toast.success('Academic record removed');
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  /* ─── Note / Timeline Management ───────────────────────────── */
  const onAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !noteContent.trim()) return;
    setIsSavingNote(true);
    try {
      await studentsApi.createNote(id, {
        content: noteContent.trim(),
        title: noteTitle.trim() || undefined,
        category: noteCategory,
        isPrivate: false,
      });
      toast.success('Internal counseling note added');
      setNoteTitle('');
      setNoteContent('');
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    } finally {
      setIsSavingNote(false);
    }
  };

  const onDeleteNote = async (noteId: string) => {
    if (!id || !window.confirm('Delete this internal note?')) return;
    try {
      await studentsApi.deleteNote(id, noteId);
      toast.success('Note removed');
      fetchStudent();
    } catch (err) {
      toast.error(extractApiError(err));
    }
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center text-sm text-surface-400 flex flex-col items-center justify-center gap-2">
        <div className="w-8 h-8 border-2 border-brandBlue border-t-transparent rounded-full animate-spin" />
        <span>Loading structured student profile...</span>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="p-16 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
        <h2 className="text-base font-bold text-surface-900">Student Not Found</h2>
        <p className="text-xs text-surface-500">
          The requested student does not exist or you do not have authorization to view this branch's data.
        </p>
        <Link
          to="/students"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-brandBlue text-white text-xs font-semibold rounded-xl"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Students Directory</span>
        </Link>
      </div>
    );
  }

  const currentStatus = (student.status || 'registered').toLowerCase();
  const allowedNextStatuses = ALLOWED_TRANSITIONS[currentStatus] || [];
  const isShortRecord = (student.addresses || []).length === 0 && (student.guardians || []).length === 0;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* ─── Top Header & Primary Actions ──────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/students"
            className="p-2 rounded-xl bg-white border border-surface-200 text-surface-600 hover:text-brandBlue transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-surface-900">
                {student.firstName} {student.lastName}
              </h1>
              <span className="font-mono text-xs px-2.5 py-0.5 bg-blue-50 text-brandBlue font-bold rounded-md border border-blue-200">
                {student.studentCode}
              </span>
              <StatusBadge status={student.status} />
            </div>
            <p className="text-xs text-surface-500 mt-0.5 flex flex-wrap items-center gap-2">
              <span>
                Admitted: <strong>{formatDate(student.admissionDate || student.registrationDate || student.createdAt)}</strong>
              </span>
              <span>•</span>
              <span>
                Branch: <strong className="text-surface-700">{student.branch?.name}</strong>
              </span>
              {student.admissionBranch && student.admissionBranch.id !== student.branchId && (
                <>
                  <span>•</span>
                  <span>
                    Orig. Admission: <strong className="text-surface-600">{student.admissionBranch.name}</strong>
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setEditInfoModalOpen(true)}
            className="px-3 py-2 bg-white border border-surface-200 hover:bg-surface-50 text-surface-700 text-xs font-semibold rounded-xl transition-all shadow-2xs flex items-center gap-1.5"
          >
            <Edit className="w-3.5 h-3.5 text-surface-500" />
            <span>Edit Info</span>
          </button>

          {allowedNextStatuses.length > 0 && (
            <button
              onClick={() => setStatusModalOpen(true)}
              className="px-3.5 py-2 bg-white border border-surface-200 hover:bg-surface-50 text-surface-700 text-xs font-semibold rounded-xl transition-all shadow-2xs"
            >
              Update Status
            </button>
          )}

          <button
            onClick={() => setTransferModalOpen(true)}
            className="px-3.5 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl transition-all shadow-sm flex items-center gap-1.5"
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Transfer Branch</span>
          </button>
        </div>
      </div>

      {/* ─── Short Student Record Completion Banner ────────────────── */}
      {isShortRecord && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-xs font-bold text-amber-900">Incomplete Profile (Fast-Track Short Admission)</h3>
              <p className="text-xs text-amber-800 mt-0.5">
                This student was admitted with minimal records. Complete the profile by adding residential address,
                parent/guardian contact, and prior academic qualification below.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                setActiveTab('addresses');
                setAddressModalOpen(true);
              }}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-lg shadow-2xs transition-all"
            >
              Add Address
            </button>
            <button
              onClick={() => {
                setActiveTab('guardians');
                setGuardianModalOpen(true);
              }}
              className="px-3 py-1.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold rounded-lg shadow-2xs transition-all"
            >
              Add Guardian
            </button>
          </div>
        </div>
      )}

      {/* ─── Structured Profile Tabs Bar ──────────────────────────── */}
      <div className="flex border-b border-surface-200 gap-6 text-xs font-semibold overflow-x-auto scrollbar-none">
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'academics', label: `Academics (${student.academicHistory?.length || 0})` },
          { key: 'documents', label: `Documents (${student.documents?.length || 0})` },
          { key: 'addresses', label: `Addresses (${student.addresses?.length || 0})` },
          { key: 'guardians', label: `Guardians (${student.guardians?.length || 0})` },
          { key: 'history', label: 'Admission History' },
          { key: 'ledger', label: 'Fee & Payment Ledger' },
          { key: 'transfers', label: `Branch Transfers (${transferHistory.length})` },
          { key: 'notes', label: `Notes (${student.notes?.length || 0})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`pb-3 whitespace-nowrap transition-colors border-b-2 ${
              activeTab === tab.key
                ? 'border-brandBlue text-brandBlue font-bold'
                : 'border-transparent text-surface-500 hover:text-surface-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ─── TAB 1: OVERVIEW ───────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Personal Details */}
          <div className="md:col-span-2 bg-white rounded-2xl border border-surface-200 p-6 space-y-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-surface-100 pb-2">
              <h3 className="text-sm font-bold text-surface-900">Personal & Identity Profile</h3>
              <button
                onClick={() => setEditInfoModalOpen(true)}
                className="text-xs text-brandBlue hover:underline flex items-center gap-1 font-semibold"
              >
                <Edit className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-surface-500">Full Name</span>
                <p className="font-semibold text-surface-800 mt-0.5">
                  {student.firstName} {student.lastName}
                </p>
              </div>
              <div>
                <span className="text-surface-500">Student Code</span>
                <p className="font-mono font-bold text-brandBlue mt-0.5">{student.studentCode}</p>
              </div>
              <div>
                <span className="text-surface-500">Date of Birth</span>
                <p className="font-semibold text-surface-800 mt-0.5">
                  {student.dateOfBirth ? formatDate(student.dateOfBirth) : '—'}
                </p>
              </div>
              <div>
                <span className="text-surface-500">Gender</span>
                <p className="font-semibold text-surface-800 mt-0.5">
                  {student.gender ? student.gender.toUpperCase() : 'Not Specified'}
                </p>
              </div>
              <div>
                <span className="text-surface-500">Blood Group</span>
                <p className="font-semibold text-surface-800 mt-0.5">{student.bloodGroup || '—'}</p>
              </div>
              <div>
                <span className="text-surface-500">Category / Quota</span>
                <p className="font-semibold text-surface-800 mt-0.5">{student.category || 'General'}</p>
              </div>
              <div>
                <span className="text-surface-500">Primary Mobile Phone</span>
                <p className="font-semibold text-surface-800 mt-0.5">{student.phone}</p>
              </div>
              <div>
                <span className="text-surface-500">Alternate Phone</span>
                <p className="font-semibold text-surface-800 mt-0.5">{student.alternatePhone || '—'}</p>
              </div>
              <div>
                <span className="text-surface-500">Email Address</span>
                <p className="font-semibold text-surface-800 mt-0.5 truncate">{student.email || '—'}</p>
              </div>
            </div>
          </div>

          {/* Card 2: Branch & System Scope */}
          <div className="bg-white rounded-2xl border border-surface-200 p-6 space-y-4 shadow-2xs">
            <h3 className="text-sm font-bold text-surface-900 border-b border-surface-100 pb-2">
              Branch & System Metadata
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <span className="text-surface-500">Current Assigned Branch</span>
                <p className="font-bold text-brandBlue mt-0.5">{student.branch?.name}</p>
                <span className="text-[10px] text-surface-400 font-mono">Code: {student.branch?.code}</span>
              </div>
              {student.admissionBranch && (
                <div>
                  <span className="text-surface-500">Original Admission Branch</span>
                  <p className="font-medium text-surface-700 mt-0.5">{student.admissionBranch.name}</p>
                </div>
              )}
              <div className="pt-2 border-t border-surface-100">
                <span className="text-surface-500">Internal Record ID</span>
                <p className="font-mono text-[10px] text-surface-600 truncate">{student.id}</p>
              </div>
              <div>
                <span className="text-surface-500">Linked Portal Account</span>
                <p className="text-surface-700 mt-0.5">
                  {student.user ? (
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      {student.user.email}
                    </span>
                  ) : (
                    <span className="text-surface-400">No linked user login</span>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Card 3: Academic Program Enrollment */}
          <div className="md:col-span-3 bg-white rounded-2xl border border-surface-200 p-6 space-y-4 shadow-2xs">
            <h3 className="text-sm font-bold text-surface-900 border-b border-surface-100 pb-2 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-brandBlue" />
              <span>Academic Program & Enrollment Hierarchy</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-surface-500">Enrolled Course / Program</span>
                <p className="font-bold text-surface-900 mt-0.5">
                  {student.course?.name || 'Unassigned Program'}
                </p>
                {student.course?.code && (
                  <span className="text-[10px] text-surface-400 font-mono">Code: {student.course.code}</span>
                )}
              </div>
              <div>
                <span className="text-surface-500">Academic Session</span>
                <p className="font-semibold text-surface-800 mt-0.5">
                  {student.academicSession?.name || student.academicSession?.year || '—'}
                </p>
              </div>
              <div>
                <span className="text-surface-500">University Affiliation</span>
                <p className="font-semibold text-surface-800 mt-0.5">{student.university?.name || '—'}</p>
                {student.university?.code && (
                  <span className="text-[10px] text-surface-400 font-mono">{student.university.code}</span>
                )}
              </div>
              <div>
                <span className="text-surface-500">College / Center</span>
                <p className="font-semibold text-surface-800 mt-0.5">{student.college?.name || '—'}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: ADDRESSES ──────────────────────────────────────── */}
      {activeTab === 'addresses' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-surface-900">Residential & Correspondence Addresses</h3>
              <p className="text-xs text-surface-500">Manage permanent, correspondence, and local student addresses</p>
            </div>
            <button
              onClick={() => setAddressModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Address</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(student.addresses || []).length === 0 ? (
              <div className="col-span-full p-8 bg-white rounded-2xl border border-surface-200 text-center space-y-2">
                <MapPin className="w-8 h-8 text-surface-300 mx-auto" />
                <p className="text-xs text-surface-500">No addresses registered for this student yet.</p>
                <button
                  onClick={() => setAddressModalOpen(true)}
                  className="text-xs font-bold text-brandBlue hover:underline"
                >
                  + Add Residential Address
                </button>
              </div>
            ) : (
              student.addresses?.map((addr) => (
                <div key={addr.id} className="p-5 bg-white rounded-2xl border border-surface-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-blue-50 text-brandBlue border border-blue-200">
                        {addr.type}
                      </span>
                      {addr.isPrimary && (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Primary
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => onDeleteAddress(addr.id)}
                      className="p-1 text-surface-400 hover:text-rose-600 rounded transition-colors"
                      title="Delete Address"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="text-xs text-surface-800 space-y-1">
                    <p className="font-semibold">{addr.addressLine1}</p>
                    {addr.addressLine2 && <p className="text-surface-600">{addr.addressLine2}</p>}
                    <p className="text-surface-600">
                      {addr.city}, {addr.state} - {addr.pincode}
                    </p>
                    <p className="text-[11px] text-surface-400">{addr.country}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 3: GUARDIANS ──────────────────────────────────────── */}
      {activeTab === 'guardians' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-surface-900">Parent & Guardian Contacts</h3>
              <p className="text-xs text-surface-500">Manage legal guardians, parental details, and emergency contacts</p>
            </div>
            <button
              onClick={() => setGuardianModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Guardian</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(student.guardians || []).length === 0 ? (
              <div className="col-span-full p-8 bg-white rounded-2xl border border-surface-200 text-center space-y-2">
                <Users className="w-8 h-8 text-surface-300 mx-auto" />
                <p className="text-xs text-surface-500">No guardian details recorded yet.</p>
                <button
                  onClick={() => setGuardianModalOpen(true)}
                  className="text-xs font-bold text-brandBlue hover:underline"
                >
                  + Add Guardian Contact
                </button>
              </div>
            ) : (
              student.guardians?.map((g) => (
                <div key={g.id} className="p-5 bg-white rounded-2xl border border-surface-200 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-surface-900">{g.name}</h4>
                      <span className="text-[11px] text-brandBlue font-semibold uppercase">
                        {g.relationship || g.relation}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {g.isEmergencyContact && (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-amber-50 text-amber-700 border border-amber-200">
                          Emergency Contact
                        </span>
                      )}
                      <button
                        onClick={() => onDeleteGuardian(g.id)}
                        className="p-1 text-surface-400 hover:text-rose-600 rounded transition-colors"
                        title="Delete Guardian"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="text-xs space-y-1 text-surface-700">
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-surface-400" />
                      <span>{g.phone}</span>
                      {g.alternatePhone && <span className="text-surface-400">/ {g.alternatePhone}</span>}
                    </p>
                    {g.email && (
                      <p className="flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-surface-400" />
                        <span>{g.email}</span>
                      </p>
                    )}
                    {g.occupation && (
                      <p className="text-[11px] text-surface-500">
                        Occupation: <strong>{g.occupation}</strong>
                        {g.annualIncome && ` • Income: ${g.annualIncome}`}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 4: ACADEMICS ──────────────────────────────────────── */}
      {activeTab === 'academics' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-surface-900">Prior Academic History & Credentials</h3>
              <p className="text-xs text-surface-500">Records of 10th, 12th, diplomas, and undergraduate qualifications</p>
            </div>
            <button
              onClick={() => setAcademicModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Qualification</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-surface-200 overflow-hidden shadow-2xs">
            {(student.academicHistory || []).length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <GraduationCap className="w-8 h-8 text-surface-300 mx-auto" />
                <p className="text-xs text-surface-500">No prior qualifications recorded yet.</p>
                <button
                  onClick={() => setAcademicModalOpen(true)}
                  className="text-xs font-bold text-brandBlue hover:underline"
                >
                  + Add Prior Qualification
                </button>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-50 border-b border-surface-200 text-surface-500 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Qualification Level</th>
                    <th className="px-4 py-3">Institution</th>
                    <th className="px-4 py-3">Board / University</th>
                    <th className="px-4 py-3">Stream</th>
                    <th className="px-4 py-3">Passing Year</th>
                    <th className="px-4 py-3">Score / CGPA</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 text-surface-800">
                  {student.academicHistory?.map((item) => (
                    <tr key={item.id} className="hover:bg-surface-50/50">
                      <td className="px-4 py-3 font-semibold text-brandBlue">
                        {item.level || item.qualification}
                      </td>
                      <td className="px-4 py-3">{item.institution || item.institutionName}</td>
                      <td className="px-4 py-3">{item.boardOrUniversity || item.boardUniversity}</td>
                      <td className="px-4 py-3 text-surface-500">{item.streamOrMajor || '—'}</td>
                      <td className="px-4 py-3 font-mono">{item.yearOfPassing || item.passingYear}</td>
                      <td className="px-4 py-3 font-semibold text-emerald-700">{item.percentageOrCgpa}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => onDeleteAcademicHistory(item.id)}
                          className="p-1 text-surface-400 hover:text-rose-600 rounded transition-colors"
                          title="Delete Record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 5: DOCUMENTS ──────────────────────────────────────── */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-surface-900">Student Uploaded Documents</h3>
              <p className="text-xs text-surface-500">Verified identity proofs, marksheet certificates, and admission forms</p>
            </div>
            <button
              onClick={() => setDocModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Upload Document</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {(student.documents || []).length === 0 ? (
              <div className="p-8 bg-white rounded-2xl border border-surface-200 col-span-full text-center space-y-2">
                <FileText className="w-8 h-8 text-surface-300 mx-auto" />
                <p className="text-xs text-surface-500">No documents uploaded for this student.</p>
                <button
                  onClick={() => setDocModalOpen(true)}
                  className="text-xs font-bold text-brandBlue hover:underline"
                >
                  + Upload First Document
                </button>
              </div>
            ) : (
              student.documents?.map((doc) => {
                const isVerified = doc.status === 'verified';
                const isRejected = doc.status === 'rejected';

                return (
                  <div
                    key={doc.id}
                    className="p-4 bg-white rounded-2xl border border-surface-200 shadow-2xs space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-5 h-5 text-brandBlue shrink-0" />
                          <div className="truncate">
                            <h4 className="text-xs font-bold text-surface-900 truncate">
                              {doc.name || doc.title}
                            </h4>
                            <span className="text-[10px] text-surface-400 uppercase font-mono">
                              {doc.type}
                            </span>
                          </div>
                        </div>
                        <StatusBadge status={doc.status} />
                      </div>

                      {doc.rejectionReason && (
                        <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-[11px] text-rose-700">
                          <strong>Rejection: </strong>
                          {doc.rejectionReason}
                        </div>
                      )}

                      {isVerified && doc.verifiedBy && (
                        <div className="text-[10px] text-emerald-700 flex items-center gap-1 font-medium">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>
                            Verified by {doc.verifiedBy.firstName} {doc.verifiedBy.lastName}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-surface-100 flex items-center justify-between text-xs">
                      <span className="text-[10px] text-surface-400">
                        {formatDate(doc.uploadedAt || doc.createdAt)}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => onOpenVerifyDoc(doc)}
                          className="px-2 py-1 bg-surface-100 hover:bg-surface-200 text-surface-700 text-[10px] font-bold rounded flex items-center gap-1"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          <span>Review</span>
                        </button>
                        <a
                          href={`/api/v1/students/${student.id}/documents/${doc.id}/download`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 text-surface-500 hover:text-brandBlue"
                          title="Download Document"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => onDeleteDoc(doc.id)}
                          className="p-1 text-surface-400 hover:text-rose-600 rounded"
                          title="Delete Document"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 6: BRANCH TRANSFERS ──────────────────────────────── */}
      {activeTab === 'transfers' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-surface-900">Branch Assignment & Transfer History</h3>
              <p className="text-xs text-surface-500">Audit trail of cross-branch movements and administrative approvals</p>
            </div>
            <button
              onClick={() => setTransferModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-2xs"
            >
              <GitBranch className="w-3.5 h-3.5" />
              <span>Initiate Branch Transfer</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-surface-200 overflow-hidden shadow-2xs">
            {transferHistory.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <GitBranch className="w-8 h-8 text-surface-300 mx-auto" />
                <p className="text-xs text-surface-500">No branch transfers recorded for this student.</p>
                <p className="text-[11px] text-surface-400">
                  Student is currently assigned to <strong>{student.branch?.name}</strong>.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-50 border-b border-surface-200 text-surface-500 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Transfer Date</th>
                    <th className="px-4 py-3">From Branch</th>
                    <th className="px-4 py-3">To Branch</th>
                    <th className="px-4 py-3">Authorized By</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100 text-surface-800">
                  {transferHistory.map((t) => (
                    <tr key={t.id} className="hover:bg-surface-50/50">
                      <td className="px-4 py-3 font-mono text-[11px]">{formatDateTime(t.transferredAt || t.createdAt)}</td>
                      <td className="px-4 py-3 font-semibold text-surface-700">{t.fromBranch?.name || t.fromBranchId}</td>
                      <td className="px-4 py-3 font-semibold text-brandBlue">{t.toBranch?.name || t.toBranchId}</td>
                      <td className="px-4 py-3">
                        {t.transferredBy
                          ? `${t.transferredBy.firstName} ${t.transferredBy.lastName}`
                          : t.approvedBy || 'Staff'}
                      </td>
                      <td className="px-4 py-3 text-surface-600 max-w-xs">{t.reason}</td>
                      <td className="px-4 py-3 text-right">
                        <StatusBadge status={t.status || 'COMPLETED'} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 7: TIMELINE & NOTES ──────────────────────────────── */}
      {activeTab === 'notes' && (
        <div className="space-y-5 max-w-3xl">
          {/* Add Note Form */}
          <form onSubmit={onAddNote} className="bg-white p-5 rounded-2xl border border-surface-200 shadow-2xs space-y-3">
            <h4 className="text-xs font-bold text-surface-900 uppercase tracking-wider">
              Add Counselor / Audit Note
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note Title (Optional)"
                className="px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-1 focus:ring-brandBlue focus:outline-none"
              />
              <select
                value={noteCategory}
                onChange={(e) => setNoteCategory(e.target.value)}
                className="px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-1 focus:ring-brandBlue focus:outline-none"
              >
                <option value="general">General Note</option>
                <option value="counseling">Counseling & Guidance</option>
                <option value="academic">Academic Performance</option>
                <option value="fee">Fee & Payment Query</option>
                <option value="disciplinary">Disciplinary / Follow-up</option>
              </select>
            </div>
            <textarea
              rows={3}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Record candidate progress, counseling remarks, or administrative notes..."
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-1 focus:ring-brandBlue focus:outline-none"
              required
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingNote || !noteContent.trim()}
                className="px-4 py-2 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl shadow-sm disabled:opacity-50 transition-all"
              >
                {isSavingNote ? 'Saving...' : 'Post Timeline Note'}
              </button>
            </div>
          </form>

          {/* Timeline Feed */}
          <div className="space-y-3">
            {(student.notes || []).length === 0 ? (
              <div className="p-8 bg-white rounded-2xl border border-surface-200 text-center text-xs text-surface-400">
                No timeline notes recorded yet.
              </div>
            ) : (
              student.notes?.map((n) => (
                <div
                  key={n.id}
                  className="p-4 bg-white rounded-2xl border border-surface-200 shadow-2xs space-y-2 relative"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-brandBlue uppercase">
                        {n.category || 'General'}
                      </span>
                      {n.title && <h5 className="text-xs font-bold text-surface-900">{n.title}</h5>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-surface-400">{formatDateTime(n.createdAt)}</span>
                      <button
                        onClick={() => onDeleteNote(n.id)}
                        className="text-surface-400 hover:text-rose-600 p-0.5"
                        title="Delete Note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-surface-800 leading-relaxed whitespace-pre-wrap">
                    {n.content || n.note}
                  </p>
                  {n.author && (
                    <span className="block text-[10px] text-surface-400">
                      Author: {n.author.firstName} {n.author.lastName}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 6: ADMISSION HISTORY ─────────────────────────────── */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-surface-200 p-6 space-y-6 shadow-2xs">
          <div>
            <h3 className="text-sm font-bold text-surface-900">Student Admission & Enrollment Lifecycle</h3>
            <p className="text-xs text-surface-500">Chronological audit trail of admission, milestones, and status progressions</p>
          </div>

          <div className="relative pl-6 space-y-8 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-surface-200">
            {/* Step 1: Admission Confirmation */}
            <div className="relative flex items-start gap-4">
              <div className="absolute -left-6 top-0 w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center border-2 border-emerald-500 shadow-2xs">
                <CheckCircle className="w-3.5 h-3.5" />
              </div>
              <div className="p-4 rounded-xl border border-surface-200 bg-surface-50/60 flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-surface-900">Official Admission Registered</span>
                  <span className="text-[10px] text-surface-400 font-mono">{formatDateTime(student.createdAt)}</span>
                </div>
                <p className="text-xs text-surface-600">
                  Enrolled into <strong className="text-surface-900">{student.course?.name || 'Program'}</strong> for academic session <strong className="text-surface-900">{student.academicSession?.name || 'Current'}</strong> at <strong className="text-surface-900">{student.branch?.name}</strong>.
                </p>
                <div className="pt-1 flex gap-2 text-[10px] text-surface-500">
                  <span className="px-2 py-0.5 bg-surface-200 rounded font-mono font-bold">Code: {student.studentCode}</span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-bold uppercase">{student.status}</span>
                </div>
              </div>
            </div>

            {/* Step 2: Document Verification */}
            <div className="relative flex items-start gap-4">
              <div className="absolute -left-6 top-0 w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center border-2 border-blue-500 shadow-2xs">
                <FileCheck2 className="w-3.5 h-3.5" />
              </div>
              <div className="p-4 rounded-xl border border-surface-200 bg-surface-50/60 flex-1 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-surface-900">Document Locker Registration</span>
                  <span className="text-[10px] text-surface-500 font-semibold">{student.documents?.length || 0} Files Recorded</span>
                </div>
                <p className="text-xs text-surface-600">
                  Mandatory identity certificates and past academic marksheets registered into verification repository.
                </p>
              </div>
            </div>

            {/* Step 3: Fee Receipts Milestones */}
            {(studentReceipts || []).map((rcpt: any, idx: number) => (
              <div key={rcpt.id || idx} className="relative flex items-start gap-4">
                <div className="absolute -left-6 top-0 w-6 h-6 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center border-2 border-amber-500 shadow-2xs">
                  <Receipt className="w-3.5 h-3.5" />
                </div>
                <div className="p-4 rounded-xl border border-surface-200 bg-amber-50/30 flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-950">Tuition Fee Receipt #{rcpt.receiptNo}</span>
                    <span className="text-[10px] text-surface-400 font-mono">{formatDate(rcpt.receiptDate || rcpt.createdAt)}</span>
                  </div>
                  <p className="text-xs text-surface-700">
                    Remittance of <strong className="text-emerald-700">{formatCurrency(rcpt.amount)}</strong> settled via {rcpt.method || 'Online/POS'}. Official university receipt dispatched.
                  </p>
                </div>
              </div>
            ))}

            {/* Step 4: Branch Transfers (If any) */}
            {transferHistory.map((tr) => (
              <div key={tr.id} className="relative flex items-start gap-4">
                <div className="absolute -left-6 top-0 w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center border-2 border-purple-500 shadow-2xs">
                  <GitBranch className="w-3.5 h-3.5" />
                </div>
                <div className="p-4 rounded-xl border border-surface-200 bg-purple-50/30 flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-950">Branch Transfer Executed</span>
                    <span className="text-[10px] text-surface-400 font-mono">{formatDate(tr.createdAt)}</span>
                  </div>
                  <p className="text-xs text-surface-700">
                    Transferred from <strong>{tr.fromBranch?.name}</strong> to <strong>{tr.toBranch?.name}</strong>. Reason: {tr.reason}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── TAB 7: FEE & PAYMENT LEDGER ───────────────────────────── */}
      {activeTab === 'ledger' && (
        <div className="space-y-6">
          {/* Summary Financial Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-2xs">
              <span className="text-[11px] font-bold text-surface-500 uppercase">Gross Assigned Fee</span>
              <p className="text-xl font-black text-surface-900 mt-1">
                {(() => {
                  const grossFee = Number(
                    studentLedger?.grossAmount ??
                    studentLedger?.totalAllocated ??
                    studentLedger?.summary?.totalPayable ??
                    studentLedger?.summary?.grossFee ??
                    localStorage.getItem(`vats_student_fee_amount_${student.id}`) ??
                    (student.course as any)?.fees ??
                    0
                  );
                  return formatCurrency(grossFee);
                })()}
              </p>
              <span className="text-[10px] text-surface-400">Total course package</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-2xs">
              <span className="text-[11px] font-bold text-blue-600 uppercase">Scholarship / Waiver</span>
              <p className="text-xl font-black text-blue-700 mt-1">
                {studentLedger?.discountAmount ? formatCurrency(studentLedger.discountAmount) : '₹0.00'}
              </p>
              <span className="text-[10px] text-blue-500">Credit reduction applied</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-2xs">
              <span className="text-[11px] font-bold text-emerald-600 uppercase">Total Collected</span>
              <p className="text-xl font-black text-emerald-700 mt-1">
                {studentLedger?.paidAmount ? formatCurrency(studentLedger.paidAmount) : formatCurrency(studentReceipts.reduce((s, r) => s + Number(r.amount || 0), 0))}
              </p>
              <span className="text-[10px] text-emerald-600">Settled via POS / Bank</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-surface-200 shadow-2xs">
              <span className="text-[11px] font-bold text-rose-600 uppercase">Outstanding Balance</span>
              <p className="text-xl font-black text-rose-700 mt-1">
                {(() => {
                  const grossFee = Number(
                    studentLedger?.grossAmount ??
                    studentLedger?.totalAllocated ??
                    studentLedger?.summary?.totalPayable ??
                    studentLedger?.summary?.grossFee ??
                    localStorage.getItem(`vats_student_fee_amount_${student.id}`) ??
                    (student.course as any)?.fees ??
                    0
                  );
                  const collected = Number(
                    studentLedger?.totalPaid ??
                    studentLedger?.summary?.totalPaid ??
                    studentReceipts.reduce((s, r) => s + Number(r.amount || 0), 0)
                  );
                  const outstanding = Number(
                    studentLedger?.outstandingAmount ??
                    studentLedger?.totalBalance ??
                    studentLedger?.summary?.balanceDue ??
                    Math.max(0, grossFee - collected)
                  );
                  return formatCurrency(outstanding);
                })()}
              </p>
              <span className="text-[10px] text-rose-500 font-semibold">Net remaining due</span>
            </div>
          </div>

          {/* Official Receipts Archive Table */}
          <div className="bg-white rounded-2xl border border-surface-200 overflow-hidden shadow-2xs">
            <div className="p-5 border-b border-surface-100 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-surface-900">Official University Fee Receipts</h3>
                  {(() => {
                    const plan = localStorage.getItem(`vats_student_installment_plan_${student.id}`);
                    if (!plan) return null;
                    const label =
                      plan === '2_INST' ? '2 Installments' :
                      plan === '3_INST' ? '3 Installments' :
                      plan === '6_MONTHLY' ? '6 Monthly Installments' : 'Full Payment (1x)';
                    return (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-brandBlue border border-blue-200 rounded-md">
                        Plan: {label}
                      </span>
                    );
                  })()}
                </div>
                <p className="text-xs text-surface-500">Archive of issued payments with university seal and authorization signatures</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    let inst: any = {};
                    try {
                      const raw = (student.branchId && localStorage.getItem(`vats_institution_settings_${student.branchId}`)) || localStorage.getItem('vats_institution_settings');
                      if (raw) inst = JSON.parse(raw);
                    } catch {}
                    const instName = inst.institutionName || 'Vats Academy';
                    const logo = inst.logoUrl && inst.logoUrl.startsWith('data:') ? `<img src="${inst.logoUrl}" style="height:28px;object-fit:contain;" />` : '';
                    const sig = inst.signatureUrl && inst.signatureUrl.startsWith('data:') ? `<img src="${inst.signatureUrl}" style="height:24px;object-fit:contain;" />` : '';
                    const win = window.open('', '_blank', 'width=480,height=360');
                    if (!win) return;
                    win.document.write(`<!DOCTYPE html><html><head><title>Student ID Card - ${student.studentCode}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; display:flex; justify-content:center; align-items:center; min-height:100vh; margin:0; background:#f8fafc; }
  .card { width:340px; border:2px solid #0B2545; border-radius:12px; overflow:hidden; background:#fff; box-shadow:0 4px 12px rgba(0,0,0,0.08); }
  .hdr { background:#0B2545; color:#fff; padding:10px 14px; display:flex; align-items:center; gap:10px; }
  .hdr h2 { margin:0; font-size:14px; font-weight:800; }
  .hdr p { margin:0; font-size:9px; opacity:0.85; }
  .body { padding:14px; font-size:11px; color:#1e293b; }
  .name { font-size:15px; font-weight:800; color:#0B2545; margin-bottom:2px; }
  .code { display:inline-block; background:#e0f2fe; color:#0369a1; font-weight:700; font-size:10px; padding:2px 8px; border-radius:4px; margin-bottom:10px; }
  .row { display:flex; justify-content:space-between; margin-bottom:4px; border-bottom:1px dashed #e2e8f0; padding-bottom:3px; }
  .lbl { color:#64748b; font-weight:600; }
  .ftr { background:#f1f5f9; padding:8px 14px; display:flex; justify-content:space-between; align-items:flex-end; font-size:9px; color:#475569; }
</style></head><body>
  <div class="card">
    <div class="hdr">${logo}<div><h2>${instName}</h2><p>${inst.tagline || 'Student Identity Card'}</p></div></div>
    <div class="body">
      <div class="name">${student.firstName} ${student.lastName || ''}</div>
      <div class="code">${student.studentCode}</div>
      <div class="row"><span class="lbl">Course</span><span>${student.course?.name || '—'}</span></div>
      <div class="row"><span class="lbl">Branch</span><span>${student.branch?.name || '—'}</span></div>
      <div class="row"><span class="lbl">Mobile</span><span>${student.phone || '—'}</span></div>
    </div>
    <div class="ftr"><span>${inst.phone || ''}</span><div style="text-align:right">${sig}<div>${inst.signatureLabel || 'Authorized Signatory'}</div></div></div>
  </div>
  <script>setTimeout(function(){ window.focus(); window.print(); }, 250);</script>
</body></html>`);
                    win.document.close();
                  }}
                  className="px-3.5 py-1.5 bg-surface-100 hover:bg-surface-200 text-surface-800 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                >
                  Print ID Card
                </button>
                <Link
                  to={`/fees/payments?studentId=${student.id}`}
                  className="px-3.5 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5"
                >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Collect POS Payment</span>
              </Link>
              </div>
            </div>

            {studentReceipts.length === 0 ? (
              <div className="p-8 text-center text-xs text-surface-400">
                No fee receipts generated yet. Use the Fee POS to collect tuition installments.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-surface-50 border-b border-surface-200 text-surface-500 font-bold uppercase tracking-wider">
                      <th className="p-3.5">Receipt #</th>
                      <th className="p-3.5">Payment Date</th>
                      <th className="p-3.5">Method</th>
                      <th className="p-3.5">Transaction ID</th>
                      <th className="p-3.5">Amount Paid</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">A4 Document</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-100 text-surface-800">
                    {studentReceipts.map((rcpt: any) => (
                      <tr key={rcpt.id} className="hover:bg-surface-50/70 transition-colors">
                        <td className="p-3.5 font-mono font-bold text-brandBlue">{rcpt.receiptNo}</td>
                        <td className="p-3.5">{formatDate(rcpt.receiptDate || rcpt.createdAt)}</td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 bg-surface-100 rounded text-[11px] font-semibold">
                            {rcpt.method || rcpt.payment?.method || 'ONLINE'}
                          </span>
                        </td>
                        <td className="p-3.5 font-mono text-[11px] text-surface-500">
                          {rcpt.payment?.transactionRef || rcpt.transactionRef || '—'}
                        </td>
                        <td className="p-3.5 font-bold font-mono text-emerald-700">{formatCurrency(rcpt.amount)}</td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            CONFIRMED
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            onClick={() => setSelectedReceiptForPrint({
                              ...rcpt,
                              student,
                              course: student.course,
                              branch: student.branch,
                            })}
                            className="px-3 py-1 bg-surface-100 hover:bg-brandBlue hover:text-white rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print A4</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── MODAL 1: UPDATE STATUS ────────────────────────────────── */}
      <Modal isOpen={statusModalOpen} onClose={() => setStatusModalOpen(false)} title="Update Student Status">
        <form onSubmit={handleStatusSubmit(onStatusChange)} className="space-y-4">
          <div className="p-3 bg-surface-50 border border-surface-200 rounded-xl text-xs space-y-1">
            <span className="text-surface-500">Current Status:</span>
            <div className="font-bold text-surface-900 flex items-center gap-2">
              <StatusBadge status={student.status} />
              <span className="text-surface-400">→ Transitioning to new state</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              New Allowed Status <span className="text-rose-500">*</span>
            </label>
            <select
              {...regStatus('status', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none font-semibold capitalize"
            >
              <option value="">Select Target Status</option>
              {allowedNextStatuses.map((st) => (
                <option key={st} value={st}>
                  {st.toUpperCase()}
                </option>
              ))}
            </select>
            <span className="text-[10px] text-surface-400 block mt-1">
              Only backend-permitted state transitions are displayed.
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              Status Change Reason / Audit Note <span className="text-rose-500">*</span>
            </label>
            <textarea
              {...regStatus('reason', { required: true })}
              rows={3}
              placeholder="Explain why this student status is being modified..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStatusModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-xs"
            >
              Confirm Status Transition
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── MODAL 2: BRANCH TRANSFER ──────────────────────────────── */}
      <Modal isOpen={transferModalOpen} onClose={() => setTransferModalOpen(false)} title="Execute Branch Transfer">
        <form onSubmit={handleTransferSubmit(onTransferBranch)} className="space-y-4">
          <div className="p-3 bg-surface-50 border border-surface-200 rounded-xl text-xs space-y-1">
            <span className="text-surface-500">Current Assigned Branch:</span>
            <p className="font-bold text-surface-900">{student.branch?.name} ({student.branch?.code})</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              Destination Branch <span className="text-rose-500">*</span>
            </label>
            <select
              {...regTransfer('toBranchId', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              required
            >
              <option value="">Select Destination Branch</option>
              {branches
                .filter((b) => b.id !== student.branchId)
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              Reason for Branch Transfer <span className="text-rose-500">*</span>
            </label>
            <textarea
              {...regTransfer('reason', { required: true })}
              rows={3}
              placeholder="e.g. Relocation, student request, regional re-assignment..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTransferModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-xs"
            >
              Execute Transfer
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── MODAL 3: UPLOAD DOCUMENT ──────────────────────────────── */}
      <Modal isOpen={docModalOpen} onClose={() => setDocModalOpen(false)} title="Register Student Document">
        <form onSubmit={handleDocSubmit(onUploadDocument)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              Document Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              {...regDoc('name', { required: true })}
              placeholder="e.g. 12th Marksheet, Aadhaar Card, Passport"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Document Type</label>
              <select
                {...regDoc('type', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="aadhaar">Aadhaar / National ID</option>
                <option value="marksheet">Academic Marksheet</option>
                <option value="certificate">Transfer / Degree Certificate</option>
                <option value="photo">Passport Photograph</option>
                <option value="other">Other Document</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">MIME Type</label>
              <select
                {...regDoc('mimeType')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="application/pdf">PDF Document</option>
                <option value="image/jpeg">JPEG Image</option>
                <option value="image/png">PNG Image</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              Attach Document File (Auto-fills Attachment Path)
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const cleanName = file.name.replace(/\s+/g, '_');
                setDocValue('filePath', `uploads/students/${student?.studentCode || id}/${cleanName}`, {
                  shouldValidate: true,
                });
                if (file.type) {
                  setDocValue('mimeType', file.type);
                }
              }}
              className="w-full px-3 py-1.5 text-xs bg-surface-50 border border-surface-200 rounded-xl file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-brandBlue/10 file:text-brandBlue hover:file:bg-brandBlue/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              Attachment Path / Key <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              {...regDoc('filePath', { required: true })}
              placeholder="uploads/students/2026/marksheet.pdf"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDocModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-xs"
            >
              Upload Document Record
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── MODAL 4: VERIFY / REJECT DOCUMENT ─────────────────────── */}
      <Modal
        isOpen={verifyDocModalOpen}
        onClose={() => setVerifyDocModalOpen(false)}
        title="Document Verification Review"
      >
        <form onSubmit={handleVerifySubmit(onExecuteVerifyDoc)} className="space-y-4">
          <div className="p-3 bg-surface-50 border border-surface-200 rounded-xl text-xs space-y-1">
            <span className="text-surface-500">Document Name:</span>
            <p className="font-bold text-surface-900">{selectedDocForVerification?.name}</p>
            <span className="text-[10px] text-surface-400 uppercase font-mono">
              Type: {selectedDocForVerification?.type}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              Verification Decision <span className="text-rose-500">*</span>
            </label>
            <select
              {...regVerify('status', { required: true })}
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none font-semibold"
            >
              <option value="verified">Approve & Mark Verified</option>
              <option value="rejected">Reject Document</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              Remarks / Rejection Reason (Mandatory if Rejected)
            </label>
            <textarea
              {...regVerify('rejectionReason')}
              rows={3}
              placeholder="e.g. Blurred document, invalid signature, or verified successfully..."
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setVerifyDocModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-xs"
            >
              Submit Decision
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── MODAL 5: ADD ADDRESS ─────────────────────────────────── */}
      <Modal isOpen={addressModalOpen} onClose={() => setAddressModalOpen(false)} title="Add Student Address">
        <form onSubmit={handleAddressSubmit(onAddAddress)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Address Type</label>
              <select
                {...regAddress('type')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              >
                <option value="permanent">Permanent Address</option>
                <option value="correspondence">Correspondence Address</option>
                <option value="local">Local Address</option>
              </select>
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input type="checkbox" id="primaryAddr" {...regAddress('isPrimary')} className="rounded text-brandBlue" />
              <label htmlFor="primaryAddr" className="text-xs font-medium text-surface-700">
                Set as Primary Address
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              Address Line 1 <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              {...regAddress('addressLine1', { required: true })}
              placeholder="House / Flat No., Street, Locality"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">Address Line 2 (Optional)</label>
            <input
              type="text"
              {...regAddress('addressLine2')}
              placeholder="Landmark, Area"
              className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">City *</label>
              <input
                type="text"
                {...regAddress('city', { required: true })}
                placeholder="New Delhi"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">State *</label>
              <input
                type="text"
                {...regAddress('state', { required: true })}
                placeholder="Delhi"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">PIN Code *</label>
              <input
                type="text"
                {...regAddress('pincode', { required: true })}
                placeholder="110001"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Country</label>
              <input
                type="text"
                {...regAddress('country')}
                defaultValue="India"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddressModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-xs"
            >
              Save Address
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── MODAL 6: ADD GUARDIAN ────────────────────────────────── */}
      <Modal isOpen={guardianModalOpen} onClose={() => setGuardianModalOpen(false)} title="Add Guardian Contact">
        <form onSubmit={handleGuardianSubmit(onAddGuardian)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Guardian Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                {...regGuardian('name', { required: true })}
                placeholder="Parent / Guardian Name"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Relationship *</label>
              <select
                {...regGuardian('relationship', { required: true })}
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Phone Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                {...regGuardian('phone', {
                  required: true,
                  pattern: { value: /^\d{10}$/, message: 'Enter valid 10-digit mobile number' },
                  onChange: (e) => {
                    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                  },
                })}
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Alternate Phone</label>
              <input
                type="tel"
                {...regGuardian('alternatePhone')}
                placeholder="+91-..."
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Email</label>
              <input
                type="email"
                {...regGuardian('email')}
                placeholder="parent@example.com"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Occupation</label>
              <input
                type="text"
                {...regGuardian('occupation')}
                placeholder="Service / Business"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Annual Income</label>
              <input
                type="text"
                {...regGuardian('annualIncome')}
                placeholder="₹ 5,00,000"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-4 pt-1">
            <div className="flex items-center gap-1.5">
              <input type="checkbox" id="emgContact" {...regGuardian('isEmergencyContact')} className="rounded text-brandBlue" />
              <label htmlFor="emgContact" className="text-xs font-medium text-surface-700">
                Mark as Emergency Contact
              </label>
            </div>
            <div className="flex items-center gap-1.5">
              <input type="checkbox" id="primGuardian" {...regGuardian('isPrimary')} className="rounded text-brandBlue" />
              <label htmlFor="primGuardian" className="text-xs font-medium text-surface-700">
                Primary Guardian
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGuardianModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-xs"
            >
              Save Guardian
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── MODAL 7: ADD ACADEMIC QUALIFICATION ──────────────────── */}
      <Modal isOpen={academicModalOpen} onClose={() => setAcademicModalOpen(false)} title="Add Prior Academic Record">
        <form onSubmit={handleAcademicSubmit(onAddAcademicRecord)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Level <span className="text-rose-500">*</span>
              </label>
              <select
                {...regAcademic('level', { required: true })}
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
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Institution Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                {...regAcademic('institution', { required: true })}
                placeholder="School / College Name"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">
                Board / University <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                {...regAcademic('boardOrUniversity', { required: true })}
                placeholder="e.g. CBSE / Delhi University"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Stream / Major</label>
              <input
                type="text"
                {...regAcademic('streamOrMajor')}
                placeholder="e.g. Science / Arts / Commerce"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Year of Passing *</label>
              <input
                type="number"
                {...regAcademic('yearOfPassing', { required: true })}
                defaultValue={new Date().getFullYear()}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Score / Percentage *</label>
              <input
                type="text"
                {...regAcademic('percentageOrCgpa', { required: true })}
                placeholder="85% or 8.5 CGPA"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Roll Number</label>
              <input
                type="text"
                {...regAcademic('rollNumber')}
                placeholder="Optional"
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAcademicModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-xs"
            >
              Save Qualification
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── MODAL 8: EDIT CORE INFORMATION ────────────────────────── */}
      <Modal isOpen={editInfoModalOpen} onClose={() => setEditInfoModalOpen(false)} title="Edit Candidate Information">
        <form onSubmit={handleEditInfoSubmit(onUpdateCoreInfo)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">First Name *</label>
              <input
                type="text"
                {...regEditInfo('firstName', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Last Name *</label>
              <input
                type="text"
                {...regEditInfo('lastName', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Mobile Phone *</label>
              <input
                type="tel"
                {...regEditInfo('phone', { required: true })}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Alternate Phone</label>
              <input
                type="tel"
                {...regEditInfo('alternatePhone')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Email</label>
              <input
                type="email"
                {...regEditInfo('email')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Date of Birth</label>
              <input
                type="date"
                {...regEditInfo('dateOfBirth')}
                className="w-full px-3 py-2 text-sm bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-surface-700 mb-1">Blood Group</label>
              <select
                {...regEditInfo('bloodGroup')}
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
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditInfoModalOpen(false)}
              className="px-4 py-2 text-xs font-medium text-surface-600 bg-surface-100 hover:bg-surface-200 rounded-xl"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-brandBlue hover:bg-brandBlueHover rounded-xl shadow-xs"
            >
              Update Information
            </button>
          </div>
        </form>
      </Modal>

      {/* ─── A4 OFFICIAL UNIVERSITY RECEIPT MODAL ───────────────────── */}
      {selectedReceiptForPrint && (
        <OfficialFeeReceiptModal
          isOpen={Boolean(selectedReceiptForPrint)}
          onClose={() => setSelectedReceiptForPrint(null)}
          receipt={selectedReceiptForPrint}
        />
      )}
    </div>
  );
};