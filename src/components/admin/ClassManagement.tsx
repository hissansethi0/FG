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
    <div className="space-y-6">
      {onBack && (
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors bg-white px-3 py-1.5 rounded-lg border border-slate-200/80 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
          Back to Admin Dashboard
        </button>
      )}

      <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Class & Section Management</h1>
          <p className="text-xs text-slate-500">
            Overview of all 10 active class sections (6-A to 10-B) and assigned class teachers.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {classes.map((cls) => (
          <div
            key={cls.id}
            onClick={() => onOpenSection(cls.id)}
            className="bg-white border border-slate-200 hover:border-blue-500 rounded-2xl p-5 transition-all shadow-sm cursor-pointer group space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 font-black text-lg flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              {cls.id}
            </div>

            <div>
              <h3 className="font-bold text-slate-900 text-sm group-hover:text-blue-600">{cls.className}</h3>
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

            <div className="pt-2 flex items-center justify-between text-xs font-bold text-blue-600">
              <span>Open Dashboard</span>
              <ChevronRight className="w-4 h-4" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
