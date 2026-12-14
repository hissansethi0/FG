import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { ClassSection, Student, ExamResult, TimetableEntry, TeacherRemark } from '../../types';
import {
  School, Users, UserCheck, Calendar, Award, FileText, ArrowLeft, Plus, Search, CheckCircle2, Edit
} from 'lucide-react';

interface SectionDashboardProps {
  sectionId: string; // e.g. "6-A", "9-B"
  onBack: () => void;
}

export const SectionDashboard: React.FC<SectionDashboardProps> = ({ sectionId, onBack }) => {
  const { user } = useAuth();
  const [sectionInfo, setSectionInfo] = useState<ClassSection | undefined>(undefined);
  const [students, setStudents] = useState<Student[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [remarks, setRemarks] = useState<TeacherRemark[]>([]);
  const [isEditingTeacher, setIsEditingTeacher] = useState(false);
  const [teacherInputName, setTeacherInputName] = useState('');
  const [teacherError, setTeacherError] = useState<string | null>(null);
  const [savingTeacher, setSavingTeacher] = useState(false);

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherInputName.trim()) return;
    setTeacherError(null);
    setSavingTeacher(true);
    try {
      await store.updateClassTeacherName(user, sectionId, teacherInputName.trim());
      setIsEditingTeacher(false);
    } catch (err: unknown) {
      setTeacherError(formatErrorMessage(err, "Error updating class teacher."));
    } finally {
      setSavingTeacher(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refreshData = () => {
      setSectionInfo(store.getClassSectionById(sectionId));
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
        <h2 className="text-xl font-bold text-white">Section Dashboard ({sectionId})</h2>
        <p className="text-xs text-slate-400">Class section details loading or not found.</p>
        <button onClick={onBack} className="text-xs font-bold text-amber-400 hover:underline cursor-pointer">
          ← Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Unique Dashboard Top Banner */}
      <div className="bg-gradient-to-br from-[#050817] via-[#0A0F24] to-[#0D153A] text-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/10 space-y-5">
        <div className="flex justify-between items-center">
          <button
            onClick={onBack}
            className="px-4 py-2 bg-[#0A0F24] hover:bg-[#080D24] text-slate-200 hover:text-white text-xs font-bold rounded-full border border-white/10 flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-amber-400" /> Back to Dashboard
          </button>
          <span className="text-xs font-bold bg-amber-500/10 text-amber-300 px-3 py-1 rounded-full border border-amber-500/20 uppercase tracking-wider">
            Official Section Dashboard
          </span>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <div className="text-xs text-amber-400 font-bold uppercase tracking-wider">Class Dashboard</div>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
              {sectionInfo.className.toLowerCase().includes('class') ? sectionInfo.className : `Class ${sectionInfo.className}`} — Section {sectionInfo.section}
            </h1>
            {isEditingTeacher ? (
              <div className="mt-2 space-y-1.5 max-w-sm">
                <form onSubmit={handleSaveTeacher} className="flex items-center gap-2 bg-[#080D24] p-2 rounded-xl border border-white/10">
                  <input
                    type="text"
                    required
                    value={teacherInputName}
                    onChange={(e) => setTeacherInputName(e.target.value)}
                    placeholder="Enter Class Teacher Name"
                    className="px-3 py-1 bg-[#0A0F24] border border-white/10 text-white rounded-lg text-xs font-bold focus:outline-hidden focus:border-amber-400 w-full"
                  />
                  <button
                    type="submit"
                    disabled={savingTeacher}
                    className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    {savingTeacher ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsEditingTeacher(false); setTeacherError(null); }}
                    className="px-2.5 py-1 bg-[#0A0F24] border border-white/10 hover:text-white text-slate-300 font-bold text-xs rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
                {teacherError && <div className="text-[11px] text-rose-400">{teacherError}</div>}
              </div>
            ) : (
              <div className="text-xs text-slate-300 mt-2 flex flex-wrap items-center gap-2">
                <span>
                  Class Teacher: <strong className="text-amber-400 font-bold">{sectionInfo.classTeacherName || 'Unassigned'}</strong>
                </span>
                {user?.role === 'ADMIN' && (
                  <button
                    onClick={() => {
                      setIsEditingTeacher(true);
                      setTeacherError(null);
                      setTeacherInputName(sectionInfo.classTeacherName || '');
                    }}
                    className="px-2 py-0.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-[10px] font-black rounded border border-amber-400/20 uppercase tracking-wider transition-colors inline-flex items-center gap-1 cursor-pointer"
                    title="Change Class Teacher"
                  >
                    <Edit className="w-2.5 h-2.5 text-amber-400" /> Change
                  </button>
                )}
                <span>• Enrolled Students: {students.length}</span>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <span className="text-xs font-extrabold bg-amber-500/10 text-amber-300 px-4 py-2 rounded-full border border-amber-500/20">
              Session 2025-2026
            </span>
          </div>
        </div>
      </div>

      {/* Section Quick Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-[#0A0F24] border border-white/10 p-5 rounded-2xl shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Enrolled Students</div>
          <div className="text-3xl font-black text-white mt-1">{students.length}</div>
          <div className="text-[11px] text-amber-400 font-medium">100% Unique Student IDs</div>
        </div>

        <div className="bg-[#0A0F24] border border-white/10 p-5 rounded-2xl shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Subjects Taught</div>
          <div className="text-3xl font-black text-white mt-1">{sectionInfo.subjects.length}</div>
          <div className="text-[11px] text-slate-300 truncate">{sectionInfo.subjects.slice(0, 3).join(', ')}...</div>
        </div>

        <div className="bg-[#0A0F24] border border-white/10 p-5 rounded-2xl shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Class Results</div>
          <div className="text-3xl font-black text-white mt-1">{results.length}</div>
          <div className="text-[11px] text-amber-400 font-medium font-normal">Exam Records On File</div>
        </div>

        <div className="bg-[#0A0F24] border border-white/10 p-5 rounded-2xl shadow-sm">
          <div className="text-xs font-bold text-slate-400 uppercase">Teacher Remarks</div>
          <div className="text-3xl font-black text-white mt-1">{remarks.length}</div>
          <div className="text-[11px] text-amber-400 font-medium font-normal">Logged Progress Notes</div>
        </div>
      </div>

      {/* Section Roster */}
      <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex justify-between items-center border-b border-white/10 pb-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-amber-400" />
            Class {sectionId} Student Roster ({students.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {students.map((st) => (
            <div key={st.id} className="bg-[#080D24] border border-white/10 rounded-xl p-4 flex items-center gap-3">
              <img src={st.photoUrl} alt={st.name} className="w-12 h-12 rounded-xl object-cover border border-white/10" referrerPolicy="no-referrer" />
              <div className="space-y-0.5 text-xs">
                <div className="font-bold text-white">{st.name}</div>
                <div className="font-mono text-[11px] text-amber-400 font-bold">{st.studentId}</div>
                <div className="text-slate-400 text-[10px]">Roll: {st.rollNumber} • Guardian: {st.guardianName}</div>
                <span className="inline-block text-[10px] font-bold text-amber-300 bg-amber-500/10 px-1.5 py-0.2 rounded mt-1 border border-amber-500/10">
                  Progress: {st.academicProgress}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section Timetable Schedule */}
      <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-white flex items-center gap-2">
          <Calendar className="w-4 h-4 text-amber-400" />
          Weekly Class Schedule for Section {sectionId}
        </h2>

        {timetable.length > 0 ? (
          <div className="overflow-x-auto border border-white/10 rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#080D24] text-amber-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                <tr>
                  <th className="p-3">Day</th>
                  <th className="p-3">Time</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3">Assigned Teacher</th>
                  <th className="p-3">Room</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {timetable.map((tt) => (
                  <tr key={tt.id} className="hover:bg-[#080D24] transition-colors">
                    <td className="p-3 font-bold text-white">{tt.day}</td>
                    <td className="p-3 font-mono text-slate-300">{tt.startTime} - {tt.endTime}</td>
                    <td className="p-3 font-bold text-amber-400">{tt.subject}</td>
                    <td className="p-3 text-slate-200">{tt.teacherName}</td>
                    <td className="p-3 font-mono text-slate-400">{tt.room}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-xs text-slate-400 italic bg-[#080D24] p-4 rounded-xl text-center border border-white/5 font-normal">
            No specific timetable matrix configured for Section {sectionId} yet.
          </div>
        )}
      </div>
    </div>
  );
};
