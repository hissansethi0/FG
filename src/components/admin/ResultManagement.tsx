import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { ALL_CLASS_SECTIONS, getDefaultSubjectsForClass } from '../../lib/initialData';
import { formatErrorMessage } from '../../lib/firebase';
import { Student, ExamResult, SubjectScore } from '../../types';
import { Plus, X, ArrowLeft, Edit, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ResultManagementProps {
  onBack?: () => void;
}

const EXAM_TERMS = ['First Term', 'Second Term', 'Third Term'] as const;

function normalizeSubjectAlias(name: string): string {
  const clean = name.trim();
  const lower = clean.toLowerCase();
  if (lower === 'computer studies') return 'Computer Science';
  if (lower === 'islamic studies' || lower === 'islamiat') return 'Islamiyat';
  return clean;
}

export const ResultManagement: React.FC<ResultManagementProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedSection, setSelectedSection] = useState('6-A');
  const [filterTerm, setFilterTerm] = useState<'ALL' | (typeof EXAM_TERMS)[number]>('ALL');
  const [classResults, setClassResults] = useState<ExamResult[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [examName, setExamName] = useState<(typeof EXAM_TERMS)[number]>('First Term');
  const [scores, setScores] = useState<SubjectScore[]>(() =>
    getDefaultSubjectsForClass('6-A').map((subjectName) => ({
      subjectName,
      obtainedMarks: 0,
      totalMarks: 100,
      grade: 'F',
    }))
  );
  const [isEditingExisting, setIsEditingExisting] = useState(false);

  const [position, setPosition] = useState('1st');
  const [remarks, setRemarks] = useState('Excellent performance, promoted to next class!');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const computeGrade = (pct: number): string => {
    if (pct >= 90) return 'A+';
    if (pct >= 80) return 'A';
    if (pct >= 70) return 'B+';
    if (pct >= 60) return 'B';
    if (pct >= 50) return 'C';
    return 'F';
  };

  const loadEditorState = useCallback(
    (
      studentId: string,
      term: string,
      section: string,
      sectionStudents: Student[],
      sectionResults: ExamResult[]
    ) => {
      if (!studentId) {
        setIsEditingExisting(false);
        setScores(
          getDefaultSubjectsForClass(section).map((subjectName) => ({
            subjectName,
            obtainedMarks: 0,
            totalMarks: 100,
            grade: 'F',
          }))
        );
        return;
      }

      const selectedStudent = sectionStudents.find((s) => s.studentId === studentId);
      const defaultCurriculum = getDefaultSubjectsForClass(
        section,
        selectedStudent?.electiveGroup || 'Computer Science'
      );
      const studentSubjects = (selectedStudent?.subjects || []).map(normalizeSubjectAlias);

      // Build complete deduplicated paper list so 1 paper = 100 (7 papers = 700 for 6-8, 8 papers = 800 for 9-10)
      const expectedSubjects: string[] = [];
      const seenSubjects = new Set<string>();
      const sourceList =
        studentSubjects.length >= defaultCurriculum.length
          ? [...studentSubjects, ...defaultCurriculum]
          : [...defaultCurriculum, ...studentSubjects];
      sourceList.forEach((sbj) => {
        const canonical = normalizeSubjectAlias(sbj);
        if (canonical && !seenSubjects.has(canonical.toLowerCase())) {
          seenSubjects.add(canonical.toLowerCase());
          expectedSubjects.push(canonical);
        }
      });

      const existingResult = sectionResults.find(
        (r) => r.studentId === studentId && r.examName === term
      );

      if (existingResult && existingResult.scores.length > 0) {
        setIsEditingExisting(true);
        const savedByKey = new Map<string, SubjectScore>();
        existingResult.scores.forEach((sc) => {
          const canonicalName = normalizeSubjectAlias(sc.subjectName);
          savedByKey.set(canonicalName.toLowerCase(), {
            ...sc,
            subjectName: canonicalName,
          });
        });

        const mergedScores: SubjectScore[] = expectedSubjects.map((subjectName) => {
          const matched = savedByKey.get(subjectName.toLowerCase());
          const obt = matched ? Math.min(100, Math.max(0, Number(matched.obtainedMarks) || 0)) : 0;
          return {
            subjectName,
            obtainedMarks: obt,
            totalMarks: 100,
            grade: computeGrade((obt / 100) * 100),
            remarks: matched?.remarks,
          };
        });

        // Preserve any extra custom paper that was explicitly saved outside defaults
        existingResult.scores.forEach((sc) => {
          const canonicalName = normalizeSubjectAlias(sc.subjectName);
          if (!seenSubjects.has(canonicalName.toLowerCase())) {
            seenSubjects.add(canonicalName.toLowerCase());
            const obt = Math.min(100, Math.max(0, Number(sc.obtainedMarks) || 0));
            mergedScores.push({
              subjectName: canonicalName,
              obtainedMarks: obt,
              totalMarks: 100,
              grade: computeGrade((obt / 100) * 100),
              remarks: sc.remarks,
            });
          }
        });

        setScores(mergedScores);
        setRemarks(existingResult.remarks || 'Excellent performance, promoted to next class!');
      } else {
        setIsEditingExisting(false);
        setScores(
          expectedSubjects.map((subjectName) => ({
            subjectName,
            obtainedMarks: 0,
            totalMarks: 100,
            grade: 'F',
          }))
        );
        setRemarks('Excellent performance, promoted to next class!');
      }
    },
    []
  );

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => {
      const allStudents = store.getStudents(user);
      const sectionStudents = allStudents.filter((s) => s.classSection === selectedSection);
      setStudents(sectionStudents);

      if (sectionStudents.length > 0) {
        const isValid = sectionStudents.some((s) => s.studentId === selectedStudentId);
        if (!isValid) {
          setSelectedStudentId(sectionStudents[0].studentId);
        }
      } else {
        setSelectedStudentId('');
      }

      try {
        setClassResults(store.getResultsForClass(user, selectedSection));
      } catch (e: unknown) {
        console.error(e);
      }
    };

    refresh();
    return store.subscribe(refresh);
  }, [selectedSection, user, selectedStudentId]);

  useEffect(() => {
    if (!selectedStudentId) return;

    const totalObtained = scores.reduce((acc, curr) => acc + Number(curr.obtainedMarks), 0);
    const totalMax = scores.reduce((acc, curr) => acc + Number(curr.totalMarks), 0);
    const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : 0;

    const otherResults = classResults.filter(
      (r) => r.examName === examName && r.studentId !== selectedStudentId
    );

    const percentagesList = [...otherResults.map((r) => r.percentage), percentage];
    percentagesList.sort((a, b) => b - a);

    const rankIndex = percentagesList.indexOf(percentage);
    const rank = rankIndex !== -1 ? rankIndex + 1 : 1;

    const getOrdinalSuffix = (num: number) => {
      const j = num % 10;
      const k = num % 100;
      if (j === 1 && k !== 11) return 'st';
      if (j === 2 && k !== 12) return 'nd';
      if (j === 3 && k !== 13) return 'rd';
      return 'th';
    };

    setPosition(`${rank}${getOrdinalSuffix(rank)}`);
  }, [scores, examName, selectedStudentId, classResults]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const handleOpenAddOrUpdateModal = () => {
    const activeTerm = filterTerm === 'ALL' ? 'First Term' : filterTerm;
    const defaultStudentId = selectedStudentId || students[0]?.studentId || '';
    setExamName(activeTerm);
    setSelectedStudentId(defaultStudentId);
    loadEditorState(defaultStudentId, activeTerm, selectedSection, students, classResults);
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleEditExistingRow = (res: ExamResult) => {
    const rowTerm = (EXAM_TERMS.includes(res.examName as (typeof EXAM_TERMS)[number])
      ? res.examName
      : 'First Term') as (typeof EXAM_TERMS)[number];
    setSelectedSection(res.classSection);
    const nextStudents = store.getStudents(user).filter((s) => s.classSection === res.classSection);
    const nextResults = store.getResultsForClass(user, res.classSection);
    setStudents(nextStudents);
    setClassResults(nextResults);
    setSelectedStudentId(res.studentId);
    setExamName(rowTerm);
    loadEditorState(res.studentId, rowTerm, res.classSection, nextStudents, nextResults);
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleModalSectionChange = (nextSection: string) => {
    setSelectedSection(nextSection);
    const nextStudents = store.getStudents(user).filter((s) => s.classSection === nextSection);
    const nextResults = store.getResultsForClass(user, nextSection);
    const nextStudentId = nextStudents[0]?.studentId || '';
    setStudents(nextStudents);
    setClassResults(nextResults);
    setSelectedStudentId(nextStudentId);
    loadEditorState(nextStudentId, examName, nextSection, nextStudents, nextResults);
  };

  const handleModalStudentChange = (nextStudentId: string) => {
    setSelectedStudentId(nextStudentId);
    loadEditorState(nextStudentId, examName, selectedSection, students, classResults);
  };

  const handleModalTermChange = (nextTerm: (typeof EXAM_TERMS)[number]) => {
    setExamName(nextTerm);
    loadEditorState(selectedStudentId, nextTerm, selectedSection, students, classResults);
  };

  const handleResetToClassSubjects = () => {
    const selectedStudent = students.find((s) => s.studentId === selectedStudentId);
    const defaultCurriculum = getDefaultSubjectsForClass(
      selectedSection,
      selectedStudent?.electiveGroup || 'Computer Science'
    );
    const studentSubjects = (selectedStudent?.subjects || []).map(normalizeSubjectAlias);
    const subjectNames: string[] = [];
    const seen = new Set<string>();
    const sourceList =
      studentSubjects.length >= defaultCurriculum.length
        ? [...studentSubjects, ...defaultCurriculum]
        : [...defaultCurriculum, ...studentSubjects];
    sourceList.forEach((sbj) => {
      const canonical = normalizeSubjectAlias(sbj);
      if (canonical && !seen.has(canonical.toLowerCase())) {
        seen.add(canonical.toLowerCase());
        subjectNames.push(canonical);
      }
    });

    const prevMap = new Map(scores.map((s) => [normalizeSubjectAlias(s.subjectName).toLowerCase(), s]));
    setScores(
      subjectNames.map((subjectName) => {
        const matched = prevMap.get(subjectName.toLowerCase());
        if (matched) {
          const obt = Math.min(100, Math.max(0, Number(matched.obtainedMarks) || 0));
          return {
            ...matched,
            subjectName,
            obtainedMarks: obt,
            totalMarks: 100,
            grade: computeGrade((obt / 100) * 100),
          };
        }
        return {
          subjectName,
          obtainedMarks: 0,
          totalMarks: 100,
          grade: 'F',
        };
      })
    );
  };

  const handleScoreChange = (index: number, field: keyof SubjectScore, val: string | number) => {
    const copy = [...scores];
    if (field === 'obtainedMarks') {
      const parsed = Math.min(100, Math.max(0, Math.round(Number(val) || 0)));
      copy[index].obtainedMarks = parsed;
      copy[index].totalMarks = 100;
      copy[index].grade = computeGrade(parsed);
    } else {
      (copy[index] as unknown as Record<string, string | number>)[field] = val;
    }
    setScores(copy);

    const failures = copy.filter((s) => (Number(s.obtainedMarks) || 0) < 50);

    if (failures.length >= 2) {
      const failedSubjectsStr = failures.map((f) => f.subjectName).join(', ');
      setRemarks(`FAIL (Failed in ${failures.length} subjects: ${failedSubjectsStr})`);
    } else if (failures.length === 1) {
      setRemarks(`Pass (Failed in 1 subject: ${failures[0].subjectName})`);
    } else {
      setRemarks('Excellent performance, promoted to next class!');
    }
  };

  const handleSaveResult = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const st = students.find((s) => s.studentId === selectedStudentId);
    if (!st) {
      setErrorMsg('Please select a valid student.');
      return;
    }

    const normalizedScores = scores.map((s) => {
      const obt = Math.min(100, Math.max(0, Math.round(Number(s.obtainedMarks) || 0)));
      return {
        ...s,
        obtainedMarks: obt,
        totalMarks: 100,
        grade: computeGrade(obt),
      };
    });

    const totalObtained = normalizedScores.reduce((acc, curr) => acc + curr.obtainedMarks, 0);
    const totalMax = normalizedScores.length * 100;
    const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : 0;
    const grade = computeGrade(percentage);
    const failuresCount = normalizedScores.filter((s) => s.obtainedMarks < 50).length;
    const status = percentage >= 50 && failuresCount < 2 ? 'Pass' : 'Fail';

    let finalRemarks = remarks;
    if (failuresCount >= 2 && !remarks.toUpperCase().includes('FAIL')) {
      finalRemarks = `FAIL (Failed in ${failuresCount} subjects)`;
    }

    setSaving(true);
    try {
      await store.addOrUpdateResult(user, {
        studentId: st.studentId,
        studentName: st.name,
        classSection: selectedSection,
        examName,
        academicSession: st.academicSession,
        scores: normalizedScores,
        totalObtained,
        totalMax,
        percentage,
        grade,
        position,
        status,
        remarks: finalRemarks,
        enteredByTeacherId: user?.uid || 'sys',
        enteredByTeacherName: user?.name || 'Admin',
      });
      setIsModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, 'Failed to record exam marks.'));
    } finally {
      setSaving(false);
    }
  };

  const displayedResults =
    filterTerm === 'ALL'
      ? classResults
      : classResults.filter((r) => r.examName === filterTerm);

  const liveTotalObtained = scores.reduce((acc, curr) => acc + (Number(curr.obtainedMarks) || 0), 0);
  const liveTotalMax = scores.length * 100;
  const livePercentage = liveTotalMax > 0 ? Number(((liveTotalObtained / liveTotalMax) * 100).toFixed(1)) : 0;
  const liveGrade = computeGrade(livePercentage);

  return (
    <div className="space-y-6 text-slate-900">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0A5C36] transition-colors bg-white px-3.5 py-2 rounded-lg border border-slate-200 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#0A5C36]" />
          Back to Admin Dashboard
        </button>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Exam Results Management</h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Publish official marks for Class Sections. Results automatically appear on the public Unique Student ID lookup page.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAddOrUpdateModal}
          className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg shadow-sm flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" /> Enter / Update Exam Result
        </button>
      </div>

      {/* Section & Term Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-slate-700 uppercase">Select Class Section:</span>
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-300 text-slate-900 rounded-lg text-xs font-bold focus:outline-none focus:border-[#0A5C36]"
          >
            {ALL_CLASS_SECTIONS.map((cls) => (
              <option key={cls.id} value={cls.id}>Class Section {cls.id}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-700 uppercase mr-1">Change Term:</span>
          <button
            type="button"
            onClick={() => setFilterTerm('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
              filterTerm === 'ALL'
                ? 'bg-[#0A5C36] text-white border-[#0A5C36] shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            All Terms
          </button>
          {EXAM_TERMS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => setFilterTerm(term)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                filterTerm === term
                  ? 'bg-[#0A5C36] text-white border-[#0A5C36] shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="p-4 bg-slate-50 text-slate-900 font-bold text-sm flex flex-wrap justify-between items-center gap-2 border-b border-slate-200">
          <span>
            Published Marksheets for Class {selectedSection}
            {filterTerm !== 'ALL' ? ` • ${filterTerm}` : ''}
          </span>
          <span className="text-xs font-mono text-[#0A5C36]">{displayedResults.length} Result Sheets</span>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-200">
          {displayedResults.length > 0 ? (
            displayedResults.map((res) => (
              <div key={res.id} className="p-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{res.studentName}</div>
                    <div className="font-mono font-bold text-[#0A5C36] text-[11px]">{res.studentId} • {res.examName}</div>
                  </div>
                  <span className={`shrink-0 px-2.5 py-0.5 rounded text-[10px] font-bold ${
                    res.status === 'Pass' ? 'bg-emerald-50 text-[#0A5C36] border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}>
                    {res.status}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-center">
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Marks</div>
                    <div className="font-mono font-bold text-slate-900 tabular-nums">{res.totalObtained}/{res.totalMax}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Percent</div>
                    <div className="font-mono font-bold text-slate-900 tabular-nums">{res.percentage}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 uppercase font-bold">Grade</div>
                    <div className="font-mono font-bold text-[#0A5C36]">{res.grade}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-500 italic truncate">By {res.enteredByTeacherName}</span>
                  <button
                    type="button"
                    onClick={() => handleEditExistingRow(res)}
                    className="min-h-[40px] px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-[#0A5C36] rounded-lg font-bold text-xs inline-flex items-center gap-1.5 border border-emerald-200 cursor-pointer shrink-0"
                  >
                    <Edit className="w-3.5 h-3.5" /> Edit Marks
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-xs text-slate-500 italic">
              No results entered for Class Section {selectedSection}{filterTerm !== 'ALL' ? ` (${filterTerm})` : ''} yet.
            </div>
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3">Student Name</th>
                <th className="p-3">Student ID</th>
                <th className="p-3">Exam Name</th>
                <th className="p-3 text-right">Total Obtained</th>
                <th className="p-3 text-center">Percentage</th>
                <th className="p-3 text-center">Grade</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3">Entered By</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {displayedResults.length > 0 ? (
                displayedResults.map((res) => (
                  <tr key={res.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 font-bold text-slate-900">{res.studentName}</td>
                    <td className="p-3 font-mono font-bold text-[#0A5C36]">{res.studentId}</td>
                    <td className="p-3 font-semibold text-slate-700">{res.examName}</td>
                    <td className="p-3 text-right font-mono font-bold text-slate-900">
                      {res.totalObtained} / {res.totalMax}
                    </td>
                    <td className="p-3 text-center font-bold font-mono text-slate-900">{res.percentage}%</td>
                    <td className="p-3 text-center">
                      <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded font-mono font-bold text-[10px] border border-slate-200">
                        {res.grade}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${
                        res.status === 'Pass' ? 'bg-emerald-50 text-[#0A5C36] border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {res.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 italic font-normal">{res.enteredByTeacherName}</td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleEditExistingRow(res)}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-[#0A5C36] rounded-lg font-bold text-[11px] inline-flex items-center gap-1 border border-emerald-200 cursor-pointer"
                      >
                        <Edit className="w-3 h-3" /> Edit Marks
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-500 italic font-normal">
                    No results entered for Class Section {selectedSection}{filterTerm !== 'ALL' ? ` (${filterTerm})` : ''} yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Enter / Update Result Modal */}
      <AnimatePresence>
      {isModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-200 pb-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-display font-bold text-slate-900 text-base">
                  Record Exam Result ({selectedSection})
                </h3>
                <select
                  aria-label="Change Class Section"
                  value={selectedSection}
                  onChange={(e) => handleModalSectionChange(e.target.value)}
                  className="px-2.5 py-1.5 bg-emerald-50 border border-emerald-300 text-[#0A5C36] rounded-lg text-xs font-extrabold focus:outline-none focus:border-[#0A5C36] cursor-pointer"
                >
                  {ALL_CLASS_SECTIONS.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      Change Class: {cls.id}
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer transition-colors p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs">{errorMsg}</div>}

            <form onSubmit={handleSaveResult} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Select Student</label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => handleModalStudentChange(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 text-slate-900 rounded-lg text-xs font-bold focus:outline-none focus:border-[#0A5C36]"
                  >
                    {students.length === 0 ? (
                      <option value="">No students enrolled in Class {selectedSection}</option>
                    ) : (
                      students.map((s) => (
                        <option key={s.studentId} value={s.studentId}>
                          {s.name} ({s.studentId})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Exam Term (Switch Term)</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {EXAM_TERMS.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => handleModalTermChange(term)}
                        className={`min-h-[40px] py-2 px-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          examName === term
                            ? 'bg-[#0A5C36] text-white border-[#0A5C36] shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {term.replace(' Term', '')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Saved vs New Status Indicator */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black uppercase border ${
                      isEditingExisting
                        ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {isEditingExisting ? 'Saved Marks Loaded' : 'New Term Entry'}
                  </span>
                  <span className="text-slate-600 text-[11px]">
                    {isEditingExisting
                      ? `Showing previously entered ${examName} marks.`
                      : `No previous ${examName} marks found for this student.`}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleResetToClassSubjects}
                  className="text-[11px] font-bold text-[#0A5C36] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  title="Sync subject list to student's current class curriculum"
                >
                  <RefreshCw className="w-3 h-3" /> Sync Class Subjects
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-slate-700">Class Position</label>
                    <span className="text-[9px] font-black uppercase text-[#0A5C36] bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">Auto-Ranked</span>
                  </div>
                  <input
                    type="text"
                    required
                    readOnly
                    value={position}
                    placeholder="Auto-calculating..."
                    className="w-full min-h-[40px] px-3.5 py-2 bg-emerald-50 border border-emerald-200 text-[#0A5C36] font-black rounded-lg text-xs cursor-not-allowed"
                    title="Calculated automatically based on class rankings for this term"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Overall Exam Remarks</label>
                  <input
                    type="text"
                    required
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Auto-calculated from scores..."
                    className="w-full min-h-[40px] px-3.5 py-2 bg-slate-50 border border-slate-300 text-slate-900 rounded-lg text-xs font-bold focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Subject Marks Entry
                    </label>
                    <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded tabular-nums">
                      {scores.length} Papers • 1 Paper = 100
                    </span>
                  </div>
                  <span className="font-mono text-xs font-extrabold text-[#0A5C36] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg tabular-nums self-start sm:self-auto">
                    Total: {liveTotalObtained} / {liveTotalMax} ({livePercentage}% • {liveGrade})
                  </span>
                </div>
                <div className="space-y-2 max-h-64 sm:max-h-72 overflow-y-auto pr-1">
                  {scores.map((sc, idx) => (
                    <div key={`${sc.subjectName}-${idx}`} className="grid grid-cols-12 gap-2 items-center bg-slate-50 border border-slate-200 p-2.5 sm:p-2 rounded-lg text-xs">
                      <div className="col-span-12 sm:col-span-5 font-bold text-slate-900 sm:truncate" title={sc.subjectName}>
                        {sc.subjectName}
                      </div>
                      <div className="col-span-6 sm:col-span-3">
                        <input
                          type="number"
                          inputMode="numeric"
                          max={100}
                          min={0}
                          value={sc.obtainedMarks}
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => handleScoreChange(idx, 'obtainedMarks', e.target.value)}
                          placeholder="0-100"
                          className="w-full min-h-[40px] sm:min-h-[38px] px-2.5 py-1 bg-white border border-slate-300 text-slate-900 rounded font-mono font-bold focus:outline-none focus:border-[#0A5C36] tabular-nums"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-2 font-mono text-slate-500 text-center tabular-nums">/ 100</div>
                      <div className="col-span-3 sm:col-span-2 text-center font-bold text-[#0A5C36]">{sc.grade}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !selectedStudentId}
                  className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow cursor-pointer"
                >
                  {saving ? 'Saving...' : isEditingExisting ? 'Update Published Marksheet' : 'Save & Publish Marksheet'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </div>
  );
};
