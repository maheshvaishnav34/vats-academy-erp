import React, { useState, useEffect } from 'react';
import { academicsApi } from '../../api/academics.api';
import { useBranchStore } from '../../stores/branchStore';
import { feesApi } from '../../api/fees.api';
import { AcademicSession, University, Course, FeeStructure } from '../../types/models.types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  CalendarDays,
  School,
  BookOpen,
  Layers,
  Copy,
  Plus,
  ChevronRight,
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  RefreshCw,
  FolderTree,
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { toast } from '../../stores/toastStore';
import { extractApiError } from '../../api/axiosInstance';

export const AcademicTreeViewPage: React.FC = () => {
  const { currentBranchId } = useBranchStore();
  // Column 1: Sessions
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<AcademicSession | null>(null);

  // Column 2: Universities
  const [universities, setUniversities] = useState<University[]>([]);
  const [selectedUniversity, setSelectedUniversity] = useState<University | null>(null);

  // Column 3: Courses & Fee Structures
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [feeStructures, setFeeStructures] = useState<FeeStructure[]>([]);

  const [isLoading, setIsLoading] = useState(false);

  // Clone / Copy Modal State
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [allAvailableStructures, setAllAvailableStructures] = useState<FeeStructure[]>([]);
  const [sourceStructureId, setSourceStructureId] = useState<string>('');
  const [isCloning, setIsCloning] = useState(false);
  const [cloneSuccessMsg, setCloneSuccessMsg] = useState<string | null>(null);

  // Initial Load: Sessions & Universities
  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      academicsApi.getSessions(),
      academicsApi.getUniversities({ limit: 100, isActive: true }),
    ])
      .then(([sessRes, univRes]) => {
        const scopeMap = (() => {
          try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
        })();
        const filteredSess = currentBranchId
          ? (sessRes.items || []).filter((item: any) => scopeMap[`session_${item.id}`] === currentBranchId)
          : (sessRes.items || []);
        const filteredUniv = currentBranchId
          ? (univRes.items || []).filter((item: any) => scopeMap[`univ_${item.id}`] === currentBranchId)
          : (univRes.items || []);
        setSessions(filteredSess);
        const current = filteredSess.find((s) => s.isCurrent) || filteredSess[0];
        setSelectedSession(current || null);
        setUniversities(filteredUniv);
        setSelectedUniversity(filteredUniv[0] || null);
        if (filteredUniv.length === 0) {
          setCourses([]);
          setSelectedCourse(null);
        }
      })
      .finally(() => setIsLoading(false));
  }, [currentBranchId]);

  // When University changes, load its courses (branch-scoped)
  useEffect(() => {
    if (selectedUniversity) {
      const scopeMap = (() => {
        try { return JSON.parse(localStorage.getItem('vats_branch_master_scope') || '{}'); } catch { return {}; }
      })();
      const applyScope = (list: any[]) =>
        currentBranchId ? list.filter((c: any) => scopeMap[`course_${c.id}`] === currentBranchId) : list;
      academicsApi
        .getUniversityCourses(selectedUniversity.id)
        .then((items) => {
          const scoped = applyScope(Array.isArray(items) ? items : []);
          setCourses(scoped);
          setSelectedCourse(scoped[0] || null);
        })
        .catch(() => {
          academicsApi.getCourses({ limit: 100 }).then((res) => {
            const scoped = applyScope(res.items || []);
            setCourses(scoped);
            setSelectedCourse(scoped[0] || null);
          });
        });
    } else {
      setCourses([]);
      setSelectedCourse(null);
    }
  }, [selectedUniversity, currentBranchId]);

  // When Course + Session changes, load fee structure versions
  useEffect(() => {
    if (selectedCourse && selectedSession) {
      feesApi
        .getStructures({
          courseId: selectedCourse.id,
          academicSessionId: selectedSession.id,
          limit: 20,
        })
        .then((res) => setFeeStructures(res.items))
        .catch(() => setFeeStructures([]));
    } else {
      setFeeStructures([]);
    }
  }, [selectedCourse, selectedSession]);

  // Open Copy Fee Structure Modal
  const handleOpenCopyModal = async () => {
    if (!selectedCourse) return;
    setIsCopyModalOpen(true);
    setCloneSuccessMsg(null);
    try {
      // Fetch all historical fee structures for this course across any session
      const res = await feesApi.getStructures({ courseId: selectedCourse.id, limit: 50 });
      setAllAvailableStructures(res.items);
      if (res.items.length > 0) {
        setSourceStructureId(res.items[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Execute Clone / Copy
  const handleExecuteClone = async () => {
    if (!sourceStructureId || !selectedSession || !selectedCourse) return;
    setIsCloning(true);
    setCloneSuccessMsg(null);

    try {
      let cloned: FeeStructure;
      try {
        cloned = await feesApi.cloneStructure(sourceStructureId, {
          targetSessionId: selectedSession.id,
          name: `${selectedCourse.name} - ${selectedSession.name}`,
        });
      } catch {
        const source = await feesApi.getStructureById(sourceStructureId);
        const newVersion = (feeStructures.length > 0 ? Math.max(...feeStructures.map((f) => f.version)) : 0) + 1;

        const duplicatedItems = source.items.map((it: any, idx: number) => ({
          label: it.label || it.name,
          name: it.name || it.label,
          amount: Number(it.amount),
          feeCategoryId: it.feeCategoryId || it.categoryId || '',
          categoryId: it.categoryId || it.feeCategoryId || '',
          isMandatory: it.isMandatory ?? true,
          sortOrder: idx + 1,
        }));

        cloned = await feesApi.createStructure({
          name: `${selectedCourse.name} - ${selectedSession.name} (v${newVersion})`,
          courseId: selectedCourse.id,
          academicSessionId: selectedSession.id,
          totalAmount: source.totalAmount,
          currency: 'INR',
          version: newVersion,
          isActive: true,
          items: duplicatedItems as any,
        });
      }

      setFeeStructures((prev) => [cloned, ...prev]);
      toast.success('Fee structure cloned successfully into target session!');
      setCloneSuccessMsg(`Cloned successfully into version ${cloned.version}!`);
      setTimeout(() => {
        setIsCopyModalOpen(false);
      }, 900);
    } catch (err: any) {
      toast.error(extractApiError(err));
    } finally {
      setIsCloning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-surface-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-surface-900">Academic Hierarchy & Fee Management</h1>
            <span className="px-2.5 py-0.5 text-[10px] font-bold bg-brandBlue text-white rounded-full">
              3-Column Tree View
            </span>
          </div>
          <p className="text-xs text-surface-500 mt-0.5">
            Organized hierarchy: Academic Session → University → Course → Fee Structure Versions (Wireframe Spec Page 7)
          </p>
        </div>
      </div>

      {/* 3-Column Hierarchy Workspace */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 min-h-[620px]">
        {/* ─── COLUMN 1: SESSIONS (3 Cols) ─── */}
        <div className="md:col-span-3 bg-white rounded-2xl border border-surface-200 shadow-xs flex flex-col overflow-hidden">
          <div className="p-4 bg-surface-50 border-b border-surface-200 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-600 flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-brandBlue" />
              <span>1. Sessions</span>
            </h3>
            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-surface-200 text-surface-700 rounded">
              {sessions.length}
            </span>
          </div>

          <div className="p-2 space-y-1.5 overflow-y-auto flex-1">
            {sessions.map((sess) => {
              const isSelected = selectedSession?.id === sess.id;
              return (
                <button
                  key={sess.id}
                  onClick={() => setSelectedSession(sess)}
                  className={`w-full p-3 rounded-xl text-left transition-all border flex items-center justify-between ${
                    isSelected
                      ? 'bg-blue-50/70 border-brandBlue text-brandDark shadow-xs font-bold'
                      : 'bg-white border-surface-200/70 text-surface-700 hover:bg-surface-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-extrabold">{sess.name}</span>
                      {sess.isCurrent && (
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.2 bg-emerald-100 text-emerald-800 rounded">
                          Active
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-surface-400 block mt-0.5">
                      {formatDate(sess.startDate)} – {formatDate(sess.endDate)}
                    </span>
                  </div>
                  {isSelected && <ChevronRight className="w-4 h-4 text-brandBlue" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── COLUMN 2: UNIVERSITIES (4 Cols) ─── */}
        <div className="md:col-span-4 bg-white rounded-2xl border border-surface-200 shadow-xs flex flex-col overflow-hidden">
          <div className="p-4 bg-surface-50 border-b border-surface-200 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-600 flex items-center gap-1.5">
              <School className="w-4 h-4 text-purple-600" />
              <span>2. Universities ({selectedSession?.name || 'All'})</span>
            </h3>
            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-surface-200 text-surface-700 rounded">
              {universities.length}
            </span>
          </div>

          <div className="p-2 space-y-1.5 overflow-y-auto flex-1">
            {universities.map((univ) => {
              const isSelected = selectedUniversity?.id === univ.id;
              return (
                <button
                  key={univ.id}
                  onClick={() => setSelectedUniversity(univ)}
                  className={`w-full p-3 rounded-xl text-left transition-all border flex items-center justify-between ${
                    isSelected
                      ? 'bg-purple-50/70 border-purple-500 text-brandDark shadow-xs font-bold'
                      : 'bg-white border-surface-200/70 text-surface-700 hover:bg-surface-50'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold">{univ.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 bg-surface-100 text-surface-600 rounded">
                        {univ.code}
                      </span>
                    </div>
                    <span className="text-[10px] text-surface-400 block mt-0.5">
                      {univ.city}, {univ.state}
                    </span>
                  </div>
                  {isSelected && <ChevronRight className="w-4 h-4 text-purple-600" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── COLUMN 3: COURSES & FEE STRUCTURE VERSIONS (5 Cols) ─── */}
        <div className="md:col-span-5 bg-white rounded-2xl border border-surface-200 shadow-xs flex flex-col overflow-hidden">
          <div className="p-4 bg-surface-50 border-b border-surface-200 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-surface-600 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              <span>3. Courses & Fee Schedules</span>
            </h3>
            {selectedCourse && (
              <button
                onClick={handleOpenCopyModal}
                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-brandDark font-bold text-xs rounded-lg shadow-2xs transition-all flex items-center gap-1 cursor-pointer"
                title="Clone items from previous session"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy from previous</span>
              </button>
            )}
          </div>

          <div className="p-4 space-y-4 overflow-y-auto flex-1">
            {/* Course Selector Tabs */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-surface-400 mb-1.5">
                Select Course under {selectedUniversity?.code || 'University'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {courses.map((c) => {
                  const isCourseSelected = selectedCourse?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCourse(c)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                        isCourseSelected
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-surface-50 text-surface-700 border-surface-200 hover:bg-surface-100'
                      }`}
                    >
                      {c.name} ({c.level})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Fee Structure Versions for Selected Course & Session */}
            <div className="pt-3 border-t border-surface-100 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-surface-800">
                  Fee Structure Versions ({feeStructures.length})
                </span>
                <span className="text-[11px] text-surface-400">
                  Target Session: <strong>{selectedSession?.name}</strong>
                </span>
              </div>

              {feeStructures.length > 0 ? (
                feeStructures.map((fs) => (
                  <div
                    key={fs.id}
                    className="p-4 rounded-xl border border-surface-200 bg-surface-50/60 space-y-2.5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 text-[10px] font-black bg-brandBlue text-white rounded">
                          v{fs.version}
                        </span>
                        <h4 className="text-xs font-bold text-surface-900">{fs.name}</h4>
                      </div>
                      <span className="text-sm font-black text-emerald-700 font-mono">
                        {formatCurrency(fs.totalAmount)}
                      </span>
                    </div>

                    {/* Line Items Breakdown */}
                    {fs.items && fs.items.length > 0 && (
                      <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-surface-200/60">
                        {fs.items.map((item: any, idx: number) => (
                          <div
                            key={item.id || idx}
                            className="bg-white px-2 py-1 rounded border border-surface-200/80 text-[11px] flex justify-between"
                          >
                            <span className="text-surface-500 truncate">{item.label || item.name}</span>
                            <span className="font-semibold text-surface-800">{formatCurrency(item.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="p-6 text-center border-2 border-dashed border-surface-200 rounded-xl bg-surface-50/40 space-y-2">
                  <Layers className="w-8 h-8 text-surface-300 mx-auto" />
                  <p className="text-xs font-semibold text-surface-700">No Fee Structure for this Session</p>
                  <p className="text-[11px] text-surface-400">
                    Use the <strong>"Copy from previous"</strong> button above to clone fee line-items from an older academic year.
                  </p>
                  <a
                    href="/fees/structures"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brandBlue hover:bg-brandBlueHover text-white text-xs font-semibold rounded-xl transition-colors mt-2"
                  >
                    + Create / Clone Fee Structure
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Copy / Clone Old Fee Structure Modal (Wireframe Page 3 & Page 7) */}
      <Modal
        isOpen={isCopyModalOpen}
        onClose={() => setIsCopyModalOpen(false)}
        title="Copy Fee Structure from Previous Academic Year / Version"
      >
        <div className="space-y-4">
          <p className="text-xs text-surface-600">
            Select a historic fee structure version for <strong className="text-brandBlue">{selectedCourse?.name}</strong> to clone into session <strong>{selectedSession?.name}</strong>.
          </p>

          {cloneSuccessMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{cloneSuccessMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-surface-700 mb-1">
              Select Source Fee Version to Copy From
            </label>
            <select
              value={sourceStructureId}
              onChange={(e) => setSourceStructureId(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-surface-50 border border-surface-200 rounded-xl focus:ring-2 focus:ring-brandBlue"
            >
              {allAvailableStructures.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (v{s.version}) — {formatCurrency(s.totalAmount)}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/70 text-[11px] text-amber-900 space-y-1">
            <p className="font-bold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Automatic Inheritance</span>
            </p>
            <p>
              Cloning copies all itemized components (Tuition, Exam, Registration, Security, Discounts) and creates an incremented version for {selectedSession?.name}.
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsCopyModalOpen(false)}
              className="px-3 py-1.5 text-xs font-semibold text-surface-600 hover:text-surface-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isCloning || !sourceStructureId}
              onClick={handleExecuteClone}
              className="px-4 py-2 text-xs font-bold bg-brandBlue hover:bg-brandBlueHover text-white rounded-xl shadow-xs transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              {isCloning ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Clone Fee Structure</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
