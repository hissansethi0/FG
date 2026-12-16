import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { ALL_CLASS_SECTIONS, getDefaultSubjectsForClass, isSeniorClassSection } from '../../lib/initialData';
import { formatErrorMessage } from '../../lib/firebase';
import { Student, AcademicProgressStatus } from '../../types';
import { uploadToCloudinary } from '../../lib/cloudinary';
import {
  UserPlus, Search, Filter, Edit, Trash2, Upload,
  ShieldAlert, X, ArrowLeft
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
    customStudentId: '',
    admissionNumber: '',
    electiveGroup: 'Computer Science' as 'Computer Science' | 'Biology',
    academicProgress: 'Good' as AcademicProgressStatus,
    status: 'active' as 'active' | 'deactivated',
    subjectsStr: getDefaultSubjectsForClass('6-A').join(', ')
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
      customStudentId: '',
      admissionNumber: '',
      electiveGroup: 'Computer Science',
      academicProgress: 'Good',
      status: 'active',
      subjectsStr: getDefaultSubjectsForClass('6-A').join(', ')
    });
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (st: Student) => {
    setEditingStudent(st);
    const inferredElective: 'Computer Science' | 'Biology' =
      st.electiveGroup || (st.subjects.includes('Biology') && !st.subjects.includes('Computer Science') ? 'Biology' : 'Computer Science');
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
      customStudentId: st.studentId,
      admissionNumber: st.admissionNumber || '',
      electiveGroup: inferredElective,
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
          admissionNumber: formData.admissionNumber.trim() || undefined,
          electiveGroup: isSeniorClassSection(formData.classSection) ? formData.electiveGroup : undefined,
          academicProgress: formData.academicProgress,
          status: formData.status,
          subjects
        });
        setSuccessMsg("Student profile updated in Firebase Realtime Database.");
      } else {
        const newSt = await store.addStudent(user, {
          customStudentId: formData.customStudentId.trim() || undefined,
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
          admissionNumber: formData.admissionNumber.trim() || undefined,
          admissionType: formData.admissionNumber.trim() || formData.customStudentId.trim() ? 'old_record' : 'new_admission',
          electiveGroup: isSeniorClassSection(formData.classSection) ? formData.electiveGroup : undefined,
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
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight">Student Profile Directory</h1>
          <p className="text-xs text-emerald-100 mt-0.5">
            Manage student records, secure profile photo uploads, unique Student IDs, and class section assignments.
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <button
            onClick={handleOpenAddModal}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-bold text-xs rounded-lg shadow-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <UserPlus className="w-4 h-4 stroke-[2.5]" /> Add New Student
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

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Student Name, ID e.g. 950123 or Guardian..."
            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl text-xs placeholder-slate-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-[rgba(10,92,54,0.20)] focus:border-[#0A5C36]"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#0A5C36] shrink-0" />
          <select
            value={filterSection}
            onChange={(e) => setFilterSection(e.target.value)}
            className="w-full sm:w-auto min-h-[40px] px-3 py-2.5 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl text-xs font-semibold focus:outline-hidden focus:border-[#0A5C36]"
          >
            <option value="ALL">All {ALL_CLASS_SECTIONS.length} Sections</option>
            {ALL_CLASS_SECTIONS.map((cls) => (
              <option key={cls.id} value={cls.id}>Section {cls.id}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Student Cards Table / Grid */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {/* Mobile Grid Layout */}
        <div className="block md:hidden divide-y divide-slate-200">
          {filteredStudents.length === 0 ? (
            <div className="p-6 text-center text-slate-500 text-xs italic font-normal">No student records found.</div>
          ) : (
            filteredStudents.map((st) => (
              <div key={st.id} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={st.photoUrl}
                      alt={st.name}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 shadow-xs"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{st.name}</h4>
                      <p className="text-[11px] text-slate-500 font-mono">Roll: {st.rollNumber}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditModal(st)}
                      className="p-2 text-[#0A5C36] hover:bg-emerald-50 rounded-xl cursor-pointer transition-colors"
                      title="Edit Student Profile"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    {user?.role === 'ADMIN' && (
                      <button
                        onClick={() => handleDelete(st.id, st.name)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl cursor-pointer transition-colors"
                        title="Delete Student Record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100">
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Student ID</span>
                    <span className="font-mono font-bold text-[#0A5C36] bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 inline-block mt-0.5">
                      {st.studentId}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Class &amp; Section</span>
                    <span className="font-bold text-slate-800 inline-block mt-1">Class {st.classSection}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Guardian</span>
                    <span className="text-slate-700 font-medium inline-block mt-1">{st.guardianName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[9px] uppercase font-bold tracking-wider">Verification &amp; Login</span>
                    <span className="text-slate-700 font-semibold block mt-0.5 font-mono text-[10px] truncate">
                      PIN: <span className="bg-slate-100 border border-slate-200 px-1 py-0.5 rounded text-slate-900 font-bold">{st.verifiedPin || '1234'}</span>
                    </span>
                    {st.email && (
                      <span className="text-[#0A5C36] block text-[10px] font-mono truncate mt-0.5">{st.email}</span>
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
            <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider border-b border-[#074227]">
              <tr>
                <th className="p-3.5">Student Info</th>
                <th className="p-3.5">Student ID</th>
                <th className="p-3.5">Class &amp; Section</th>
                <th className="p-3.5">Portal Access &amp; PIN</th>
                <th className="p-3.5">Guardian</th>
                <th className="p-3.5">Academic Progress</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredStudents.map((st) => (
                <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={st.photoUrl}
                        alt={st.name}
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{st.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">Roll: {st.rollNumber}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3.5">
                    <span className="font-mono font-bold text-[#0A5C36] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {st.studentId}
                    </span>
                  </td>
                  <td className="p-3.5 font-semibold text-slate-800">
                    Class {st.classSection}
                  </td>
                  <td className="p-3.5 font-mono text-[11px]">
                    <div className="text-slate-700 font-bold">
                      PIN: <span className="bg-slate-100 border border-slate-200 px-1.5 py-0.25 rounded text-slate-900 font-bold">{st.verifiedPin || '1234'}</span>
                    </div>
                    <div className="text-slate-500 text-[10px] mt-0.5 truncate max-w-[160px]">{st.email || 'ID + DOB Verification'}</div>
                  </td>
                  <td className="p-3.5 text-slate-700">{st.guardianName}</td>
                  <td className="p-3.5">
                    <span className={`inline-block px-2.5 py-0.5 rounded font-bold text-[10px] border ${
                      st.academicProgress === 'Outstanding' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                      st.academicProgress === 'Excellent' ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200' :
                      st.academicProgress === 'Good' ? 'bg-slate-100 text-slate-700 border-slate-200' :
                      'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>
                      {st.academicProgress}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                      st.status === 'active'
                        ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}>
                      {st.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-1 shrink-0">
                    <button
                      onClick={() => handleOpenEditModal(st)}
                      className="p-1.5 text-[#0A5C36] hover:bg-emerald-50 rounded cursor-pointer transition-colors inline-block"
                      title="Edit Student Profile"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    {user?.role === 'ADMIN' && (
                      <button
                        onClick={() => handleDelete(st.id, st.name)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer transition-colors inline-block"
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
        <div className="fixed inset-0 z-50 bg-[rgba(15,23,42,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-6 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {editingStudent ? `Edit Student Profile (${editingStudent.studentId})` : 'Register New Student'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs font-medium">
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="bg-emerald-50 border border-emerald-200 text-[#0A5C36] p-3 rounded-xl text-xs font-medium">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleSaveStudent} className="space-y-4">
              {/* Photo Upload Section */}
              <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <img
                  src={formData.photoUrl}
                  alt="Preview"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200 bg-white"
                  referrerPolicy="no-referrer"
                />
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Student Profile Photo
                  </label>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 hover:border-[#0A5C36] text-slate-700 hover:text-[#0A5C36] font-bold text-xs rounded-lg transition-colors shadow-xs">
                    <Upload className="w-3.5 h-3.5 text-[#0A5C36]" />
                    {uploadingPhoto ? "Uploading..." : "Upload New Photo"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[10px] text-slate-500">Supports standard JPEG, PNG, or WEBP images.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Ahmad Khan"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Father / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.guardianName}
                    onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                    placeholder="e.g. Tariq Khan"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Class Section *</label>
                  <select
                    value={formData.classSection}
                    onChange={(e) => {
                      const nextSec = e.target.value;
                      setFormData({
                        ...formData,
                        classSection: nextSec,
                        subjectsStr: getDefaultSubjectsForClass(nextSec, formData.electiveGroup).join(', ')
                      });
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                  >
                    {ALL_CLASS_SECTIONS.map((cls) => (
                      <option key={cls.id} value={cls.id}>Class {cls.id}</option>
                    ))}
                  </select>
                </div>

                {isSeniorClassSection(formData.classSection) && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">9–10 Elective Subject *</label>
                    <select
                      value={formData.electiveGroup}
                      onChange={(e) => {
                        const nextElec = e.target.value as 'Computer Science' | 'Biology';
                        setFormData({
                          ...formData,
                          electiveGroup: nextElec,
                          subjectsStr: getDefaultSubjectsForClass(formData.classSection, nextElec).join(', ')
                        });
                      }}
                      className="w-full px-3 py-2 bg-amber-50 border border-amber-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden focus:border-[#0A5C36]"
                    >
                      <option value="Computer Science">Computer Science</option>
                      <option value="Biology">Biology</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Roll Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.rollNumber}
                    onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                    placeholder="e.g. 01"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Academic Session *</label>
                  <input
                    type="text"
                    required
                    value={formData.academicSession}
                    onChange={(e) => setFormData({ ...formData, academicSession: e.target.value })}
                    placeholder="2025-2026"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Admission / G.R. No. (Optional)</label>
                  <input
                    type="text"
                    value={formData.admissionNumber}
                    onChange={(e) => setFormData({ ...formData, admissionNumber: e.target.value })}
                    placeholder="e.g. ADM-2023-0412"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                  />
                </div>

                {!editingStudent && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Old Student ID (Optional)</label>
                    <input
                      type="text"
                      value={formData.customStudentId}
                      onChange={(e) => setFormData({ ...formData, customStudentId: e.target.value })}
                      placeholder="Leave blank to auto-generate"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Enrolled Subjects (Comma separated)</label>
                <input
                  type="text"
                  value={formData.subjectsStr}
                  onChange={(e) => setFormData({ ...formData, subjectsStr: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Academic Progress</label>
                  <select
                    value={formData.academicProgress}
                    onChange={(e) => setFormData({ ...formData, academicProgress: e.target.value as AcademicProgressStatus })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-bold focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                  >
                    <option value="Outstanding">Outstanding</option>
                    <option value="Excellent">Excellent</option>
                    <option value="Good">Good</option>
                    <option value="Needs Improvement">Needs Improvement</option>
                    <option value="At Risk">At Risk</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Profile Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'deactivated' })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-bold focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                  >
                    <option value="active">Active</option>
                    <option value="deactivated">Deactivated</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Student Portal Login Email (Optional)</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. ahmad.student@gmail.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Links Email &amp; Password sign-in to this student&apos;s private dashboard.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Result Verification PIN</label>
                  <input
                    type="text"
                    value={formData.verifiedPin}
                    onChange={(e) => setFormData({ ...formData, verifiedPin: e.target.value })}
                    placeholder="e.g. 1234"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Used alongside Date of Birth on Check Results.</p>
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
                  disabled={saving || uploadingPhoto}
                  className="px-5 py-2.5 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-sm cursor-pointer transition-colors"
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
        <div className="fixed inset-0 z-50 bg-[rgba(15,23,42,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fade-in">
          <div className="my-auto bg-white border border-rose-200 text-slate-900 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-6 shadow-2xl relative">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-900">Delete Student Profile?</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Are you absolutely sure you want to permanently delete <strong className="text-rose-700">{deleteTarget.name}</strong> from the school registry?
                </p>
                <p className="text-[10px] text-rose-600 font-semibold italic">
                  This action is irreversible and will purge all related grades, scores, and timetables.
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
                onClick={confirmDelete}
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
