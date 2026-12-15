import React, { useState } from 'react';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { uploadToCloudinary } from '../../lib/cloudinary';
import { ALL_CLASS_SECTIONS, getDefaultSubjectsForClass } from '../../lib/initialData';
import { AdmissionApplication, PublicAdmissionStatus } from '../../types';
import { FgeiCrestBadge } from '../common/FgeiCrestBadge';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Printer,
  Search,
  ShieldCheck,
  Upload,
  UserPlus,
} from 'lucide-react';

interface AdmissionApplyPageProps {
  onBack?: () => void;
  onNavigate?: (tab: string, param?: string) => void;
}

const APPLYING_CLASSES = ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'] as const;

export const AdmissionApplyPage: React.FC<AdmissionApplyPageProps> = ({ onBack }) => {
  const [mode, setMode] = useState<'apply' | 'track'>('apply');

  // Application form state
  const [studentName, setStudentName] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('2013-05-15');
  const [bFormNumber, setBFormNumber] = useState('');
  const [applyingClass, setApplyingClass] = useState<(typeof APPLYING_CLASSES)[number]>('Class 6');
  const [preferredSection, setPreferredSection] = useState('');
  const [electiveGroup, setElectiveGroup] = useState<'Computer Science' | 'Biology'>('Computer Science');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [address, setAddress] = useState('');
  const [previousSchool, setPreviousSchool] = useState('');
  const [lastClassPassed, setLastClassPassed] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [remarks, setRemarks] = useState('');

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedApp, setSubmittedApp] = useState<AdmissionApplication | null>(null);

  // Track status state
  const [trackRef, setTrackRef] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackedResult, setTrackedResult] = useState<PublicAdmissionStatus | null>(null);

  const isSeniorApplying = applyingClass === 'Class 9' || applyingClass === 'Class 10';
  const gradePrefix = applyingClass.replace('Class ', '');
  const matchingSections = ALL_CLASS_SECTIONS.filter((c) => c.id.startsWith(`${gradePrefix}-`));
  const previewSubjects = getDefaultSubjectsForClass(
    `${gradePrefix}-A`,
    isSeniorApplying ? electiveGroup : 'Computer Science'
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploadingPhoto(true);
    setSubmitError(null);
    try {
      const url = await uploadToCloudinary(e.target.files[0]);
      setPhotoUrl(url);
    } catch (err: unknown) {
      setSubmitError('Photo upload failed: ' + formatErrorMessage(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const app = await store.submitAdmissionApplication({
        studentName,
        guardianName,
        dateOfBirth,
        bFormNumber: bFormNumber.trim() || undefined,
        applyingClass,
        preferredSection: preferredSection || undefined,
        electiveGroup: isSeniorApplying ? electiveGroup : undefined,
        subjects: previewSubjects,
        guardianPhone,
        guardianEmail: guardianEmail.trim() || undefined,
        address,
        previousSchool: previousSchool.trim() || undefined,
        lastClassPassed: lastClassPassed.trim() || undefined,
        photoUrl: photoUrl || undefined,
        remarks: remarks.trim() || undefined,
      });
      setSubmittedApp(app);
      setTrackRef(app.applicationNumber);
    } catch (err: unknown) {
      setSubmitError(formatErrorMessage(err, 'Could not submit admission application. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetNewApplication = () => {
    setSubmittedApp(null);
    setStudentName('');
    setGuardianName('');
    setBFormNumber('');
    setGuardianPhone('');
    setGuardianEmail('');
    setAddress('');
    setPreviousSchool('');
    setLastClassPassed('');
    setPhotoUrl('');
    setRemarks('');
    setSubmitError(null);
  };

  const handleTrackStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackRef.trim()) return;
    setTrackError(null);
    setTrackedResult(null);
    setTrackingLoading(true);
    try {
      const found = await store.fetchPublicAdmissionStatus(trackRef.trim());
      if (!found) {
        setTrackError(`No admission application found for reference "${trackRef.trim().toUpperCase()}".`);
      } else {
        setTrackedResult(found);
      }
    } catch (err: unknown) {
      setTrackError(formatErrorMessage(err, 'Unable to check application status right now.'));
    } finally {
      setTrackingLoading(false);
    }
  };

  const handlePrintReceipt = () => {
    document.body.classList.add('printing-admission-receipt');
    const cleanup = () => {
      document.body.classList.remove('printing-admission-receipt');
    };
    window.addEventListener('afterprint', cleanup, { once: true });
    window.print();
    setTimeout(cleanup, 2500);
  };

  const statusTone = (status: PublicAdmissionStatus['status']) => {
    switch (status) {
      case 'Approved':
        return 'bg-emerald-50 text-[#0A5C36] border-emerald-200';
      case 'Test Scheduled':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Rejected':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 text-slate-900">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0A5C36] transition-colors bg-white px-3.5 py-2 rounded-lg border border-slate-200 shadow-xs cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#0A5C36]" />
          Back to Home
        </button>
      )}

      {/* Institutional Banner */}
      <div className="bg-[#0B2E22] text-white rounded-2xl p-6 sm:p-8 border border-[#174A38] shadow-lg flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <FgeiCrestBadge className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" />
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-[#D4AF37] uppercase tracking-wider">
              Online Admission Application Desk
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Apply for Admission (Classes 6–10)
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-2xl leading-relaxed">
              Submit a new student admission application to FG Public High School (Boys), Khyber Road Peshawar Cantt.
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 bg-[rgba(255,255,255,0.10)] p-1 rounded-xl border border-[rgba(255,255,255,0.18)] w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setMode('apply')}
            className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
              mode === 'apply'
                ? 'bg-[#D4AF37] text-[#072B1B] shadow-xs'
                : 'text-emerald-50 hover:bg-[rgba(255,255,255,0.10)]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" /> Apply Now
          </button>
          <button
            type="button"
            onClick={() => setMode('track')}
            className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5 ${
              mode === 'track'
                ? 'bg-[#D4AF37] text-[#072B1B] shadow-xs'
                : 'text-emerald-50 hover:bg-[rgba(255,255,255,0.10)]'
            }`}
          >
            <Search className="w-3.5 h-3.5" /> Track Status
          </button>
        </div>
      </div>

      {/* Policy Notice */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-700">
        <ShieldCheck className="w-5 h-5 text-[#0A5C36] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="font-bold text-[#0A5C36]">Application-Only Submission (No Self-Service Account Creation)</div>
          <p className="leading-relaxed text-slate-600">
            New students can submit their admission application here. Official Student IDs and portal login credentials are issued strictly by the School Administrator after document verification and entry test approval.
          </p>
        </div>
      </div>

      {mode === 'track' ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
        >
          <div className="space-y-1">
            <h2 className="font-display text-xl font-extrabold text-slate-900">Track Admission Application Status</h2>
            <p className="text-xs text-slate-600">
              Enter your numeric Application Reference Number (for example, <span className="font-mono font-bold text-[#0A5C36]">20264812</span>) received upon submission.
            </p>
          </div>

          <form onSubmit={handleTrackStatus} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                required
                value={trackRef}
                onChange={(e) => setTrackRef(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 20264812"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
              />
            </div>
            <button
              type="submit"
              disabled={trackingLoading}
              className="px-6 py-3 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-60 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              {trackingLoading ? 'Checking...' : 'Check Status'}
            </button>
          </form>

          {trackError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl text-xs font-semibold">
              {trackError}
            </div>
          )}

          {trackedResult && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div>
                  <div className="text-[11px] font-mono text-slate-500 uppercase">Application Reference</div>
                  <div className="text-lg font-extrabold font-mono text-[#0A5C36] tabular-nums">
                    {trackedResult.applicationNumber}
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${statusTone(trackedResult.status)}`}>
                  {trackedResult.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Applicant Name</span>
                  <span className="font-bold text-slate-900">{trackedResult.applicantName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Applying For</span>
                  <span className="font-bold text-slate-900">
                    {trackedResult.applyingClass}
                    {trackedResult.electiveGroup ? ` (${trackedResult.electiveGroup})` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Submitted Date</span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">{trackedResult.submittedAt}</span>
                </div>
                {trackedResult.admittedStudentId && (
                  <div>
                    <span className="text-slate-500 block">Assigned Student ID</span>
                    <span className="font-mono font-extrabold text-[#0A5C36] tabular-nums">
                      {trackedResult.admittedStudentId}
                    </span>
                  </div>
                )}
              </div>

              {trackedResult.adminNote && (
                <div className="bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-700">
                  <span className="font-bold text-slate-900 block mb-0.5">Admission Office Remarks:</span>
                  {trackedResult.adminNote}
                </div>
              )}
            </div>
          )}
        </motion.div>
      ) : submittedApp ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          id="printable-admission-receipt"
          className="max-w-2xl mx-auto bg-white border border-emerald-200 rounded-2xl p-6 sm:p-8 shadow-md space-y-6"
        >
          {/* Print-Only Official School Header */}
          <div className="hidden print:flex items-center justify-between border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-3">
              <FgeiCrestBadge className="w-12 h-12" />
              <div>
                <div className="text-base font-black uppercase tracking-tight text-slate-900">
                  FG Public High School (Boys) Peshawar Cantt
                </div>
                <div className="text-[11px] font-semibold text-slate-600">
                  Khyber Road Peshawar Cantt • FGEI (C/G) Directorate
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase text-slate-500">Admission Slip</div>
              <div className="font-mono font-black text-base text-slate-900">{submittedApp.applicationNumber}</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0A5C36] flex items-center justify-center shrink-0 no-print">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  Admission Application Receipt
                </h2>
                <p className="text-xs text-slate-600">
                  Keep your numeric Application Reference Number safe to track test dates and approval.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-xs font-bold self-start sm:self-center">
              {submittedApp.status}
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <span className="text-slate-500 block">Application Reference No.</span>
              <span className="text-base font-black font-mono text-[#0A5C36] tabular-nums">
                {submittedApp.applicationNumber}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Submitted Date</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">{submittedApp.submittedAt}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Student Full Name</span>
              <span className="font-bold text-slate-900">{submittedApp.studentName}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Father / Guardian</span>
              <span className="font-bold text-slate-900">{submittedApp.guardianName}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Applying Class</span>
              <span className="font-bold text-slate-900">
                {submittedApp.applyingClass}
                {submittedApp.preferredSection ? ` (Pref: ${submittedApp.preferredSection})` : ''}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Guardian Contact</span>
              <span className="font-mono font-semibold text-slate-900">{submittedApp.guardianPhone}</span>
            </div>
          </div>

          <div className="hidden print:block border-t border-slate-300 pt-4 text-[11px] text-slate-700 space-y-1">
            <div className="font-bold uppercase text-slate-900">Required at Entry Test / Document Verification:</div>
            <div>1. Printed Application Receipt • 2. Copy of Student NADRA B-Form &amp; Father CNIC • 3. School Leaving Certificate (SLC) • 4. Two passport photographs</div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 no-print">
            <button
              type="button"
              onClick={handlePrintReceipt}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg border border-slate-200 inline-flex items-center gap-1.5 cursor-pointer min-h-[40px]"
            >
              <Printer className="w-4 h-4" /> Print Application Receipt
            </button>
            <button
              type="button"
              onClick={() => setMode('track')}
              className="px-4 py-2.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer min-h-[40px]"
            >
              <Search className="w-4 h-4" /> Track Application Status
            </button>
            <button
              type="button"
              onClick={handleResetNewApplication}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 text-[#0A5C36] font-bold text-xs rounded-lg border border-emerald-200 cursor-pointer min-h-[40px]"
            >
              Submit Another Application
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Application Form */}
          <form
            onSubmit={handleSubmitApplication}
            className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-xs space-y-6"
          >
            <div className="border-b border-slate-200 pb-4">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                New Student Admission Application Form
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All fields marked with * are required for Admissions Office evaluation.
              </p>
            </div>

            {submitError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-xl text-xs font-semibold">
                {submitError}
              </div>
            )}

            {/* Section 1: Student Details */}
            <div className="space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0A5C36] flex items-center gap-1.5">
                <FileText className="w-4 h-4" /> 01. Student &amp; Guardian Details
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Muhammad Usman"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Father / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="e.g. Col (R) Tariq Afridi"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date of Birth *</label>
                  <input
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Student B-Form / CRC Number</label>
                  <input
                    type="text"
                    value={bFormNumber}
                    onChange={(e) => setBFormNumber(e.target.value)}
                    placeholder="17301-1234567-1"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>
              </div>

              {/* Optional Passport Photo */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt="Applicant Preview"
                    className="w-14 h-14 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-lg bg-emerald-50 border border-emerald-200 text-[#0A5C36] flex items-center justify-center font-bold text-xs shrink-0">
                    Photo
                  </div>
                )}
                <div className="flex-1 space-y-1">
                  <div className="text-xs font-bold text-slate-800">Passport Photograph (Optional)</div>
                  <p className="text-[11px] text-slate-500">
                    Upload a recent student photograph for the admission dossier.
                  </p>
                </div>
                <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white border border-slate-300 hover:border-[#0A5C36] text-slate-700 hover:text-[#0A5C36] font-bold text-xs rounded-lg transition-colors min-h-[40px] shrink-0">
                  <Upload className="w-3.5 h-3.5 text-[#0A5C36]" />
                  {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
            </div>

            {/* Section 2: Academic Placement */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0A5C36] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" /> 02. Class &amp; Subject Stream Selection
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Applying for Class *</label>
                  <select
                    value={applyingClass}
                    onChange={(e) => {
                      setApplyingClass(e.target.value as (typeof APPLYING_CLASSES)[number]);
                      setPreferredSection('');
                    }}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  >
                    {APPLYING_CLASSES.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Section (Optional)</label>
                  <select
                    value={preferredSection}
                    onChange={(e) => setPreferredSection(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  >
                    <option value="">Any Available Section</option>
                    {matchingSections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        Section {sec.id}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Previous School Attended</label>
                  <input
                    type="text"
                    value={previousSchool}
                    onChange={(e) => setPreviousSchool(e.target.value)}
                    placeholder="Name of previous school"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Last Class Passed &amp; Marks %</label>
                  <input
                    type="text"
                    value={lastClassPassed}
                    onChange={(e) => setLastClassPassed(e.target.value)}
                    placeholder="e.g. Class 5 (86%)"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>
              </div>

              {isSeniorApplying && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2.5">
                  <div className="text-xs font-bold text-[#0A5C36]">
                    Science Elective Choice for {applyingClass} *
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 max-w-md">
                    {(['Computer Science', 'Biology'] as const).map((group) => (
                      <button
                        key={group}
                        type="button"
                        onClick={() => setElectiveGroup(group)}
                        className={`py-2.5 px-3 rounded-lg text-xs font-bold border transition-all cursor-pointer min-h-[40px] ${
                          electiveGroup === group
                            ? 'bg-[#0A5C36] text-white border-[#0A5C36] shadow-xs'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {group}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Section 3: Guardian Contact */}
            <div className="space-y-4 pt-2 border-t border-slate-100">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0A5C36] flex items-center gap-1.5">
                <ClipboardCheck className="w-4 h-4" /> 03. Contact &amp; Residence
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Guardian Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Guardian Email (Optional, Office Updates Only)
                  </label>
                  <input
                    type="email"
                    value={guardianEmail}
                    onChange={(e) => setGuardianEmail(e.target.value)}
                    placeholder="parent@domain.com"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm font-mono text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Residential Address *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Street / Sector, Peshawar Cantt"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Additional Remarks (Optional)</label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="FGEI ward category, defense employee quota, or transfer certificate status..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-[11px] text-slate-500">
                Submits directly to the FG Public High School Admissions Desk.
              </span>
              <button
                type="submit"
                disabled={submitting || uploadingPhoto}
                className="px-6 py-3 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-60 text-white font-bold text-xs sm:text-sm rounded-xl shadow-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2 min-h-[44px]"
              >
                <UserPlus className="w-4 h-4" />
                {submitting ? 'Submitting Application...' : 'Submit Admission Application'}
              </button>
            </div>
          </form>

          {/* Right Sidebar: Prescribed Curriculum & Required Documents */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#0A5C36]">
                  Prescribed Curriculum
                </div>
                <h3 className="font-display text-base font-extrabold text-slate-900 mt-0.5">
                  {applyingClass} Subjects ({previewSubjects.length})
                </h3>
              </div>

              <ul className="divide-y divide-slate-100 text-xs">
                {previewSubjects.map((sbj, idx) => (
                  <li key={sbj} className="py-2 flex items-center justify-between">
                    <span className="font-semibold text-slate-800">{sbj}</span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      0{idx + 1}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#0B2E22] text-white border border-[#174A38] rounded-2xl p-6 shadow-xs space-y-3">
              <h3 className="font-display text-base font-bold text-[#D4AF37]">
                Required Documents at Campus Test
              </h3>
              <ul className="space-y-2 text-xs text-emerald-100 leading-relaxed">
                <li>1. Printed Application Receipt with Reference ID</li>
                <li>2. Copy of Student NADRA B-Form &amp; Father CNIC</li>
                <li>3. School Leaving Certificate (SLC) from previous school</li>
                <li>4. Two recent passport-size photographs</li>
              </ul>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
