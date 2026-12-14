import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { Teacher } from '../../types';
import {
  UserCheck, UserPlus, Edit, Shield, CheckCircle2, AlertCircle, BookOpen, School, X, ArrowLeft, Trash2, ShieldAlert
} from 'lucide-react';

interface TeacherManagementProps {
  onBack?: () => void;
}

export const TeacherManagement: React.FC<TeacherManagementProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    qualification: '',
    assignedClasses: ['6-A'],
    assignedSubjects: ['Mathematics']
  });

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  const availableClasses = ['6-A', '6-B', '7-A', '7-B', '8-A', '8-B', '9-A', '9-B', '10-A', '10-B'];
  const availableSubjects = [
    'Mathematics', 'English', 'Urdu', 'General Science', 'Physics', 'Chemistry',
    'Biology', 'Computer Science', 'Computer Studies', 'Islamic Studies', 'Pakistan Studies'
  ];

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => setTeachers(store.getTeachers(user));
    refresh();
    return store.subscribe(refresh);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const handleOpenAdd = () => {
    setEditingTeacher(null);
    setFormData({
      name: '',
      email: '',
      phone: '+92 300 0000000',
      qualification: 'M.Sc. Education',
      assignedClasses: ['6-A'],
      assignedSubjects: ['Mathematics']
    });
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tch: Teacher) => {
    setEditingTeacher(tch);
    setFormData({
      name: tch.name,
      email: tch.email,
      phone: tch.phone || '',
      qualification: tch.qualification || '',
      assignedClasses: tch.assignedClasses,
      assignedSubjects: tch.assignedSubjects
    });
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsModalOpen(true);
  };

  const toggleClassSelect = (cls: string) => {
    setFormData((prev) => {
      const exists = prev.assignedClasses.includes(cls);
      const updated = exists
        ? prev.assignedClasses.filter((c) => c !== cls)
        : [...prev.assignedClasses, cls];
      return { ...prev, assignedClasses: updated };
    });
  };

  const toggleSubjectSelect = (sbj: string) => {
    setFormData((prev) => {
      const exists = prev.assignedSubjects.includes(sbj);
      const updated = exists
        ? prev.assignedSubjects.filter((s) => s !== sbj)
        : [...prev.assignedSubjects, sbj];
      return { ...prev, assignedSubjects: updated };
    });
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (formData.assignedClasses.length === 0) {
      setErrorMsg("Please select at least one assigned class section for the teacher.");
      return;
    }

    setSaving(true);
    try {
      if (editingTeacher) {
        await store.updateTeacherAssignments(
          user,
          editingTeacher.id,
          formData.assignedClasses,
          formData.assignedSubjects,
          formData.phone,
          formData.qualification,
          formData.email
        );
        setSuccessMsg("Teacher assignments updated in Firebase Realtime Database.");
      } else {
        await store.addTeacher(user, {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          qualification: formData.qualification,
          assignedClasses: formData.assignedClasses,
          assignedSubjects: formData.assignedSubjects,
          joinDate: new Date().toISOString().split('T')[0]
        });
        setSuccessMsg("New teacher registered in Firebase Realtime Database.");
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, "Operation failed."));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTeacher = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const confirmDeleteTeacher = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await store.deleteTeacher(user, deleteTarget.id);
      setSuccessMsg(`Teacher profile "${deleteTarget.name}" has been deleted from Firebase Realtime Database.`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, "Deletion failed."));
      setDeleteTarget(null);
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
          <h1 className="text-2xl font-black text-white tracking-tight">Faculty &amp; Teacher Assignments</h1>
          <p className="text-xs text-slate-300 mt-0.5 font-normal">
            Control teacher permissions by mapping specific class sections and subjects. Teachers can only access assigned students.
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" /> Register New Teacher
          </button>
        )}
      </div>

      {successMsg && !isModalOpen && (
        <div className="bg-emerald-950/20 border border-emerald-800/50 text-emerald-300 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {errorMsg && !isModalOpen && (
        <div className="bg-rose-950/20 border border-rose-800/50 text-rose-300 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-rose-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Teachers Directory Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {teachers.map((tch) => (
          <div key={tch.id} className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 shadow-sm space-y-4 hover:border-amber-500/30 transition-all">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-white text-base">{tch.name}</h3>
                <p className="text-xs text-amber-300 font-mono font-medium">{tch.email}</p>
                <p className="text-[11px] text-slate-400 mt-0.5 font-normal">{tch.qualification}</p>
              </div>

              {user?.role === 'ADMIN' && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleOpenEdit(tch)}
                    className="px-3 py-1.5 bg-[#080D24] hover:bg-[#0B1028] text-amber-400 hover:text-amber-300 rounded-lg font-bold text-xs flex items-center gap-1 border border-white/10 cursor-pointer transition-all"
                  >
                    <Edit className="w-3.5 h-3.5" /> Edit Scope
                  </button>
                  <button
                    onClick={() => handleDeleteTeacher(tch.id, tch.name)}
                    className="p-1.5 bg-rose-950/20 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 rounded-lg border border-rose-900/40 cursor-pointer transition-all"
                    title="Remove Teacher Profile"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2 border-t border-white/10 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Assigned Class Sections:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {tch.assignedClasses.map((cls) => (
                      <span key={cls} className="bg-amber-500/10 text-amber-300 font-bold px-2.5 py-0.5 rounded border border-amber-500/25">
                        Class {cls}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Assigned Subjects:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {tch.assignedSubjects.map((sbj) => (
                      <span key={sbj} className="bg-amber-500/10 text-amber-300 font-semibold px-2 py-0.5 rounded border border-amber-500/20">
                        {sbj}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-dashed border-white/10">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Contact Phone:
                  </span>
                  <span className="font-medium text-slate-300">{tch.phone || 'N/A'}</span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Portal Auth Mode:
                  </span>
                  <span className="bg-[#080D24] text-emerald-300 border border-emerald-500/20 px-2.5 py-0.5 rounded font-mono font-bold text-[11px]">
                    Email &amp; Password Auth
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#080D24] p-2.5 rounded-xl border border-white/5 text-[11px] text-slate-300 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-normal">Backend Security Guard: Strictly locked to assigned {tch.assignedClasses.join(', ')} data.</span>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Teacher Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#050817]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A0F24] border border-white/12 text-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-white">
                {editingTeacher ? `Edit Assignments for ${editingTeacher.name}` : 'Register Faculty Teacher'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && <div className="bg-rose-950/20 border border-rose-900/50 text-rose-300 p-3 rounded-xl text-xs">{errorMsg}</div>}
            {successMsg && <div className="bg-amber-500/10 border border-amber-500/20 text-amber-300 p-3 rounded-xl text-xs">{successMsg}</div>}

            <form onSubmit={handleSaveTeacher} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Teacher Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Sir Muhammad Ali"
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028] focus:border-amber-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Teacher Login Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. teacher@fgps.edu.pk"
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028] focus:border-amber-500 transition-all"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Teachers sign in with Email &amp; Password using this exact registered email address.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Contact Phone Number</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+92 300 0000000"
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028] focus:border-amber-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Professional Qualification</label>
                  <input
                    type="text"
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    placeholder="e.g. M.Sc. Mathematics, B.Ed."
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028] focus:border-amber-500 transition-all"
                  />
                </div>
              </div>

              {/* Class Section Selection Grid */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Select Assigned Class Sections (10 Sections Available):
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {availableClasses.map((cls) => {
                    const selected = formData.assignedClasses.includes(cls);
                    return (
                      <button
                        type="button"
                        key={cls}
                        onClick={() => toggleClassSelect(cls)}
                        className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          selected
                            ? 'bg-amber-500 text-slate-950 border-amber-500 shadow'
                            : 'bg-[#080D24] text-slate-300 border-white/10 hover:bg-[#0B1028]'
                        }`}
                      >
                        Class {cls}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subjects Selection Grid */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-300">
                  Select Assigned Teaching Subjects:
                </label>
                <div className="flex flex-wrap gap-2">
                  {availableSubjects.map((sbj) => {
                    const selected = formData.assignedSubjects.includes(sbj);
                    return (
                      <button
                        type="button"
                        key={sbj}
                        onClick={() => toggleSubjectSelect(sbj)}
                        className={`py-1.5 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          selected
                            ? 'bg-amber-500 text-slate-950 border-amber-500'
                            : 'bg-[#080D24] text-slate-300 border-white/10 hover:bg-[#0B1028]'
                        }`}
                      >
                        {sbj}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-[#080D24] border border-white/5 text-slate-300 hover:text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl shadow cursor-pointer transition-colors"
                >
                  {saving ? 'Saving...' : 'Save Teacher Scope'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#050817]/90 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#0A0F24] border border-rose-900/50 text-white rounded-2xl max-w-md w-full p-6 space-y-6 shadow-2xl relative">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-white">Remove Faculty Member?</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Are you absolutely sure you want to permanently delete <strong className="text-rose-400">{deleteTarget.name}</strong> from the school database?
                </p>
                <p className="text-[10px] text-rose-300 font-semibold italic">
                  This action is irreversible and will revoke their portal access.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-[#080D24] border border-white/5 text-slate-300 hover:text-white font-bold text-xs rounded-xl cursor-pointer transition-all"
              >
                Cancel, Keep Record
              </button>
              <button
                type="button"
                onClick={confirmDeleteTeacher}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer"
              >
                Permanently Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
