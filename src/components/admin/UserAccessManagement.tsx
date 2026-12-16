import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { UserProfile, Teacher, Student, UserRole } from '../../types';
import {
  Shield, UserPlus, ArrowLeft, Search, Edit, Trash2, X, Mail, Lock,
  UserCheck, GraduationCap, ShieldAlert, CheckCircle2
} from 'lucide-react';

interface UserAccessManagementProps {
  onBack?: () => void;
}

export const UserAccessManagement: React.FC<UserAccessManagementProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [portalUsers, setPortalUsers] = useState<UserProfile[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');

  // Create Account Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createRole, setCreateRole] = useState<'ADMIN' | 'TEACHER' | 'STUDENT'>('TEACHER');
  const [createName, setCreateName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');

  // Edit Role Modal
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editRole, setEditRole] = useState<UserRole>('PENDING');
  const [editTeacherId, setEditTeacherId] = useState('');
  const [editStudentId, setEditStudentId] = useState('');

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => {
      setPortalUsers(store.getPortalUsers(user));
      setTeachers(store.getTeachers(user));
      setStudents(store.getStudents(user));
    };
    refresh();
    return store.subscribe(refresh);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const openCreateModal = () => {
    setCreateRole('TEACHER');
    setCreateName('');
    setCreateEmail('');
    setCreatePassword('');
    setSelectedTeacherId(teachers[0]?.id || '');
    setSelectedStudentId(students[0]?.studentId || '');
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsCreateOpen(true);
  };

  const openEditModal = (target: UserProfile) => {
    setEditingUser(target);
    setEditRole(target.role);
    setEditTeacherId(target.teacherId || teachers[0]?.id || '');
    setEditStudentId(target.studentId || students[0]?.studentId || '');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleTeacherPickForCreate = (tchId: string) => {
    setSelectedTeacherId(tchId);
    const tch = teachers.find((t) => t.id === tchId);
    if (tch) {
      if (!createName.trim()) setCreateName(tch.name);
      if (!createEmail.trim() && tch.email) setCreateEmail(tch.email);
    }
  };

  const handleStudentPickForCreate = (stId: string) => {
    setSelectedStudentId(stId);
    const st = students.find((s) => s.studentId === stId);
    if (st) {
      if (!createName.trim()) setCreateName(st.name);
      if (!createEmail.trim() && st.email) setCreateEmail(st.email);
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const created = await store.provisionUserAccess(user, {
        name: createName,
        email: createEmail,
        password: createPassword,
        role: createRole,
        teacherId: createRole === 'TEACHER' ? selectedTeacherId : undefined,
        studentId: createRole === 'STUDENT' ? selectedStudentId : undefined,
      });
      setIsCreateOpen(false);
      setSuccessMsg(
        `Created ${created.role} login account for ${created.email}. They can now sign in with this email and password.`
      );
    } catch (err: unknown) {
      const msg = formatErrorMessage(err, 'Failed to create portal account.');
      if (msg.includes('operation-not-allowed')) {
        setErrorMsg(
          'Email/Password sign-in is disabled in Firebase Console. Enable Authentication -> Sign-in method -> Email/Password first.'
        );
      } else if (msg.includes('email-already-in-use')) {
        setErrorMsg(
          'This email already exists in Firebase Authentication. If they have signed up, find their email in the list below and click Edit Access, or ask them to sign in.'
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRoleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      await store.updatePortalUserRole(user, editingUser.uid, {
        role: editRole,
        teacherId: editRole === 'TEACHER' ? editTeacherId : undefined,
        studentId: editRole === 'STUDENT' ? editStudentId : undefined,
      });
      setSuccessMsg(`Updated ${editingUser.email} access to ${editRole}.`);
      setEditingUser(null);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, 'Failed to update user role.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await store.deletePortalUser(user, deleteTarget.uid);
      setSuccessMsg(`Removed portal access profile for ${deleteTarget.email}.`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, 'Could not remove access record.'));
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const filteredUsers = portalUsers.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.studentId || '').toLowerCase().includes(q);
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const pendingCount = portalUsers.filter((u) => u.role === 'PENDING').length;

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
          <div className="flex items-center gap-2 text-[#0A5C36] text-[11px] font-bold uppercase tracking-wider mb-1">
            <Shield className="w-4 h-4" /> Role &amp; Access Provisioning
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            Admin, Teacher &amp; Student Access Control
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Create login accounts with Email &amp; Password or grant Admin, Teacher, and Student portal access to registered users.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4 stroke-[2.5]" /> Create Portal Account
        </button>
      </div>

      {pendingCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-xl text-xs flex items-center justify-between gap-3">
          <span>
            <strong>{pendingCount}</strong> user{pendingCount === 1 ? '' : 's'} waiting for role assignment (Admin, Teacher, or Student).
          </span>
          <button
            type="button"
            onClick={() => setRoleFilter('PENDING')}
            className="px-3 py-1 bg-[#D4AF37] text-[#072B1B] font-bold rounded-lg text-[11px] cursor-pointer shrink-0"
          >
            View Pending
          </button>
        </div>
      )}

      {successMsg && !isCreateOpen && !editingUser && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button type="button" onClick={() => setSuccessMsg(null)} className="text-emerald-700 hover:text-slate-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && !isCreateOpen && !editingUser && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="text-rose-700 hover:text-slate-900 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search portal users by name, email, or student ID..."
            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 text-slate-900 rounded-lg text-xs placeholder-slate-400 focus:outline-none focus:border-[#0A5C36]"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'ALL' | UserRole)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 text-slate-900 rounded-lg text-xs font-semibold focus:outline-none focus:border-[#0A5C36]"
        >
          <option value="ALL">All Roles ({portalUsers.length})</option>
          <option value="ADMIN">Admins</option>
          <option value="TEACHER">Teachers</option>
          <option value="STUDENT">Students</option>
          <option value="PENDING">Pending Approval</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-200">
          {filteredUsers.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 italic">
              No portal accounts match the current filter.
            </div>
          ) : (
            filteredUsers.map((u) => (
              <div key={u.uid} className="p-4 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900">{u.name}</div>
                    <div className="text-[11px] text-slate-500">{u.designation || 'Portal Account'}</div>
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-0.5 rounded font-bold text-[10px] border ${
                      u.role === 'ADMIN'
                        ? 'bg-emerald-950 text-[#D4AF37] border-emerald-900'
                        : u.role === 'TEACHER'
                        ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200'
                        : u.role === 'STUDENT'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {u.role}
                  </span>
                </div>
                <div className="font-mono text-[#0A5C36] font-semibold text-[11px] break-all">{u.email}</div>
                <div className="text-slate-600 text-[11px] bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                  {u.role === 'ADMIN' && 'Full School Master Access'}
                  {u.role === 'TEACHER' && `Classes: ${(u.assignedClasses || []).join(', ') || 'None'}`}
                  {u.role === 'STUDENT' && `Student ID: ${u.studentId || 'Unlinked'} (${u.classSection || 'N/A'})`}
                  {u.role === 'PENDING' && 'Awaiting Admin Role Assignment'}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(u)}
                    className="flex-1 min-h-[40px] px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 text-[#0A5C36] rounded-lg font-bold text-xs inline-flex items-center justify-center gap-1.5 border border-slate-200 cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" /> Grant / Edit Access
                  </button>
                  {u.email.toLowerCase() !== 'hissansethi0@gmail.com' && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(u)}
                      className="min-h-[40px] min-w-[40px] p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg border border-rose-200 inline-flex items-center justify-center cursor-pointer"
                      title="Revoke Access Profile"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3">Account Holder</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
                <th className="p-3">Linked Scope</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500 italic">
                    No portal accounts match the current filter.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{u.name}</div>
                      <div className="text-[11px] text-slate-500">{u.designation || 'Portal Account'}</div>
                    </td>
                    <td className="p-3 font-mono text-[#0A5C36] font-semibold">{u.email}</td>
                    <td className="p-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded font-bold text-[10px] border ${
                          u.role === 'ADMIN'
                            ? 'bg-emerald-950 text-[#D4AF37] border-emerald-900'
                            : u.role === 'TEACHER'
                            ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200'
                            : u.role === 'STUDENT'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3 text-slate-600 text-[11px]">
                      {u.role === 'ADMIN' && 'Full School Master Access'}
                      {u.role === 'TEACHER' &&
                        `Classes: ${(u.assignedClasses || []).join(', ') || 'None'}`}
                      {u.role === 'STUDENT' &&
                        `Student ID: ${u.studentId || 'Unlinked'} (${u.classSection || 'N/A'})`}
                      {u.role === 'PENDING' && 'Awaiting Admin Role Assignment'}
                    </td>
                    <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 text-[#0A5C36] rounded-lg font-bold text-[11px] inline-flex items-center gap-1 border border-slate-200 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" /> Grant / Edit Access
                      </button>
                      {u.email.toLowerCase() !== 'hissansethi0@gmail.com' && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg border border-rose-200 inline-flex items-center cursor-pointer"
                          title="Revoke Access Profile"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Portal Account Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900">Create Portal Login Account</h2>
              <button type="button" onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Access Role *</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['ADMIN', 'TEACHER', 'STUDENT'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setCreateRole(r)}
                      className={`py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center justify-center gap-1 ${
                        createRole === r
                          ? 'bg-[#0A5C36] text-white border-[#0A5C36]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {r === 'ADMIN' && <Shield className="w-3.5 h-3.5" />}
                      {r === 'TEACHER' && <UserCheck className="w-3.5 h-3.5" />}
                      {r === 'STUDENT' && <GraduationCap className="w-3.5 h-3.5" />}
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {createRole === 'TEACHER' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Link Teacher Profile *</label>
                  <select
                    required
                    value={selectedTeacherId}
                    onChange={(e) => handleTeacherPickForCreate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                  >
                    {teachers.length === 0 ? (
                      <option value="">No teachers registered yet</option>
                    ) : (
                      teachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.assignedClasses.join(', ')})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {createRole === 'STUDENT' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Link Student Profile *</label>
                  <select
                    required
                    value={selectedStudentId}
                    onChange={(e) => handleStudentPickForCreate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                  >
                    {students.length === 0 ? (
                      <option value="">No students registered yet</option>
                    ) : (
                      students.map((s) => (
                        <option key={s.studentId} value={s.studentId}>
                          {s.name} — ID {s.studentId} (Class {s.classSection})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Sir Muhammad Ali"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Login Email Address *</label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={createEmail}
                    onChange={(e) => setCreateEmail(e.target.value)}
                    placeholder="user@domain.com"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                  />
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Only accounts created here by an Admin can access the portal. Share this email and password with the user.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Initial Password (min 6 chars) *</label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={createPassword}
                    onChange={(e) => setCreatePassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg cursor-pointer"
                >
                  {saving ? 'Creating...' : `Create ${createRole} Account`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Role Access Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-bold text-slate-900">Grant / Update Access Role</h2>
              <button type="button" onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSaveRoleEdit} className="space-y-4">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                <div className="font-bold text-slate-900">{editingUser.name}</div>
                <div className="font-mono text-[#0A5C36]">{editingUser.email}</div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Portal Role</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value as UserRole)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900"
                >
                  <option value="ADMIN">ADMIN (Full School Control)</option>
                  <option value="TEACHER">TEACHER (Assigned Classes Only)</option>
                  <option value="STUDENT">STUDENT (Own Student Dashboard)</option>
                  <option value="PENDING">PENDING (No Dashboard Access)</option>
                </select>
              </div>

              {editRole === 'TEACHER' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Teacher Profile</label>
                  <select
                    required
                    value={editTeacherId}
                    onChange={(e) => setEditTeacherId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.assignedClasses.join(', ')})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {editRole === 'STUDENT' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Assigned Student Profile</label>
                  <select
                    required
                    value={editStudentId}
                    onChange={(e) => setEditStudentId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                  >
                    {students.map((s) => (
                      <option key={s.studentId} value={s.studentId}>
                        {s.name} — ID {s.studentId} (Class {s.classSection})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Access Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-rose-200 text-slate-900 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-900">Revoke Portal Access?</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Remove portal role access record for <strong className="text-rose-700">{deleteTarget.email}</strong>?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={saving}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg cursor-pointer"
              >
                Revoke Access
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
