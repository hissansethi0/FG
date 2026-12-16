import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import {
  ALL_CLASS_SECTIONS,
  SUBJECTS_6_TO_8,
  SUBJECTS_9_TO_10_ALL,
  getDefaultSubjectsForClass,
  isSeniorClassSection,
} from '../../lib/initialData';
import { formatErrorMessage } from '../../lib/firebase';
import { uploadToCloudinary } from '../../lib/cloudinary';
import { AdmissionApplication, AdmissionApplicationStatus, Student } from '../../types';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  ClipboardPlus,
  Edit,
  FileText,
  Filter,
  History,
  Inbox,
  Printer,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';

interface AdmissionsManagementProps {
  onBack?: () => void;
}

const DEFAULT_PHOTO =
  'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80';

export const AdmissionsManagement: React.FC<AdmissionsManagementProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [applications, setApplications] = useState<AdmissionApplication[]>([]);
  const [activeView, setActiveView] = useState<'register' | 'applications'>('register');

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'old_record' | 'new_admission'>('ALL');
  const [sectionFilter, setSectionFilter] = useState('ALL');

  // Online applications filters & review modal
  const [appSearchQuery, setAppSearchQuery] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState<'ALL' | AdmissionApplicationStatus>('ALL');
  const [reviewingApp, setReviewingApp] = useState<AdmissionApplication | null>(null);
  const [reviewStatus, setReviewStatus] = useState<AdmissionApplicationStatus>('Pending Review');
  const [reviewNote, setReviewNote] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [convertingAppId, setConvertingAppId] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [slipStudent, setSlipStudent] = useState<Student | null>(null);

  const [admissionType, setAdmissionType] = useState<'old_record' | 'new_admission'>('old_record');
  const [customStudentId, setCustomStudentId] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [admissionDate, setAdmissionDate] = useState('');
  const [admittedClass, setAdmittedClass] = useState('Class 6');
  const [previousSchool, setPreviousSchool] = useState('');
  const [bFormNumber, setBFormNumber] = useState('');
  const [name, setName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [classSection, setClassSection] = useState('6-A');
  const [electiveGroup, setElectiveGroup] = useState<'Computer Science' | 'Biology'>('Computer Science');
  const [subjects, setSubjects] = useState<string[]>(getDefaultSubjectsForClass('6-A'));
  const [rollNumber, setRollNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2013-01-01');
  const [academicSession, setAcademicSession] = useState('2025-2026');
  const [photoUrl, setPhotoUrl] = useState(DEFAULT_PHOTO);
  const [verifiedPin, setVerifiedPin] = useState('1234');
  const [email, setEmail] = useState('');
  const [admissionRemarks, setAdmissionRemarks] = useState('');

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => {
      setStudents(store.getStudents(user));
      setApplications(store.getAdmissionApplications(user));
    };
    refresh();
    return store.subscribe(refresh);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const todayStr = new Date().toISOString().split('T')[0];

  const openNewAdmissionModal = (mode: 'old_record' | 'new_admission') => {
    setConvertingAppId(null);
    setEditingStudent(null);
    setAdmissionType(mode);
    setCustomStudentId('');
    const yearPrefix = mode === 'old_record' ? '2023' : String(new Date().getFullYear());
    setAdmissionNumber(`ADM-${yearPrefix}-${String(students.length + 101).padStart(4, '0')}`);
    setAdmissionDate(mode === 'old_record' ? '2023-04-01' : todayStr);
    setAdmittedClass('Class 6');
    setPreviousSchool('');
    setBFormNumber('');
    setName('');
    setGuardianName('');
    setPhoneNumber('');
    setAddress('');
    setClassSection('6-A');
    setElectiveGroup('Computer Science');
    setSubjects(getDefaultSubjectsForClass('6-A'));
    setRollNumber(String(students.length + 1).padStart(2, '0'));
    setDateOfBirth(mode === 'old_record' ? '2012-01-01' : '2014-01-01');
    setAcademicSession('2025-2026');
    setPhotoUrl(DEFAULT_PHOTO);
    setVerifiedPin('1234');
    setEmail('');
    setAdmissionRemarks(mode === 'old_record' ? 'Legacy record digitized from physical admission register' : '');
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsModalOpen(true);
  };

  const openApproveAndAdmitModal = (app: AdmissionApplication) => {
    const gradeDigit = app.applyingClass.replace('Class ', '').trim() || '6';
    const validTargetSection =
      app.preferredSection && ALL_CLASS_SECTIONS.some((c) => c.id === app.preferredSection)
        ? app.preferredSection
        : ALL_CLASS_SECTIONS.find((c) => c.id.startsWith(`${gradeDigit}-`))?.id || '6-A';
    const senior = isSeniorClassSection(validTargetSection);
    const chosenElective: 'Computer Science' | 'Biology' = app.electiveGroup || 'Computer Science';

    setConvertingAppId(app.id);
    setEditingStudent(null);
    setAdmissionType('new_admission');
    setCustomStudentId('');
    setAdmissionNumber(`ADM-${new Date().getFullYear()}-${String(students.length + 101).padStart(4, '0')}`);
    setAdmissionDate(todayStr);
    setAdmittedClass(app.applyingClass || `Class ${gradeDigit}`);
    setPreviousSchool(app.previousSchool || '');
    setBFormNumber(app.bFormNumber || '');
    setName(app.studentName);
    setGuardianName(app.guardianName);
    setPhoneNumber(app.guardianPhone || '');
    setAddress(app.address || '');
    setClassSection(validTargetSection);
    setElectiveGroup(chosenElective);
    setSubjects(
      app.subjects && app.subjects.length > 0
        ? app.subjects
        : getDefaultSubjectsForClass(validTargetSection, senior ? chosenElective : undefined)
    );
    const sectionRosterCount = students.filter((s) => s.classSection === validTargetSection).length;
    setRollNumber(String(sectionRosterCount + 1).padStart(2, '0'));
    setDateOfBirth(app.dateOfBirth || '2013-01-01');
    setAcademicSession('2025-2026');
    setPhotoUrl(app.photoUrl || DEFAULT_PHOTO);
    setVerifiedPin('1234');
    setEmail(app.guardianEmail || '');
    setAdmissionRemarks(
      `Admitted from Online Application ${app.applicationNumber}${app.remarks ? ` — ${app.remarks}` : ''}`
    );
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsModalOpen(true);
  };

  const openReviewModal = (app: AdmissionApplication) => {
    setReviewingApp(app);
    setReviewStatus(app.status);
    setReviewNote(app.adminNote || '');
    setErrorMsg(null);
  };

  const handleSaveApplicationReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingApp) return;
    setSavingReview(true);
    setErrorMsg(null);
    try {
      await store.updateAdmissionApplicationStatus(
        user,
        reviewingApp.id,
        reviewStatus,
        reviewNote.trim() || undefined,
        reviewingApp.admittedStudentId
      );
      setSuccessMsg(`Updated application ${reviewingApp.applicationNumber} status to ${reviewStatus}.`);
      setReviewingApp(null);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, 'Failed to update application status.'));
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteApplication = async (app: AdmissionApplication) => {
    setErrorMsg(null);
    try {
      await store.deleteAdmissionApplication(user, app.id);
      setSuccessMsg(`Removed application ${app.applicationNumber}.`);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, 'Failed to delete application.'));
    }
  };

  const openEditAdmissionModal = (st: Student) => {
    const senior = isSeniorClassSection(st.classSection);
    const inferredElective: 'Computer Science' | 'Biology' =
      st.electiveGroup || (st.subjects.includes('Biology') && !st.subjects.includes('Computer Science') ? 'Biology' : 'Computer Science');

    setEditingStudent(st);
    setAdmissionType(st.admissionType || 'old_record');
    setCustomStudentId(st.studentId);
    setAdmissionNumber(st.admissionNumber || `ADM-${st.studentId}`);
    setAdmissionDate(st.admissionDate || todayStr);
    setAdmittedClass(st.admittedClass || `Class ${st.classId || st.classSection.split('-')[0]}`);
    setPreviousSchool(st.previousSchool || '');
    setBFormNumber(st.bFormNumber || '');
    setName(st.name);
    setGuardianName(st.guardianName);
    setPhoneNumber(st.phoneNumber || '');
    setAddress(st.address || '');
    setClassSection(st.classSection);
    setElectiveGroup(inferredElective);
    setSubjects(
      st.subjects.length > 0
        ? st.subjects
        : getDefaultSubjectsForClass(st.classSection, senior ? inferredElective : undefined)
    );
    setRollNumber(st.rollNumber);
    setDateOfBirth(st.dateOfBirth || '2013-01-01');
    setAcademicSession(st.academicSession || '2025-2026');
    setPhotoUrl(st.photoUrl || DEFAULT_PHOTO);
    setVerifiedPin(st.verifiedPin || '1234');
    setEmail(st.email || '');
    setAdmissionRemarks(st.admissionRemarks || '');
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsModalOpen(true);
  };

  const handleClassSectionChange = (nextSec: string) => {
    setClassSection(nextSec);
    setSubjects(getDefaultSubjectsForClass(nextSec, electiveGroup));
  };

  const handleElectiveChange = (nextElective: 'Computer Science' | 'Biology') => {
    setElectiveGroup(nextElective);
    if (isSeniorClassSection(classSection)) {
      setSubjects(getDefaultSubjectsForClass(classSection, nextElective));
    }
  };

  const toggleSubject = (subjectName: string) => {
    setSubjects((prev) =>
      prev.includes(subjectName) ? prev.filter((s) => s !== subjectName) : [...prev, subjectName]
    );
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploadingPhoto(true);
    setErrorMsg(null);
    try {
      const uploadedUrl = await uploadToCloudinary(e.target.files[0]);
      setPhotoUrl(uploadedUrl);
    } catch (err: unknown) {
      setErrorMsg('Photo upload failed: ' + formatErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveAdmission = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (subjects.length === 0) {
      setErrorMsg('Please select at least one enrolled subject for this student.');
      return;
    }

    const [classId, section] = classSection.split('-');
    const senior = isSeniorClassSection(classSection);
    const cleanEmail = email.trim().toLowerCase() || undefined;

    setSaving(true);
    try {
      if (editingStudent) {
        await store.updateStudent(user, editingStudent.id, {
          name: name.trim(),
          guardianName: guardianName.trim(),
          classId: classId || '6',
          section: section || 'A',
          classSection,
          rollNumber: rollNumber.trim(),
          dateOfBirth,
          admissionDate,
          academicSession: academicSession.trim(),
          photoUrl,
          verifiedPin: verifiedPin.trim(),
          email: cleanEmail,
          subjects,
          phoneNumber: phoneNumber.trim() || undefined,
          address: address.trim() || undefined,
          admissionNumber: admissionNumber.trim() || undefined,
          admissionType,
          admittedClass: admittedClass.trim() || undefined,
          previousSchool: previousSchool.trim() || undefined,
          bFormNumber: bFormNumber.trim() || undefined,
          electiveGroup: senior ? electiveGroup : undefined,
          admissionRemarks: admissionRemarks.trim() || undefined,
        });
        setSuccessMsg(`Updated admission record for ${name.trim()} (${editingStudent.studentId}).`);
      } else {
        const created = await store.addStudent(user, {
          customStudentId: customStudentId.trim() || undefined,
          name: name.trim(),
          guardianName: guardianName.trim(),
          classId: classId || '6',
          section: section || 'A',
          classSection,
          rollNumber: rollNumber.trim(),
          dateOfBirth,
          admissionDate,
          academicSession: academicSession.trim(),
          photoUrl,
          verifiedPin: verifiedPin.trim() || '1234',
          email: cleanEmail,
          academicProgress: 'Good',
          status: 'active',
          subjects,
          phoneNumber: phoneNumber.trim() || undefined,
          address: address.trim() || undefined,
          admissionNumber: admissionNumber.trim() || undefined,
          admissionType,
          admittedClass: admittedClass.trim() || undefined,
          previousSchool: previousSchool.trim() || undefined,
          bFormNumber: bFormNumber.trim() || undefined,
          electiveGroup: senior ? electiveGroup : undefined,
          admissionRemarks: admissionRemarks.trim() || undefined,
        });

        if (convertingAppId) {
          await store.updateAdmissionApplicationStatus(
            user,
            convertingAppId,
            'Approved',
            `Admitted to Class ${created.classSection} (Student ID: ${created.studentId}).`,
            created.studentId
          );
          setConvertingAppId(null);
        }

        setSuccessMsg(
          `${
            admissionType === 'old_record' ? 'Old student admission record added' : 'New student admitted'
          }: ${created.name} (Student ID: ${created.studentId}, Class ${created.classSection}).`
        );
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, 'Failed to save student admission record.'));
    } finally {
      setSaving(false);
    }
  };

  const oldRecordCount = students.filter((s) => s.admissionType === 'old_record').length;
  const newAdmissionCount = students.filter((s) => s.admissionType !== 'old_record').length;
  const juniorCount = students.filter((s) => !isSeniorClassSection(s.classSection)).length;
  const seniorCount = students.filter((s) => isSeniorClassSection(s.classSection)).length;

  const filteredStudents = students.filter((st) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      st.name.toLowerCase().includes(q) ||
      st.studentId.toLowerCase().includes(q) ||
      st.guardianName.toLowerCase().includes(q) ||
      (st.admissionNumber || '').toLowerCase().includes(q) ||
      (st.bFormNumber || '').toLowerCase().includes(q);
    const matchesType =
      typeFilter === 'ALL' ||
      (typeFilter === 'old_record' && st.admissionType === 'old_record') ||
      (typeFilter === 'new_admission' && st.admissionType !== 'old_record');
    const matchesSection = sectionFilter === 'ALL' || st.classSection === sectionFilter;
    return matchesSearch && matchesType && matchesSection;
  });

  const pendingApplicationsCount = applications.filter(
    (a) => a.status === 'Pending Review' || a.status === 'Test Scheduled'
  ).length;

  const filteredApplications = applications.filter((app) => {
    const q = appSearchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      app.applicationNumber.toLowerCase().includes(q) ||
      app.studentName.toLowerCase().includes(q) ||
      app.guardianName.toLowerCase().includes(q) ||
      app.guardianPhone.toLowerCase().includes(q) ||
      (app.bFormNumber || '').toLowerCase().includes(q);
    const matchesStatus = appStatusFilter === 'ALL' || app.status === appStatusFilter;
    return matchesSearch && matchesStatus;
  });

  const availableSubjectsForForm = isSeniorClassSection(classSection) ? SUBJECTS_9_TO_10_ALL : SUBJECTS_6_TO_8;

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

      {/* Header Banner */}
      <div className="bg-[#0B2E22] text-white p-6 sm:p-7 rounded-2xl border border-[#174A38] shadow-md flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#D4AF37] text-[11px] font-bold uppercase tracking-wider">
            <ClipboardPlus className="w-4 h-4" /> Official Admission &amp; G.R. Register
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">
            Student Admissions &amp; Old Record Entry
          </h1>
          <p className="text-xs text-emerald-100 max-w-2xl">
            Admit new students or enter missing old student admission data directly into the school database with official Class 6–8 and Class 9–10 subject streams.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openNewAdmissionModal('old_record')}
            className="px-4 py-2.5 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-bold text-xs rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-4 h-4 stroke-[2.25]" />
            Add Old Student Record
          </button>
          <button
            type="button"
            onClick={() => openNewAdmissionModal('new_admission')}
            className="px-4 py-2.5 bg-[#0A5C36] hover:bg-[#0D7243] text-white border border-[rgba(255,255,255,0.22)] font-bold text-xs rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 stroke-[2.25]" />
            New Student Admission
          </button>
        </div>
      </div>

      {/* Segmented View Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-1.5 shadow-xs inline-flex flex-wrap gap-1.5 w-full sm:w-auto">
        <button
          type="button"
          onClick={() => setActiveView('register')}
          className={`flex-1 sm:flex-none min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
            activeView === 'register'
              ? 'bg-[#0A5C36] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Admitted Student Register</span>
          <span className="font-mono text-[11px] tabular-nums opacity-85">({students.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView('applications')}
          className={`flex-1 sm:flex-none min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
            activeView === 'applications'
              ? 'bg-[#0A5C36] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span>Online Applications</span>
          <span
            className={`px-2 py-0.5 rounded-md font-mono text-[10px] tabular-nums ${
              pendingApplicationsCount > 0
                ? 'bg-[#D4AF37] text-[#072B1B] font-extrabold'
                : activeView === 'applications'
                ? 'bg-[rgba(255,255,255,0.20)] text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {pendingApplicationsCount > 0 ? `${pendingApplicationsCount} Pending` : applications.length}
          </span>
        </button>
      </div>

      {/* Feedback Alerts */}
      {successMsg && !isModalOpen && (
        <div className="bg-emerald-50 border border-emerald-200 text-[#0A5C36] px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button type="button" onClick={() => setSuccessMsg(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {errorMsg && !isModalOpen && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 shadow-xs">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeView === 'applications' ? (
        <div className="space-y-6">
          {/* Online Applications Search & Filter */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                value={appSearchQuery}
                onChange={(e) => setAppSearchQuery(e.target.value)}
                placeholder="Search applications by Ref ID (e.g. 20264812), Applicant Name, Guardian, or Phone..."
                className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl text-xs placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Filter className="w-4 h-4 text-[#0A5C36] hidden sm:block" />
              <select
                value={appStatusFilter}
                onChange={(e) => setAppStatusFilter(e.target.value as 'ALL' | AdmissionApplicationStatus)}
                className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#0A5C36]"
              >
                <option value="ALL">All Application Statuses ({applications.length})</option>
                <option value="Pending Review">Pending Review</option>
                <option value="Test Scheduled">Test Scheduled</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2 text-xs">
              <span className="font-bold text-slate-900 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-[#0A5C36]" />
                Public Admission Applications Queue ({filteredApplications.length})
              </span>
              <span className="text-[11px] text-slate-500">
                Apply-Only Intake • Portal logins are only issued by Admin after admission
              </span>
            </div>

            {filteredApplications.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-xs text-slate-500">
                  No online admission applications match the current filter.
                </p>
              </div>
            ) : (
              <>
                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="p-3.5">Ref No. &amp; Submitted</th>
                        <th className="p-3.5">Applicant &amp; B-Form</th>
                        <th className="p-3.5">Applying Class &amp; Stream</th>
                        <th className="p-3.5">Guardian &amp; Contact</th>
                        <th className="p-3.5">Application Status</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredApplications.map((app) => (
                        <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3.5 space-y-1">
                            <span className="font-mono font-bold text-[#0A5C36] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 tabular-nums">
                              {app.applicationNumber}
                            </span>
                            <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                              {app.submittedAt}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <div className="flex items-center gap-3">
                              {app.photoUrl ? (
                                <img
                                  src={app.photoUrl}
                                  alt={app.studentName}
                                  className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-[#0A5C36] text-white font-bold text-sm flex items-center justify-center shrink-0">
                                  {app.studentName.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div className="font-bold text-slate-900">{app.studentName}</div>
                                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                                  DOB: {app.dateOfBirth} {app.bFormNumber ? `• ${app.bFormNumber}` : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3.5 space-y-1">
                            <div className="font-bold text-slate-900">
                              {app.applyingClass}
                              {app.preferredSection ? ` (${app.preferredSection})` : ''}
                            </div>
                            {app.electiveGroup && (
                              <span className="inline-block text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                {app.electiveGroup} Group
                              </span>
                            )}
                            {app.previousSchool && (
                              <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                                Prev: {app.previousSchool}
                              </div>
                            )}
                          </td>
                          <td className="p-3.5 space-y-0.5">
                            <div className="font-semibold text-slate-800">{app.guardianName}</div>
                            <div className="text-[11px] font-mono text-slate-600 tabular-nums">
                              {app.guardianPhone}
                            </div>
                          </td>
                          <td className="p-3.5 space-y-1">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${
                                app.status === 'Approved'
                                  ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200'
                                  : app.status === 'Test Scheduled'
                                  ? 'bg-sky-50 text-sky-800 border-sky-200'
                                  : app.status === 'Rejected'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {app.status}
                            </span>
                            {app.admittedStudentId && (
                              <div className="text-[11px] font-mono font-bold text-[#0A5C36] tabular-nums">
                                Student ID: {app.admittedStudentId}
                              </div>
                            )}
                            {app.adminNote && (
                              <div className="text-[11px] text-slate-500 max-w-[200px] truncate" title={app.adminNote}>
                                {app.adminNote}
                              </div>
                            )}
                          </td>
                          <td className="p-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {!app.admittedStudentId && (
                                <button
                                  type="button"
                                  onClick={() => openApproveAndAdmitModal(app)}
                                  className="px-2.5 py-1.5 min-h-[36px] bg-[#0A5C36] hover:bg-[#074227] text-white rounded-lg font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <UserPlus className="w-3.5 h-3.5" /> Approve &amp; Admit
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openReviewModal(app)}
                                className="px-2.5 py-1.5 min-h-[36px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 border border-slate-200 cursor-pointer"
                              >
                                <Edit className="w-3.5 h-3.5" /> Status
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteApplication(app)}
                                className="p-2 min-h-[36px] bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200 cursor-pointer"
                                title="Delete Application"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden divide-y divide-slate-200">
                  {filteredApplications.map((app) => (
                    <div key={app.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {app.photoUrl ? (
                            <img
                              src={app.photoUrl}
                              alt={app.studentName}
                              className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-[#0A5C36] text-white font-bold flex items-center justify-center shrink-0">
                              {app.studentName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 text-sm truncate">{app.studentName}</div>
                            <div className="font-mono text-[11px] font-bold text-[#0A5C36] tabular-nums">
                              {app.applicationNumber} • {app.submittedAt}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold border ${
                            app.status === 'Approved'
                              ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200'
                              : app.status === 'Test Scheduled'
                              ? 'bg-sky-50 text-sky-800 border-sky-200'
                              : app.status === 'Rejected'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Applying For</span>
                          <span className="font-bold text-slate-900">
                            {app.applyingClass}
                            {app.preferredSection ? ` (${app.preferredSection})` : ''}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Guardian &amp; Phone</span>
                          <span className="font-semibold text-slate-800 block truncate">{app.guardianName}</span>
                          <span className="font-mono text-[11px] text-slate-600 tabular-nums">{app.guardianPhone}</span>
                        </div>
                      </div>

                      {app.adminNote && (
                        <p className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                          Note: {app.adminNote}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {!app.admittedStudentId && (
                          <button
                            type="button"
                            onClick={() => openApproveAndAdmitModal(app)}
                            className="flex-1 min-h-[40px] px-3 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white rounded-lg font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <UserPlus className="w-4 h-4" /> Approve &amp; Admit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openReviewModal(app)}
                          className="min-h-[40px] px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-xs inline-flex items-center justify-center gap-1.5 border border-slate-200 cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" /> Update Status
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteApplication(app)}
                          className="min-h-[40px] px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200 cursor-pointer"
                          title="Delete Application"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <>

      {/* Metrics & Curriculum Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Total Admitted</div>
          <div className="text-2xl font-black text-slate-900 font-mono mt-1">{students.length}</div>
          <div className="text-[11px] text-[#0A5C36] font-semibold mt-0.5">Active School Ledger</div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Old Records Backfilled</div>
          <div className="text-2xl font-black text-amber-700 font-mono mt-1">{oldRecordCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Legacy Register Entries</div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">New Admissions</div>
          <div className="text-2xl font-black text-[#0A5C36] font-mono mt-1">{newAdmissionCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Current Intake</div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Grade Distribution</div>
          <div className="text-2xl font-black text-slate-900 font-mono mt-1">
            {juniorCount} <span className="text-xs font-sans font-semibold text-slate-400">/</span> {seniorCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Classes 6–8 / Classes 9–10</div>
        </div>
      </div>

      {/* Prescribed Subject Streams Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#0A5C36] uppercase tracking-wider">
            <BookOpen className="w-4 h-4" /> Classes 6 – 8 Curriculum (7 Subjects)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SUBJECTS_6_TO_8.map((sbj) => (
              <span
                key={sbj}
                className="px-2.5 py-1 bg-emerald-50 text-[#0A5C36] border border-emerald-200 rounded-lg text-[11px] font-semibold"
              >
                {sbj}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#0A5C36] uppercase tracking-wider">
            <BookOpen className="w-4 h-4" /> Classes 9 – 10 Curriculum (8 Subjects • CS / Bio Elective)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['Urdu', 'English', 'Mathematics', 'Chemistry', 'Physics', 'Computer Science / Biology', 'Pakistan Studies', 'Islamiyat'].map(
              (sbj) => (
                <span
                  key={sbj}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                    sbj.includes('Computer Science')
                      ? 'bg-amber-50 text-amber-800 border-amber-200 font-bold'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {sbj}
                </span>
              )
            )}
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Student Name, Student ID, Admission/G.R. No., Guardian, or B-Form..."
            className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl text-xs placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="w-4 h-4 text-[#0A5C36] hidden sm:block" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'old_record' | 'new_admission')}
            className="px-3 py-2.5 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#0A5C36]"
          >
            <option value="ALL">All Admission Types</option>
            <option value="old_record">Old Student Records</option>
            <option value="new_admission">New Admissions</option>
          </select>

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="px-3 py-2.5 bg-slate-50 border border-slate-200 text-slate-900 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#0A5C36]"
          >
            <option value="ALL">All {ALL_CLASS_SECTIONS.length} Sections</option>
            {ALL_CLASS_SECTIONS.map((cls) => (
              <option key={cls.id} value={cls.id}>
                Class {cls.id}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Admission Register Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center text-xs">
          <span className="font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#0A5C36]" />
            School Admission Register ({filteredStudents.length} Records)
          </span>
          <span className="text-[11px] text-slate-500">Synced with Firebase Realtime Database</span>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-xs text-slate-500 italic">
              No student admission records match your filter. Use &ldquo;Add Old Student Record&rdquo; or &ldquo;New Student Admission&rdquo; above to add records.
            </p>
          </div>
        ) : (
          <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3.5">Student &amp; B-Form</th>
                  <th className="p-3.5">Student ID / G.R. No.</th>
                  <th className="p-3.5">Admission Type &amp; Date</th>
                  <th className="p-3.5">Class &amp; Curriculum</th>
                  <th className="p-3.5">Guardian &amp; Contact</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredStudents.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={st.photoUrl || DEFAULT_PHOTO}
                          alt={st.name}
                          className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <div className="font-bold text-slate-900">{st.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            Roll: {st.rollNumber} {st.bFormNumber ? `• B-Form: ${st.bFormNumber}` : ''}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="p-3.5 space-y-1">
                      <div>
                        <span className="font-mono font-bold text-[#0A5C36] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {st.studentId}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-600">
                        {st.admissionNumber || 'No G.R. No.'}
                      </div>
                    </td>

                    <td className="p-3.5 space-y-1">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${
                          st.admissionType === 'old_record'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-[#0A5C36] border-emerald-200'
                        }`}
                      >
                        {st.admissionType === 'old_record' ? 'OLD STUDENT RECORD' : 'NEW ADMISSION'}
                      </span>
                      <div className="text-[11px] text-slate-500 font-mono">
                        Admitted: {st.admissionDate || 'N/A'}
                        {st.admittedClass ? ` (${st.admittedClass})` : ''}
                      </div>
                    </td>

                    <td className="p-3.5 space-y-1">
                      <div className="font-bold text-slate-900">
                        Class {st.classSection}
                        {st.electiveGroup ? (
                          <span className="ml-1.5 text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            {st.electiveGroup}
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[11px] text-slate-500 max-w-[240px] truncate" title={st.subjects.join(', ')}>
                        {st.subjects.length} Subjects: {st.subjects.join(', ')}
                      </div>
                    </td>

                    <td className="p-3.5 space-y-0.5">
                      <div className="font-semibold text-slate-800">{st.guardianName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{st.phoneNumber || 'No phone logged'}</div>
                    </td>

                    <td className="p-3.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => openEditAdmissionModal(st)}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-[#0A5C36] rounded-lg font-bold text-[11px] inline-flex items-center gap-1 border border-emerald-200 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setSlipStudent(st)}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] inline-flex items-center gap-1 border border-slate-200 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" /> Slip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Register */}
          <div className="md:hidden divide-y divide-slate-200">
            {filteredStudents.map((st) => (
              <div key={st.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={st.photoUrl || DEFAULT_PHOTO}
                      alt={st.name}
                      className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 text-sm truncate">{st.name}</div>
                      <div className="font-mono text-[11px] font-bold text-[#0A5C36] tabular-nums">
                        ID: {st.studentId} • Roll: {st.rollNumber}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold border ${
                      st.admissionType === 'old_record'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-[#0A5C36] border-emerald-200'
                    }`}
                  >
                    {st.admissionType === 'old_record' ? 'OLD RECORD' : 'NEW'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Class &amp; G.R. No.</span>
                    <span className="font-bold text-slate-900">Class {st.classSection}</span>
                    <div className="font-mono text-[11px] text-slate-500">{st.admissionNumber || 'No G.R.'}</div>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Guardian</span>
                    <span className="font-semibold text-slate-800 block truncate">{st.guardianName}</span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">{st.phoneNumber || '—'}</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEditAdmissionModal(st)}
                    className="flex-1 min-h-[40px] px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-[#0A5C36] rounded-lg font-bold text-xs inline-flex items-center justify-center gap-1.5 border border-emerald-200 cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" /> Edit Record
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlipStudent(st)}
                    className="min-h-[40px] px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-xs inline-flex items-center justify-center gap-1.5 border border-slate-200 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Slip
                  </button>
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </div>
        </>
      )}

      {/* Add / Edit Admission Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-5 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {editingStudent
                    ? `Update Admission Record (${editingStudent.studentId})`
                    : admissionType === 'old_record'
                    ? 'Add Old Student Admission Record'
                    : 'New Student Admission Form'}
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {admissionType === 'old_record'
                    ? 'Enter details from the physical admission register for an existing student not yet in the database.'
                    : 'Enroll a new student and auto-generate their official school ID and subject schedule.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSaveAdmission} className="space-y-5">
              {/* Record Type Toggle */}
              {!editingStudent && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setAdmissionType('old_record');
                      setAdmissionDate('2023-04-01');
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      admissionType === 'old_record'
                        ? 'bg-[#0B2E22] text-[#D4AF37] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    Old Student Record (Backfill)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdmissionType('new_admission');
                      setAdmissionDate(todayStr);
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      admissionType === 'new_admission'
                        ? 'bg-[#0A5C36] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    New Student Admission
                  </button>
                </div>
              )}

              {/* Photo & Identifiers */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <img
                  src={photoUrl}
                  alt="Student Preview"
                  className="w-16 h-16 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Admission / G.R. No. *
                    </label>
                    <input
                      type="text"
                      required
                      value={admissionNumber}
                      onChange={(e) => setAdmissionNumber(e.target.value)}
                      placeholder="ADM-2023-0412"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#0A5C36]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {editingStudent ? 'Student ID (Locked)' : 'Existing / Custom Student ID'}
                    </label>
                    <input
                      type="text"
                      disabled={Boolean(editingStudent)}
                      value={customStudentId}
                      onChange={(e) => setCustomStudentId(e.target.value)}
                      placeholder="Leave blank to auto-generate"
                      className="w-full px-3 py-2 bg-white disabled:bg-slate-100 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-[#0A5C36]"
                    />
                  </div>

                  <div className="flex flex-col justify-end">
                    <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:border-[#0A5C36] text-slate-700 hover:text-[#0A5C36] font-bold text-xs rounded-lg transition-colors">
                      <Upload className="w-3.5 h-3.5 text-[#0A5C36]" />
                      {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                      <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                    </label>
                  </div>
                </div>
              </div>

              {/* Personal & Admission Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Muhammad Hamza"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Father / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="e.g. Tariq Mahmood"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Student B-Form / CNIC</label>
                  <input
                    type="text"
                    value={bFormNumber}
                    onChange={(e) => setBFormNumber(e.target.value)}
                    placeholder="17301-1234567-1"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Current Class &amp; Section *</label>
                  <select
                    value={classSection}
                    onChange={(e) => handleClassSectionChange(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  >
                    {ALL_CLASS_SECTIONS.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        Class {cls.id}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Roll Number *</label>
                  <input
                    type="text"
                    required
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="e.g. 14"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Academic Session *</label>
                  <input
                    type="text"
                    required
                    value={academicSession}
                    onChange={(e) => setAcademicSession(e.target.value)}
                    placeholder="2025-2026"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Admission Date *</label>
                  <input
                    type="date"
                    required
                    value={admissionDate}
                    onChange={(e) => setAdmissionDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Originally Admitted Class</label>
                  <select
                    value={admittedClass}
                    onChange={(e) => setAdmittedClass(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  >
                    {['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'].map(
                      (c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Guardian Phone Number</label>
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Previous School / SLC Ref</label>
                  <input
                    type="text"
                    value={previousSchool}
                    onChange={(e) => setPreviousSchool(e.target.value)}
                    placeholder="Optional transfer details"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Result Verification PIN</label>
                  <input
                    type="text"
                    value={verifiedPin}
                    onChange={(e) => setVerifiedPin(e.target.value)}
                    placeholder="1234"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Residential Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Street / Mohallah, Peshawar"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Student Portal Email (Optional)</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@domain.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>
              </div>

              {/* Curriculum & Elective Subjects Selector */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-[#0A5C36] uppercase tracking-wider">
                      {isSeniorClassSection(classSection)
                        ? `Class ${classSection} Subjects (Science Stream)`
                        : `Class ${classSection} Subjects (Middle Wing 6–8)`}
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {isSeniorClassSection(classSection)
                        ? 'Select Computer Science or Biology elective for Class 9–10.'
                        : 'Standard 7-subject syllabus automatically assigned for Classes 6–8.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSubjects(getDefaultSubjectsForClass(classSection, electiveGroup))}
                    className="text-[11px] font-bold text-[#0A5C36] hover:underline cursor-pointer"
                  >
                    Reset to Class Default
                  </button>
                </div>

                {isSeniorClassSection(classSection) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] font-bold text-slate-700">Elective Subject (9–10):</span>
                    {(['Computer Science', 'Biology'] as const).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => handleElectiveChange(choice)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                          electiveGroup === choice
                            ? 'bg-[#D4AF37] text-[#072B1B] border-[#C29B27]'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {choice} Group
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {availableSubjectsForForm.map((sbj) => {
                    const selected = subjects.includes(sbj);
                    return (
                      <button
                        key={sbj}
                        type="button"
                        onClick={() => toggleSubject(sbj)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#0A5C36] text-white border-[#0A5C36] shadow-xs'
                            : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        {selected ? '✓ ' : ''}
                        {sbj}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Admission Notes / Ledger Remarks</label>
                <input
                  type="text"
                  value={admissionRemarks}
                  onChange={(e) => setAdmissionRemarks(e.target.value)}
                  placeholder="Optional register page no., fee concession, or transfer remarks..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingPhoto}
                  className="px-5 py-2.5 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow-sm cursor-pointer"
                >
                  {saving
                    ? 'Saving Admission...'
                    : editingStudent
                    ? 'Save Admission Changes'
                    : admissionType === 'old_record'
                    ? 'Save Old Student Record'
                    : 'Complete Student Admission'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Admission Slip Modal */}
      {slipStudent && (
        <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto print-modal-host">
          <div
            id="printable-admission-slip"
            className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 space-y-5 shadow-2xl"
          >
            <div className="flex justify-between items-start border-b border-slate-200 pb-3 no-print">
              <h3 className="font-display font-bold text-base text-slate-900">Official Student Admission Record</h3>
              <button
                type="button"
                onClick={() => setSlipStudent(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 border border-slate-200 rounded-xl p-5 bg-slate-50">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <div className="text-[10px] font-bold text-[#0A5C36] uppercase tracking-wider">
                    FG PUBLIC HIGH SCHOOL (BOYS) PESHAWAR CANTT
                  </div>
                  <div className="font-display font-extrabold text-lg text-slate-900">
                    Admission &amp; Enrollment Record
                  </div>
                </div>
                <span className="font-mono text-xs font-bold bg-emerald-50 text-[#0A5C36] px-2.5 py-1 rounded border border-emerald-200">
                  ID: {slipStudent.studentId}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Student Name</span>
                  <span className="font-bold text-slate-900">{slipStudent.name}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Father / Guardian</span>
                  <span className="font-bold text-slate-900">{slipStudent.guardianName}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Admission / G.R. No.</span>
                  <span className="font-mono font-bold text-slate-900">{slipStudent.admissionNumber || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Admission Date</span>
                  <span className="font-mono text-slate-800">{slipStudent.admissionDate}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Current Class &amp; Roll No</span>
                  <span className="font-bold text-[#0A5C36]">
                    Class {slipStudent.classSection} (Roll #{slipStudent.rollNumber})
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Date of Birth / PIN</span>
                  <span className="font-mono text-slate-800">
                    {slipStudent.dateOfBirth} • PIN: {slipStudent.verifiedPin || '1234'}
                  </span>
                </div>
                {slipStudent.bFormNumber && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">B-Form / CNIC</span>
                    <span className="font-mono text-slate-800">{slipStudent.bFormNumber}</span>
                  </div>
                )}
                {slipStudent.phoneNumber && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Guardian Phone</span>
                    <span className="font-mono text-slate-800">{slipStudent.phoneNumber}</span>
                  </div>
                )}
              </div>

              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1.5">
                  Enrolled Subjects ({slipStudent.subjects.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {slipStudent.subjects.map((sbj) => (
                    <span
                      key={sbj}
                      className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[11px] font-semibold text-slate-800"
                    >
                      {sbj}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 no-print">
              <button
                type="button"
                onClick={() => setSlipStudent(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  document.body.classList.add('printing-admission-slip');
                  const cleanup = () => document.body.classList.remove('printing-admission-slip');
                  window.addEventListener('afterprint', cleanup, { once: true });
                  window.print();
                  setTimeout(cleanup, 2500);
                }}
                className="px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print Admission Slip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update Online Application Status Modal */}
      {reviewingApp && (
        <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  Update Application Status
                </h3>
                <p className="text-[11px] font-mono text-[#0A5C36] font-bold">
                  {reviewingApp.applicationNumber} • {reviewingApp.studentName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingApp(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveApplicationReview} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Application Decision Status</label>
                <select
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value as AdmissionApplicationStatus)}
                  className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                >
                  <option value="Pending Review">Pending Review</option>
                  <option value="Test Scheduled">Test Scheduled</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Admission Office Note (Visible on Public Tracker)
                </label>
                <textarea
                  rows={3}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="e.g. Entry test scheduled for Monday at 9:00 AM in Room 102 with original B-Form."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setReviewingApp(null)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReview}
                  className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg cursor-pointer"
                >
                  {savingReview ? 'Saving...' : 'Save Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
