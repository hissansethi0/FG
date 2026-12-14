import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { Student, AcademicProgressStatus } from '../../types';
import { uploadToCloudinary } from '../../lib/cloudinary';
import {
  Users, UserPlus, Search, Filter, Edit, Trash2, Camera, Upload,
  CheckCircle2, AlertCircle, ShieldAlert, FileText, Award, X, ArrowLeft
} from 'lucide-react';

interface StudentManagementProps {
  onBack?: () => void;
}

export const StudentManagement: React.FC<StudentManagementProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSection, setFilterSection] = useState('ALL');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  
  // Form State
  const [formData, setFormData] = useState({
    name: '',
    guardianName: '',
    classSection: '6-A',
    rollNumber: '',
    dateOfBirth: '2014-01-01',
    admissionDate: '2020-04-01',
    academicSession: '2025-2026',
    photoUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
    verifiedPin: '1234',
    email: '',
    academicProgress: 'Good' as AcademicProgressStatus,
    status: 'active' as 'active' | 'deactivated',
    subjectsStr: 'Mathematics, English, Urdu, General Science, Computer Studies, Islamic Studies'
  });

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => setStudents(store.getStudents(user));
    refresh();
    return store.subscribe(refresh);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const handleOpenAddModal = () => {
    setEditingStudent(null);
    setFormData({
      name: '',
      guardianName: '',
      classSection: '6-A',
      rollNumber: String(students.length + 1).padStart(2, '0'),
      dateOfBirth: '2014-01-01',
      admissionDate: '2020-04-01',
      academicSession: '2025-2026',
      photoUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
      verifiedPin: '1234',
      email: '',
      academicProgress: 'Good',
      status: 'active',
      subjectsStr: 'Mathematics, English, Urdu, General Science, Computer Studies, Islamic Studies'
    });
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (st: Student) => {
    setEditingStudent(st);
    setFormData({
      name: st.name,
      guardianName: st.guardianName,
      classSection: st.classSection,
      rollNumber: st.rollNumber,
      dateOfBirth: st.dateOfBirth,
      admissionDate: st.admissionDate,
      academicSession: st.academicSession,
      photoUrl: st.photoUrl,
      verifiedPin: st.verifiedPin || '1234',
      email: st.email || '',
      academicProgress: st.academicProgress,
      status: st.status,
      subjectsStr: st.subjects.join(', ')
    });
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsModalOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setUploadingPhoto(true);
    try {
      const photoUrl = await uploadToCloudinary(file);
      setFormData((prev) => ({ ...prev, photoUrl }));
      setSuccessMsg("Photo uploaded successfully!");
    } catch (err: unknown) {
      setErrorMsg("Photo upload failed: " + formatErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const [classId, section] = formData.classSection.split('-');
    const subjects = formData.subjectsStr.split(',').map((s) => s.trim()).filter(Boolean);
    const cleanEmail = formData.email.trim().toLowerCase() || undefined;

    setSaving(true);
    try {
      if (editingStudent) {
        await store.updateStudent(user, editingStudent.id, {
          name: formData.name,
          guardianName: formData.guardianName,
          classId: classId || '6',
          section: section || 'A',
          classSection: formData.classSection,
          rollNumber: formData.rollNumber,
          dateOfBirth: formData.dateOfBirth,
          admissionDate: formData.admissionDate,
          academicSession: formData.academicSession,
          photoUrl: formData.photoUrl,
          verifiedPin: formData.verifiedPin,
          email: cleanEmail,
          academicProgress: formData.academicProgress,
          status: formData.status,
          subjects
        });
        setSuccessMsg("Student profile updated in Firebase Realtime Database.");
      } else {
        const newSt = await store.addStudent(user, {
          name: formData.name,
          guardianName: formData.guardianName,
          classId: classId || '6',
          section: section || 'A',
          classSection: formData.classSection,
          rollNumber: formData.rollNumber,
          dateOfBirth: formData.dateOfBirth,
          admissionDate: formData.admissionDate,
          academicSession: formData.academicSession,
          photoUrl: formData.photoUrl,
          verifiedPin: formData.verifiedPin,
          email: cleanEmail,
          academicProgress: formData.academicProgress,
          status: formData.status,
          subjects
        });
        setSuccessMsg(`Student created in Firebase Realtime Database with unique ID ${newSt.studentId}`);
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, "Failed to save student record."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await store.deleteStudent(user, deleteTarget.id);
      setSuccessMsg(`Student profile for "${deleteTarget.name}" has been deleted from Firebase Realtime Database.`);
      setDeleteTarget(null);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, "Failed to delete student."));
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const filteredStudents = students.filter((st) => {
    const matchesSearch =
      st.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      st.studentId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      st.guardianName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSection = filterSection === 'ALL' || st.classSection === filterSection;
    return matchesSearch && matchesSection;
  });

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
          <h1 className="text-2xl font-black text-white tracking-tight">Student Profile Directory</h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Manage student records, secure profile photo uploads, unique Student IDs, and class section assignments.
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <button
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" /> Add New Student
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

      {/* Filters & Search */}
      <div className="bg-[#0A0F24] p-4 rounded-2xl border border-white/10 shadow-sm flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Student Name, ID e.g. 950123 or Guardian..."
            className="w-full pl-9 pr-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={filterSection}
            onChange={(e) => setFilterSection(e.target.value)}
            className="px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs font-semibold focus:outline-hidden"
          >
            <option value="ALL">All 10 Sections</option>
            {['6-A', '6-B', '7-A', '7-B', '8-A', '8-B', '9-A', '9-B', '10-A', '10-B'].map((sec) => (
              <option key={sec} value={sec}>Section {sec}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Student Cards Table / Grid */}
      <div className="bg-[#0A0F24] border border-white/10 rounded-2xl overflow-hidden shadow-sm">
        {/* Mobile Grid Layout */}
        <div className="block md:hidden divide-y divide-white/10">
          {filteredStudents.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-xs italic font-normal">No student records found.</div>
          ) : (
            filteredStudents.map((st) => (
              <div key={st.id} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={st.photoUrl}
                      alt={st.name}
                      className="w-12 h-12 rounded-xl object-cover border border-white/10 shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="font-bold text-white text-sm">{st.name}</h4>
                      <p className="text-[11px] text-slate-400 font-mono">Roll: {st.rollNumber}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditModal(st)}
                      className="p-2 text-amber-400 hover:bg-[#080D24] rounded-xl cursor-pointer transition-colors"
                      title="Edit Student Profile"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    {user?.role === 'ADMIN' && (
                      <button
                        onClick={() => handleDelete(st.id, st.name)}
                        className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-xl cursor-pointer transition-colors"
                        title="Delete Student Record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-white/10">
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Student ID</span>
                    <span className="font-mono font-bold text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 inline-block mt-0.5">
                      {st.studentId}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Class &amp; Section</span>
                    <span className="font-bold text-slate-200 inline-block mt-1">Class {st.classSection}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Guardian</span>
                    <span className="text-slate-200 font-medium inline-block mt-1">{st.guardianName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Verification &amp; Login</span>
                    <span className="text-slate-200 font-semibold block mt-0.5 font-mono text-[10px] truncate">
                      PIN: <span className="bg-[#080D24] border border-white/10 px-1 py-0.5 rounded text-white font-bold">{st.verifiedPin || '1234'}</span>
                    </span>
                    {st.email && (
                      <span className="text-amber-300/90 block text-[10px] font-mono truncate mt-0.5">{st.email}</span>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table Layout */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#080D24] text-amber-400 uppercase text-[10px] tracking-wider border-b border-white/10">
              <tr>
                <th className="p-3">Student Info</th>
                <th className="p-3">Student ID</th>
                <th className="p-3">Class &amp; Section</th>
                <th className="p-3">Portal Access &amp; PIN</th>
                <th className="p-3">Guardian</th>
                <th className="p-3">Academic Progress</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredStudents.map((st) => (
                <tr key={st.id} className="hover:bg-[#080D24] transition-colors">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={st.photoUrl}
                        alt={st.name}
                        className="w-10 h-10 rounded-lg object-cover border border-white/10"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <div className="font-bold text-white text-sm">{st.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">Roll: {st.rollNumber}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <span className="font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                      {st.studentId}
                    </span>
                  </td>
                  <td className="p-3 font-semibold text-slate-200">
                    Class {st.classSection}
                  </td>
                  <td className="p-3 font-mono text-[11px]">
                    <div className="text-slate-200 font-bold">PIN: <span className="bg-[#080D24] border border-white/10 px-1.5 py-0.25 rounded text-white font-bold">{st.verifiedPin || '1234'}</span></div>
                    <div className="text-slate-400 text-[10px] mt-0.5 truncate max-w-[160px]">{st.email || 'ID + DOB Verification'}</div>
                  </td>
                  <td className="p-3 text-slate-300">{st.guardianName}</td>
                  <td className="p-3">
                    <span className={`inline-block px-2.5 py-0.5 rounded font-bold text-[10px] border ${
                      st.academicProgress === 'Outstanding' ? 'bg-purple-950/20 text-purple-300 border-purple-900/50' :
                      st.academicProgress === 'Excellent' ? 'bg-amber-500/10 text-amber-300 border-amber-500/20' :
                      st.academicProgress === 'Good' ? 'bg-amber-500/10 text-amber-300 border-amber-500/20' :
                      'bg-rose-950/20 text-rose-300 border-rose-900/50'
                    }`}>
                      {st.academicProgress}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      st.status === 'active' ? 'bg-amber-500/10 text-amber-300 border border-amber-500/20' : 'bg-slate-800 text-slate-400 border border-white/5'
                    }`}>
                      {st.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-1 shrink-0">
                    <button
                      onClick={() => handleOpenEditModal(st)}
                      className="p-1.5 text-amber-400 hover:bg-[#080D24] rounded cursor-pointer transition-colors inline-block"
                      title="Edit Student Profile"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    {user?.role === 'ADMIN' && (
                      <button
                        onClick={() => handleDelete(st.id, st.name)}
                        className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded cursor-pointer transition-colors inline-block"
                        title="Delete Student Record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#050817]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A0F24] border border-white/12 text-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-white">
                {editingStudent ? `Edit Student Profile (${editingStudent.studentId})` : 'Register New Student'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="bg-rose-950/20 border border-rose-900/50 text-rose-300 p-3 rounded-xl text-xs">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="bg-amber-500/10 border border-amber-500/20 text-amber-300 p-3 rounded-xl text-xs">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleSaveStudent} className="space-y-4">
              {/* Photo Upload Section */}
              <div className="flex items-center gap-4 bg-[#080D24] p-4 rounded-xl border border-white/10">
                <img
                  src={formData.photoUrl}
                  alt="Preview"
                  className="w-16 h-16 rounded-xl object-cover border-2 border-white/10"
                  referrerPolicy="no-referrer"
                />
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-300">
                    Student Profile Photo
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0A0F24] border border-white/10 hover:border-amber-500/30 text-slate-200 hover:text-white font-bold text-xs rounded-lg transition-colors shadow-xs">
                    <Upload className="w-3.5 h-3.5 text-amber-400" />
                    {uploadingPhoto ? "Uploading..." : "Upload New Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[10px] text-slate-400">Supports standard JPEG, PNG, or WEBP images.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Ahmad Khan"
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028] focus:border-amber-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Father / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.guardianName}
                    onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                    placeholder="e.g. Tariq Khan"
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028] focus:border-amber-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Class Section *</label>
                  <select
                    value={formData.classSection}
                    onChange={(e) => setFormData({ ...formData, classSection: e.target.value })}
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-hidden"
                  >
                    {['6-A', '6-B', '7-A', '7-B', '8-A', '8-B', '9-A', '9-B', '10-A', '10-B'].map((sec) => (
                      <option key={sec} value={sec}>Class {sec}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Roll Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.rollNumber}
                    onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                    placeholder="e.g. 01"
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs font-mono text-white placeholder-slate-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Academic Session *</label>
                  <input
                    type="text"
                    required
                    value={formData.academicSession}
                    onChange={(e) => setFormData({ ...formData, academicSession: e.target.value })}
                    placeholder="2025-2026"
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Enrolled Subjects (Comma separated)</label>
                <input
                  type="text"
                  value={formData.subjectsStr}
                  onChange={(e) => setFormData({ ...formData, subjectsStr: e.target.value })}
                  className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white focus:outline-hidden focus:bg-[#0B1028]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Academic Progress</label>
                  <select
                    value={formData.academicProgress}
                    onChange={(e) => setFormData({ ...formData, academicProgress: e.target.value as any })}
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white font-bold focus:outline-hidden"
                  >
                    <option value="Outstanding">Outstanding</option>
                    <option value="Excellent">Excellent</option>
                    <option value="Good">Good</option>
                    <option value="Needs Improvement">Needs Improvement</option>
                    <option value="At Risk">At Risk</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Profile Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white font-bold focus:outline-hidden"
                  >
                    <option value="active">Active</option>
                    <option value="deactivated">Deactivated</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Student Portal Login Email (Optional)</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. ahmad.student@gmail.com"
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs font-mono text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028]"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Links Email &amp; Password sign-in to this student&apos;s private dashboard.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Result Verification PIN</label>
                  <input
                    type="text"
                    value={formData.verifiedPin}
                    onChange={(e) => setFormData({ ...formData, verifiedPin: e.target.value })}
                    placeholder="e.g. 1234"
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs font-mono text-white focus:outline-hidden focus:bg-[#0B1028]"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Used alongside Date of Birth on Check Results.</p>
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
                  disabled={saving || uploadingPhoto}
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl shadow cursor-pointer transition-colors"
                >
                  {saving ? 'Saving...' : editingStudent ? 'Save Profile Updates' : 'Create & Generate Student ID'}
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
                <h3 className="font-bold text-base text-white">Delete Student Profile?</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Are you absolutely sure you want to permanently delete <strong className="text-rose-400">{deleteTarget.name}</strong> from the school registry?
                </p>
                <p className="text-[10px] text-rose-300 font-semibold italic">
                  This action is irreversible and will purge all related grades, scores, and timetables.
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
                onClick={confirmDelete}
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
