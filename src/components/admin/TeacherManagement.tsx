import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { ALL_CLASS_SECTIONS } from '../../lib/initialData';
import { formatErrorMessage } from '../../lib/firebase';
import { Teacher } from '../../types';
import {
  UserPlus, Edit, Shield, X, ArrowLeft, Trash2, ShieldAlert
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

  const availableClasses = ALL_CLASS_SECTIONS.map((c) => c.id);
  const availableSubjects = [
    'Urdu', 'English', 'Mathematics', 'General Science', 'Computer Science',
    'Social Studies', 'Islamiyat', 'Chemistry', 'Physics', 'Biology', 'Pakistan Studies'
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

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#0B2E22] text-white p-4 sm:p-6 rounded-2xl border border-[#174A38] shadow-md">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight">Faculty &amp; Teacher Assignments</h1>
          <p className="text-xs text-emerald-100 mt-0.5 font-normal">
            Control teacher permissions by mapping specific class sections and subjects. Teachers can only access assigned students.
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <button
            onClick={handleOpenAdd}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-bold text-xs rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" /> Register New Teacher
          </button>
        )}
      </div>

      {successMsg && !isModalOpen && (
        <div className="bg-emerald-50 border border-emerald-200 text-[#0A5C36] px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between shadow-xs">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg(null)} className="text-[#0A5C36] hover:text-emerald-950 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {errorMsg && !isModalOpen && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between shadow-xs">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-rose-700 hover:text-rose-950 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Teachers Directory Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
        {teachers.map((tch) => (
          <div key={tch.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 hover:border-[rgba(10,92,54,0.42)] transition-all">
            <div className="flex flex-wrap justify-between items-start gap-3">
              <div className="min-w-0">
                <h3 className="font-display font-bold text-slate-900 text-base">{tch.name}</h3>
                <p className="text-xs text-[#0A5C36] font-mono font-semibold break-all">{tch.email}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 font-normal">{tch.qualification}</p>
              </div>

              {user?.role === 'ADMIN' && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleOpenEdit(tch)}
                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-[#0A5C36] rounded-lg font-bold text-xs flex items-center gap-1 border border-emerald-200 cursor-pointer transition-all"
                  >
                    <Edit className="w-3.5 h-3.5" /> Edit Scope
                  </button>
                  <button
                    onClick={() => handleDeleteTeacher(tch.id, tch.name)}
                    className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg border border-rose-200 cursor-pointer transition-all"
                    title="Remove Teacher Profile"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-100 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Assigned Class Sections:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {tch.assignedClasses.map((cls) => (
                      <span key={cls} className="bg-emerald-50 text-[#0A5C36] font-bold px-2.5 py-0.5 rounded border border-emerald-200">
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
                      <span key={sbj} className="bg-amber-50 text-amber-800 font-semibold px-2 py-0.5 rounded border border-amber-200">
                        {sbj}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-dashed border-slate-200">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Contact Phone:
                  </span>
                  <span className="font-medium text-slate-700">{tch.phone || 'N/A'}</span>
                </div>

                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                    Portal Auth Mode:
                  </span>
                  <span className="bg-slate-50 text-[#0A5C36] border border-emerald-200 px-2.5 py-0.5 rounded font-mono font-bold text-[11px]">
                    Email &amp; Password Auth
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-[11px] text-slate-600 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#0A5C36] shrink-0" />
              <span className="font-normal">Backend Security Guard: Strictly locked to assigned {tch.assignedClasses.join(', ')} data.</span>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Teacher Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[rgba(15,23,42,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {editingTeacher ? `Edit Assignments for ${editingTeacher.name}` : 'Register Faculty Teacher'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs font-medium">{errorMsg}</div>}
            {successMsg && <div className="bg-emerald-50 border border-emerald-200 text-[#0A5C36] p-3 rounded-xl text-xs font-medium">{successMsg}</div>}

            <form onSubmit={handleSaveTeacher} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Teacher Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Sir Muhammad Ali"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Teacher Login Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. teacher@fgps.edu.pk"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36] transition-all"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Teachers sign in with Email &amp; Password using this exact registered email address.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Contact Phone Number</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+92 300 0000000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Professional Qualification</label>
                  <input
                    type="text"
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    placeholder="e.g. M.Sc. Mathematics, B.Ed."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36] transition-all"
                  />
                </div>
              </div>

              {/* Class Section Selection Grid */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Select Assigned Class Sections ({availableClasses.length} Sections Available):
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
                            ? 'bg-[#0A5C36] text-white border-[#0A5C36] shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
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
                <label className="block text-xs font-bold text-slate-700">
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
                            ? 'bg-[#D4AF37] text-[#072B1B] border-[#C29B27] font-bold'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {sbj}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-sm cursor-pointer transition-colors"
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
        <div className="fixed inset-0 z-50 bg-[rgba(15,23,42,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
          <div className="my-auto bg-white border border-rose-200 text-slate-900 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-6 shadow-2xl relative">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-900">Remove Faculty Member?</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you absolutely sure you want to permanently delete <strong className="text-rose-700">{deleteTarget.name}</strong> from the school database?
                </p>
                <p className="text-[10px] text-rose-600 font-semibold italic">
                  This action is irreversible and will revoke their portal access.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer transition-all"
              >
                Cancel, Keep Record
              </button>
              <button
                type="button"
                onClick={confirmDeleteTeacher}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg shadow-sm transition-all cursor-pointer"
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
