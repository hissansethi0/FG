import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { ClassSection, Teacher } from '../../types';
import { School, UserCheck, ChevronRight, Plus, CheckCircle2, ArrowLeft } from 'lucide-react';

interface ClassManagementProps {
  onOpenSection: (secId: string) => void;
  onBack?: () => void;
}

export const ClassManagement: React.FC<ClassManagementProps> = ({ onOpenSection, onBack }) => {
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassSection[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);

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

  return (
    <div className="space-y-6 text-slate-900">
      {onBack && (
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0A5C36] transition-colors bg-white px-3.5 py-2 rounded-lg border border-slate-200 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#0A5C36]" />
          Back to Admin Dashboard
        </button>
      )}

      <div className="flex justify-between items-center bg-[#0B2E22] text-white p-6 rounded-2xl border border-[#174A38] shadow-md">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">Class &amp; Section Management</h1>
          <p className="text-xs text-emerald-100/80 mt-0.5">
            Overview of all {classes.length || 11} active class sections (6-A to 10-B) and assigned class teachers.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {classes.map((cls) => (
          <div
            key={cls.id}
            onClick={() => onOpenSection(cls.id)}
            className="bg-white border border-slate-200 hover:border-[#0A5C36] rounded-2xl p-5 transition-all shadow-xs cursor-pointer group space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#0A5C36] border border-emerald-200 font-black text-base flex items-center justify-center group-hover:bg-[#0A5C36] group-hover:text-white group-hover:border-[#0A5C36] transition-colors">
              {cls.id}
            </div>

            <div>
              <h3 className="font-bold text-slate-900 text-sm group-hover:text-[#0A5C36]">{cls.className}</h3>
              <p className="text-xs text-slate-500">Section {cls.section}</p>
            </div>

            <div className="pt-2 border-t border-slate-100 text-xs space-y-1">
              <div className="text-slate-600">
                Class Teacher: <strong className="text-slate-900">{cls.classTeacherName || 'Unassigned'}</strong>
              </div>
              <div className="text-slate-500 text-[11px]">
                {cls.subjects.length} Subjects Enrolled
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between text-xs font-bold text-[#0A5C36]">
              <span>Open Dashboard</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
