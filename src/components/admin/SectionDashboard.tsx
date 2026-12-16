import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { ClassSection, Student, ExamResult, TimetableEntry, TeacherRemark, Teacher } from '../../types';
import { Users, Calendar, ArrowLeft, Edit } from 'lucide-react';

interface SectionDashboardProps {
  sectionId: string;
  onBack: () => void;
}

export const SectionDashboard: React.FC<SectionDashboardProps> = ({ sectionId, onBack }) => {
  const { user } = useAuth();
  const [sectionInfo, setSectionInfo] = useState<ClassSection | undefined>(undefined);
  const [students, setStudents] = useState<Student[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [remarks, setRemarks] = useState<TeacherRemark[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isEditingTeacher, setIsEditingTeacher] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [teacherInputName, setTeacherInputName] = useState('');
  const [teacherError, setTeacherError] = useState<string | null>(null);
  const [savingTeacher, setSavingTeacher] = useState(false);

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenTeacher = teachers.find((t) => t.id === selectedTeacherId);
    const finalName = (chosenTeacher?.name || teacherInputName).trim();
    if (!finalName) {
      setTeacherError('Please select a faculty member or enter a Class Teacher name.');
      return;
    }
    setTeacherError(null);
    setSavingTeacher(true);
    try {
      await store.updateClassTeacher(user, sectionId, {
        teacherId: chosenTeacher?.id,
        teacherName: finalName,
      });
      setIsEditingTeacher(false);
    } catch (err: unknown) {
      setTeacherError(formatErrorMessage(err, 'Error updating class teacher.'));
    } finally {
      setSavingTeacher(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refreshData = () => {
      setSectionInfo(store.getClassSectionById(sectionId));
      setTeachers(store.getTeachers(user));
      const allStudents = store.getStudents(user);
      setStudents(allStudents.filter((s) => s.classSection === sectionId));
      setResults(store.getResultsForClass(user, sectionId));
      setTimetable(store.getTimetableForClass(sectionId));

      const allRemarks: TeacherRemark[] = [];
      allStudents.filter((s) => s.classSection === sectionId).forEach((st) => {
        allRemarks.push(...store.getRemarksForStudent(st.studentId));
      });
      setRemarks(allRemarks);
    };

    refreshData();
    return store.subscribe(refreshData);
  }, [sectionId, user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  if (!sectionInfo) {
    return (
      <div className="p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Section Dashboard ({sectionId})</h2>
        <p className="text-xs text-slate-500">Class section details loading or not found.</p>
        <button type="button" onClick={onBack} className="text-xs font-bold text-[#0A5C36] hover:underline cursor-pointer">
          ← Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 text-slate-900">
      {/* Section Header */}
      <div className="bg-[#0B2E22] text-white rounded-2xl p-4 sm:p-8 shadow-lg border border-[#174A38] space-y-5">
        <div className="flex justify-between items-center">
          <button
            type="button"
            onClick={onBack}
            className="px-3.5 py-2 bg-[rgba(255,255,255,0.10)] hover:bg-[rgba(255,255,255,0.20)] text-white text-xs font-bold rounded-lg border border-[rgba(255,255,255,0.18)] flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF37]" /> Back to Dashboard
          </button>
          <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider">
            Official Section Dashboard
          </span>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <div className="text-xs text-[#D4AF37] font-bold uppercase tracking-wider">Class Dashboard</div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
              {sectionInfo.className.toLowerCase().includes('class') ? sectionInfo.className : `Class ${sectionInfo.className}`} — Section {sectionInfo.section}
            </h1>
            {isEditingTeacher ? (
              <div className="mt-2 space-y-2 max-w-lg">
                <form onSubmit={handleSaveTeacher} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 bg-[rgba(255,255,255,0.10)] p-2.5 rounded-xl border border-[rgba(255,255,255,0.18)]">
                  <select
                    value={selectedTeacherId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedTeacherId(val);
                      const found = teachers.find((t) => t.id === val);
                      if (found) setTeacherInputName(found.name);
                    }}
                    className="px-3 py-2 bg-white border border-slate-300 text-slate-900 rounded-lg text-xs font-bold focus:outline-none flex-1 min-h-[38px]"
                  >
                    <option value="">-- Select Registered Faculty (Recommended) --</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.assignedClasses.join(', ') || 'Faculty'})
                      </option>
                    ))}
                  </select>
                  {!selectedTeacherId && (
                    <input
                      type="text"
                      value={teacherInputName}
                      onChange={(e) => setTeacherInputName(e.target.value)}
                      placeholder="Or enter name manually"
                      className="px-3 py-2 bg-white border border-slate-300 text-slate-900 rounded-lg text-xs font-bold focus:outline-none flex-1 min-h-[38px]"
                    />
                  )}
                  <div className="flex gap-1.5">
                    <button
                      type="submit"
                      disabled={savingTeacher}
                      className="px-3 py-2 min-h-[38px] bg-[#D4AF37] hover:bg-[#C29B27] disabled:opacity-50 text-[#072B1B] font-bold text-xs rounded-lg transition-colors cursor-pointer"
                    >
                      {savingTeacher ? 'Saving...' : 'Save'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setIsEditingTeacher(false); setTeacherError(null); }}
                      className="px-3 py-2 min-h-[38px] bg-[rgba(255,255,255,0.15)] hover:bg-[rgba(255,255,255,0.25)] text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
                {teacherError && <div className="text-[11px] text-rose-300">{teacherError}</div>}
              </div>
            ) : (
              <div className="text-xs text-emerald-100 mt-2 flex flex-wrap items-center gap-2">
                <span>
                  Designated Class Teacher (Student Attendance):{' '}
                  <strong className="text-[#D4AF37] font-bold">{sectionInfo.classTeacherName || 'Unassigned'}</strong>
                </span>
                {user?.role === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingTeacher(true);
                      setTeacherError(null);
                      const matched = teachers.find(
                        (t) =>
                          t.id === sectionInfo.classTeacherId ||
                          t.name.toLowerCase() === (sectionInfo.classTeacherName || '').toLowerCase()
                      );
                      setSelectedTeacherId(matched?.id || '');
                      setTeacherInputName(sectionInfo.classTeacherName || '');
                    }}
                    className="px-2.5 py-1 bg-[rgba(255,255,255,0.10)] hover:bg-[rgba(255,255,255,0.20)] text-[#D4AF37] text-[10px] font-black rounded border border-[rgba(255,255,255,0.18)] uppercase tracking-wider transition-colors inline-flex items-center gap-1 cursor-pointer"
                    title="Assign Designated Class Teacher"
                  >
                    <Edit className="w-2.5 h-2.5" /> Assign / Change
                  </button>
                )}
                <span>• Enrolled Students: {students.length}</span>
              </div>
            )}
          </div>

          <div className="text-xs font-extrabold text-[#D4AF37] uppercase tracking-wider">
            Session 2025-2026
          </div>
        </div>
      </div>

      {/* Section Quick Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 p-3.5 sm:p-5 rounded-xl shadow-xs">
          <div className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase">Enrolled Students</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 font-mono">{students.length}</div>
          <div className="text-[11px] text-[#0A5C36] font-medium">Unique Student IDs</div>
        </div>

        <div className="bg-white border border-slate-200 p-3.5 sm:p-5 rounded-xl shadow-xs">
          <div className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase">Subjects Taught</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 font-mono">{sectionInfo.subjects.length}</div>
          <div className="text-[11px] text-slate-600 truncate">{sectionInfo.subjects.slice(0, 3).join(', ')}...</div>
        </div>

        <div className="bg-white border border-slate-200 p-3.5 sm:p-5 rounded-xl shadow-xs">
          <div className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase">Class Results</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 font-mono">{results.length}</div>
          <div className="text-[11px] text-[#0A5C36] font-medium">Exam Records On File</div>
        </div>

        <div className="bg-white border border-slate-200 p-3.5 sm:p-5 rounded-xl shadow-xs">
          <div className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase">Teacher Remarks</div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 font-mono">{remarks.length}</div>
          <div className="text-[11px] text-[#0A5C36] font-medium">Logged Progress Notes</div>
        </div>
      </div>

      {/* Section Roster */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-slate-200 pb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0A5C36]" />
            Class {sectionId} Student Roster ({students.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {students.map((st) => (
            <div key={st.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center gap-3">
              {st.photoUrl ? (
                <img src={st.photoUrl} alt={st.name} className="w-12 h-12 rounded-lg object-cover border border-slate-200" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-[#0A5C36] text-white font-bold flex items-center justify-center shrink-0">
                  {st.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="space-y-0.5 text-xs">
                <div className="font-bold text-slate-900">{st.name}</div>
                <div className="font-mono text-[11px] text-[#0A5C36] font-bold">{st.studentId}</div>
                <div className="text-slate-500 text-[10px]">Roll: {st.rollNumber} • Guardian: {st.guardianName}</div>
                <span className="inline-block text-[10px] font-bold text-[#0A5C36] mt-1">
                  Progress: {st.academicProgress}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section Timetable Schedule */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#0A5C36]" />
          Weekly Class Schedule for Section {sectionId}
        </h2>

        {timetable.length > 0 ? (
          <>
            <div className="md:hidden space-y-2.5">
              {timetable.map((tt) => (
                <div key={tt.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{tt.day}</span>
                    <span className="font-mono text-[11px] text-slate-600">{tt.startTime} - {tt.endTime}</span>
                  </div>
                  <div className="font-bold text-[#0A5C36]">{tt.subject}</div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                    <span>{tt.teacherName}</span>
                    <span className="font-mono text-slate-500">{tt.room}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3">Day</th>
                    <th className="p-3">Time</th>
                    <th className="p-3">Subject</th>
                    <th className="p-3">Assigned Teacher</th>
                    <th className="p-3">Room</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {timetable.map((tt) => (
                    <tr key={tt.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3 font-bold text-slate-900">{tt.day}</td>
                      <td className="p-3 font-mono text-slate-600">{tt.startTime} - {tt.endTime}</td>
                      <td className="p-3 font-bold text-[#0A5C36]">{tt.subject}</td>
                      <td className="p-3 text-slate-800">{tt.teacherName}</td>
                      <td className="p-3 font-mono text-slate-500">{tt.room}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="text-xs text-slate-500 italic bg-slate-50 p-4 rounded-xl text-center border border-slate-200 font-normal">
            No specific timetable matrix configured for Section {sectionId} yet.
          </div>
        )}
      </div>
    </div>
  );
};
