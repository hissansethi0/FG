import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { ClassSection, Teacher } from '../../types';
import { ChevronRight, ArrowLeft, UserCheck, X } from 'lucide-react';

interface ClassManagementProps {
  onOpenSection: (secId: string) => void;
  onBack?: () => void;
}

export const ClassManagement: React.FC<ClassManagementProps> = ({ onOpenSection, onBack }) => {
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassSection[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [savingSectionId, setSavingSectionId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => {
      setClasses(store.getClassSections());
      setTeachers(store.getTeachers(user));
    };
    refresh();
    return store.subscribe(refresh);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const handleAssignClassTeacher = async (sectionId: string, teacherId: string) => {
    const teacher = teachers.find((t) => t.id === teacherId);
    if (!teacher) return;
    setSavingSectionId(sectionId);
    setFeedback(null);
    try {
      await store.updateClassTeacher(user, sectionId, {
        teacherId: teacher.id,
        teacherName: teacher.name,
      });
      setFeedback({
        type: 'success',
        text: `Designated ${teacher.name} as Class Teacher for Class ${sectionId} (authorized for student attendance).`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: formatErrorMessage(err, `Failed to update Class Teacher for ${sectionId}.`),
      });
    } finally {
      setSavingSectionId(null);
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0A5C36] transition-colors bg-white px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#0A5C36]" />
          Back to Admin Dashboard
        </button>
      )}

      <div className="bg-[#0B2E22] text-white p-6 rounded-2xl border border-[#174A38] shadow-md space-y-1">
        <div className="flex items-center gap-2 text-[#D4AF37] text-[11px] font-bold uppercase tracking-wider">
          <UserCheck className="w-4 h-4" /> Designated Class Teacher Governance
        </div>
        <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">
          Class &amp; Section Management
        </h1>
        <p className="text-xs text-emerald-100/80">
          Assign the designated Class Teacher for each of the {classes.length || 11} sections (6-A to 10-B). Only the designated Class Teacher can mark student attendance for that section.
        </p>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-[#0A5C36]'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {classes.map((cls) => {
          const matchedTeacher = teachers.find(
            (t) =>
              t.id === cls.classTeacherId ||
              t.name.toLowerCase() === (cls.classTeacherName || '').toLowerCase()
          );

          return (
            <div
              key={cls.id}
              className="bg-white border border-slate-200 hover:border-[#0A5C36] rounded-2xl p-5 transition-all shadow-xs space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#0A5C36] border border-emerald-200 font-mono font-black text-sm flex items-center justify-center">
                    {cls.id}
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {cls.subjects.length} Subjects
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    {cls.className} — Section {cls.section}
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Current: <strong className="text-slate-800">{cls.classTeacherName || 'Unassigned'}</strong>
                  </p>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Designated Class Teacher
                  </label>
                  <select
                    disabled={savingSectionId === cls.id}
                    value={matchedTeacher?.id || ''}
                    onChange={(e) => void handleAssignClassTeacher(cls.id, e.target.value)}
                    className="w-full min-h-[38px] px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36] disabled:opacity-50"
                  >
                    <option value="">
                      {cls.classTeacherName ? `${cls.classTeacherName} (Select faculty...)` : 'Select Class Teacher...'}
                    </option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenSection(cls.id)}
                className="w-full min-h-[40px] pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#0A5C36] hover:underline cursor-pointer"
              >
                <span>Open Section Dashboard</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
