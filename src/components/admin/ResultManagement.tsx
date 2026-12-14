import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { Student, ExamResult, SubjectScore } from '../../types';
import { Award, Plus, Search, CheckCircle2, AlertCircle, Edit, Trash2, X, ArrowLeft } from 'lucide-react';

interface ResultManagementProps {
  onBack?: () => void;
}

export const ResultManagement: React.FC<ResultManagementProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedSection, setSelectedSection] = useState('6-A');
  const [classResults, setClassResults] = useState<ExamResult[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State for Adding Exam Result
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [examName, setExamName] = useState('First Term');
  const [scores, setScores] = useState<SubjectScore[]>([
    { subjectName: 'English', obtainedMarks: 80, totalMarks: 100, grade: 'A' },
    { subjectName: 'Mathematics', obtainedMarks: 85, totalMarks: 100, grade: 'A' },
    { subjectName: 'Urdu', obtainedMarks: 75, totalMarks: 100, grade: 'B+' },
    { subjectName: 'General Science', obtainedMarks: 88, totalMarks: 100, grade: 'A+' },
    { subjectName: 'Computer Studies', obtainedMarks: 90, totalMarks: 100, grade: 'A+' },
    { subjectName: 'Islamic Studies', obtainedMarks: 82, totalMarks: 100, grade: 'A' }
  ]);

  const [position, setPosition] = useState('1st');
  const [remarks, setRemarks] = useState('Excellent performance, promoted to next class!');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
      } catch (e: any) {
        console.error(e);
      }
    };

    refresh();
    return store.subscribe(refresh);
  }, [selectedSection, user, selectedStudentId]);

  // Auto calculate Class Position based on percentage ranking in the class section for the selected exam
  useEffect(() => {
    if (!selectedStudentId) return;

    // Calculate current student's proposed total obtained
    const totalObtained = scores.reduce((acc, curr) => acc + Number(curr.obtainedMarks), 0);
    const totalMax = scores.reduce((acc, curr) => acc + Number(curr.totalMarks), 0);
    const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : 0;

    // Filter other results in the class results for the same exam name
    const otherResults = classResults.filter(
      (r) => r.examName === examName && r.studentId !== selectedStudentId
    );

    // List of percentages, including current student's percentage
    const percentagesList = [...otherResults.map((r) => r.percentage), percentage];

    // Sort percentages descending
    percentagesList.sort((a, b) => b - a);

    // Find the rank (1-based index)
    const rankIndex = percentagesList.indexOf(percentage);
    const rank = rankIndex !== -1 ? rankIndex + 1 : 1;

    const getOrdinalSuffix = (num: number) => {
      const j = num % 10;
      const k = num % 100;
      if (j === 1 && k !== 11) return "st";
      if (j === 2 && k !== 12) return "nd";
      if (j === 3 && k !== 13) return "rd";
      return "th";
    };

    setPosition(`${rank}${getOrdinalSuffix(rank)}`);
  }, [scores, examName, selectedStudentId, classResults]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const handleScoreChange = (index: number, field: keyof SubjectScore, val: any) => {
    const copy = [...scores];
    (copy[index] as any)[field] = val;
    // Auto calculate grade
    if (field === 'obtainedMarks' || field === 'totalMarks') {
      const obt = Number(copy[index].obtainedMarks);
      const tot = Number(copy[index].totalMarks) || 100;
      const pct = (obt / tot) * 100;
      copy[index].grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : pct >= 50 ? 'C' : 'F';
    }
    setScores(copy);

    // Auto calculate overall remarks based on subject failures (Pass percentage is 50%)
    const failures = copy.filter(s => {
      const obt = Number(s.obtainedMarks);
      const tot = Number(s.totalMarks) || 100;
      return (obt / tot) * 100 < 50;
    });

    if (failures.length >= 2) {
      const failedSubjectsStr = failures.map(f => f.subjectName).join(', ');
      setRemarks(`FAIL (Failed in ${failures.length} subjects: ${failedSubjectsStr})`);
    } else if (failures.length === 1) {
      setRemarks(`Pass (Failed in 1 subject: ${failures[0].subjectName})`);
    } else {
      setRemarks("Excellent performance, promoted to next class!");
    }
  };

  const calculateGrade = (pct: number): string => {
    if (pct >= 90) return 'A+';
    if (pct >= 80) return 'A';
    if (pct >= 70) return 'B+';
    if (pct >= 60) return 'B';
    if (pct >= 50) return 'C';
    return 'F';
  };

  const handleSaveResult = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const st = students.find((s) => s.studentId === selectedStudentId);
    if (!st) {
      setErrorMsg("Please select a valid student.");
      return;
    }

    const totalObtained = scores.reduce((acc, curr) => acc + Number(curr.obtainedMarks), 0);
    const totalMax = scores.reduce((acc, curr) => acc + Number(curr.totalMarks), 0);
    const percentage = totalMax > 0 ? Number(((totalObtained / totalMax) * 100).toFixed(1)) : 0;
    const grade = calculateGrade(percentage);

    // Strict Rule: Fail in 2 or more subjects (obtained marks < 50% of total marks) means overall FAIL
    const failuresCount = scores.filter(s => {
      const obt = Number(s.obtainedMarks);
      const tot = Number(s.totalMarks) || 100;
      return (obt / tot) * 100 < 50;
    }).length;

    const status = (percentage >= 50 && failuresCount < 2) ? 'Pass' : 'Fail';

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
        scores,
        totalObtained,
        totalMax,
        percentage,
        grade,
        position,
        status,
        remarks: finalRemarks,
        enteredByTeacherId: user?.uid || 'sys',
        enteredByTeacherName: user?.name || 'Admin'
      });
      setIsModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, "Failed to record exam marks."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-200 hover:text-white transition-colors bg-[#0A0F24] px-3 py-1.5 rounded-lg border border-white/10 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-amber-400" />
          Back to Admin Dashboard
        </button>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#0A0F24] p-6 rounded-2xl border border-white/10 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Exam Results Management</h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Publish official marks for Class Sections. Results automatically appear on the public Unique Student ID lookup page.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" /> Enter / Update Exam Result
        </button>
      </div>

      {/* Section Filter */}
      <div className="bg-[#0A0F24] p-4 rounded-2xl border border-white/10 shadow-sm flex items-center gap-3">
        <span className="text-xs font-bold text-slate-300 uppercase">Select Class Section:</span>
        <select
          value={selectedSection}
          onChange={(e) => setSelectedSection(e.target.value)}
          className="px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs font-bold focus:outline-hidden"
        >
          {['6-A', '6-B', '7-A', '7-B', '8-A', '8-B', '9-A', '9-B', '10-A', '10-B'].map((sec) => (
            <option key={sec} value={sec}>Class Section {sec}</option>
          ))}
        </select>
      </div>

      {/* Results List */}
      <div className="bg-[#0A0F24] border border-white/10 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 bg-[#080D24] text-white font-bold text-sm flex justify-between items-center border-b border-white/10">
          <span>Published Marksheets for Class {selectedSection}</span>
          <span className="text-xs font-mono text-amber-400">{classResults.length} Result Sheets</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A0F24] text-amber-400 uppercase text-[10px] tracking-wider border-b border-white/10">
              <tr>
                <th className="p-3">Student Name</th>
                <th className="p-3">Student ID</th>
                <th className="p-3">Exam Name</th>
                <th className="p-3 text-right">Total Obtained</th>
                <th className="p-3 text-center">Percentage</th>
                <th className="p-3 text-center">Grade</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3">Entered By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {classResults.length > 0 ? (
                classResults.map((res) => (
                  <tr key={res.id} className="hover:bg-[#080D24] transition-colors">
                    <td className="p-3 font-bold text-white">{res.studentName}</td>
                    <td className="p-3 font-mono font-bold text-amber-400">{res.studentId}</td>
                    <td className="p-3 font-semibold text-slate-200">{res.examName}</td>
                    <td className="p-3 text-right font-mono font-bold text-white">
                      {res.totalObtained} / {res.totalMax}
                    </td>
                    <td className="p-3 text-center font-bold text-white">{res.percentage}%</td>
                    <td className="p-3 text-center">
                      <span className="bg-slate-800 text-slate-200 px-2 py-0.5 rounded font-mono font-bold text-[10px] border border-white/10">
                        {res.grade}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold ${
                        res.status === 'Pass' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20' : 'bg-rose-950/20 text-rose-300 border border-rose-900/50'
                      }`}>
                        {res.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400 italic font-normal">{res.enteredByTeacherName}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 italic font-normal">
                    No results entered for Class Section {selectedSection} yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Enter Result Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#050817]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A0F24] border border-white/12 text-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="font-bold text-white text-base">Record Exam Result ({selectedSection})</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && <div className="bg-rose-950/20 border border-rose-900/50 text-rose-300 p-3 rounded-xl text-xs">{errorMsg}</div>}

            <form onSubmit={handleSaveResult} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Select Student</label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs font-bold focus:outline-hidden"
                  >
                    {students.map((s) => (
                      <option key={s.studentId} value={s.studentId}>
                        {s.name} ({s.studentId})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Exam Term</label>
                  <select
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs font-bold focus:outline-hidden"
                  >
                    <option value="First Term">First Term</option>
                    <option value="Second Term">Second Term</option>
                    <option value="Third Term">Third Term</option>
                  </select>
                </div>
              </div>

              {/* Class Position & Overall Exam Remarks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-slate-300">Class Position</label>
                    <span className="text-[9px] font-black uppercase text-amber-300 bg-amber-500/10 px-1.5 py-0.2 rounded border border-amber-500/20">Auto-Ranked</span>
                  </div>
                  <input
                    type="text"
                    required
                    readOnly
                    value={position}
                    placeholder="Auto-calculating..."
                    className="w-full px-3.5 py-2 bg-amber-500/10 border border-amber-500/20 text-amber-300 font-black rounded-xl text-xs shadow-inner cursor-not-allowed"
                    title="Calculated automatically based on class rankings for this term"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Overall Exam Remarks</label>
                  <input
                    type="text"
                    required
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Auto-calculated from scores..."
                    className="w-full px-3.5 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs font-bold focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Subject Marks Input List */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Subject Marks Entry
                </label>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {scores.map((sc, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-[#080D24] border border-white/5 p-2 rounded-xl text-xs">
                      <div className="col-span-5 font-bold text-white">{sc.subjectName}</div>
                      <div className="col-span-3">
                        <input
                          type="number"
                          max={100}
                          min={0}
                          value={sc.obtainedMarks}
                          onChange={(e) => handleScoreChange(idx, 'obtainedMarks', e.target.value)}
                          placeholder="Obtained"
                          className="w-full px-2 py-1 bg-[#0A0F24] border border-white/10 text-white rounded font-mono font-bold focus:outline-hidden focus:border-amber-500"
                        />
                      </div>
                      <div className="col-span-2 font-mono text-slate-400 text-center">/ 100</div>
                      <div className="col-span-2 text-center font-bold text-amber-400">{sc.grade}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-[#080D24] border border-white/5 hover:text-white text-slate-300 text-xs font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold rounded-xl shadow cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save & Publish Marksheet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
