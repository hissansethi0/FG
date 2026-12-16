import React, { useState, useEffect } from 'react';
import { store, hashVerificationValue } from '../../lib/store';
import { PublicResultCard } from '../../types';
import { FgeiCrestBadge } from '../common/FgeiCrestBadge';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  ShieldCheck,
  Printer,
  AlertCircle,
  FileText,
  RefreshCw,
} from 'lucide-react';

type PublicExam = PublicResultCard['exams'][number];

export const CheckResultPage: React.FC = () => {
  const [studentIdInput, setStudentIdInput] = useState('');
  const [dobInput, setDobInput] = useState('');
  const [pinInput, setPinInput] = useState('');

  const [resultCard, setResultCard] = useState<PublicResultCard | null>(null);
  const [selectedExam, setSelectedExam] = useState<PublicExam | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [printError, setPrintError] = useState<string | null>(null);
  const [isPrintView, setIsPrintView] = useState(false);

  const performSearch = async (studentId: string, dob: string, pin: string) => {
    setErrorMsg(null);
    setPrintError(null);
    setResultCard(null);
    setSelectedExam(null);

    const cleanId = studentId.trim().toUpperCase();
    if (!cleanId) {
      setErrorMsg('Please enter a valid Student ID.');
      return;
    }

    setLoading(true);
    try {
      const card = await store.fetchPublicResultByStudentId(cleanId);
      if (!card) {
        setErrorMsg(
          `No published record found for Student ID "${cleanId}". Please check the ID and try again.`
        );
        return;
      }

      if (dob && card.dobHash) {
        const enteredDobHash = await hashVerificationValue(dob);
        if (enteredDobHash !== card.dobHash) {
          setErrorMsg('Verification failed: Date of Birth does not match student records.');
          return;
        }
      }

      if (pin && card.pinHash) {
        const enteredPinHash = await hashVerificationValue(pin);
        if (enteredPinHash !== card.pinHash) {
          setErrorMsg('Verification failed: Incorrect security PIN.');
          return;
        }
      }

      setResultCard(card);
      if (card.exams && card.exams.length > 0) {
        setSelectedExam(card.exams[0]);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to fetch result card from Firebase Realtime Database.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const dob = params.get('dob') || '';
    const pin = params.get('pin') || '';
    if (id) {
      setStudentIdInput(id);
      setDobInput(dob);
      setPinInput(pin);
      void performSearch(id, dob, pin);
    }
  }, []);

  useEffect(() => {
    if (resultCard) {
      setPrintError(null);
      const timer = setTimeout(() => {
        const el = document.getElementById('verified-result-section');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [resultCard]);

  useEffect(() => {
    if (isPrintView) {
      document.body.classList.add('print-layout-active');
    } else {
      document.body.classList.remove('print-layout-active');
    }
    return () => {
      document.body.classList.remove('print-layout-active');
    };
  }, [isPrintView]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void performSearch(studentIdInput, dobInput, pinInput);
  };

  const handlePrint = () => {
    setPrintError(null);
    const isInsideIframe = typeof window !== 'undefined' && window.self !== window.top;
    if (isInsideIframe) {
      setIsPrintView(true);
      setPrintError('Opened print-ready layout below. Use your browser print or screenshot tool to save PDF.');
      return;
    }
    try {
      document.body.classList.add('printing-result-doc');
      const cleanup = () => {
        document.body.classList.remove('printing-result-doc');
      };
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
      setTimeout(cleanup, 2500);
    } catch {
      document.body.classList.remove('printing-result-doc');
      setIsPrintView(true);
      setPrintError('Opened print-ready layout below because direct printing is restricted in this frame.');
    }
  };

  if (isPrintView && resultCard && selectedExam) {
    return (
      <div className="min-h-screen bg-white text-slate-900 p-4 sm:p-8 font-sans antialiased selection:bg-slate-200">
        <div className="fixed top-0 left-0 right-0 bg-[#072B1B] text-white p-3.5 flex flex-wrap justify-between items-center gap-3 print:hidden z-50 shadow-lg">
          <div className="flex items-center gap-2">
            <FgeiCrestBadge className="w-7 h-7" />
            <span className="text-xs font-bold tracking-tight">Print-Ready Academic Transcript</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                try {
                  window.print();
                } catch {
                  setPrintError('Please use your device screenshot or browser menu to print.');
                }
              }}
              className="px-3.5 py-1.5 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-bold rounded-lg transition-all cursor-pointer"
            >
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={() => setIsPrintView(false)}
              className="px-3.5 py-1.5 bg-[rgba(255,255,255,0.15)] hover:bg-[rgba(255,255,255,0.25)] text-white font-bold rounded-lg transition-all cursor-pointer"
            >
              Exit Layout
            </button>
          </div>
        </div>

        <div className="max-w-3xl mx-auto my-20 sm:my-14 p-4 sm:p-10 border-2 border-slate-900 rounded-lg space-y-6 sm:space-y-8 bg-white shadow-xs">
          <div className="text-center pb-5 sm:pb-6 border-b-2 border-slate-900 space-y-1">
            <h1 className="text-lg sm:text-2xl font-black tracking-tight uppercase">
              FG Public High School (Boys) Peshawar Cantt
            </h1>
            <p className="text-xs text-slate-600 font-semibold tracking-wide">
              Khyber Road Peshawar Cantt • FGEI (C/G) Directorate
            </p>
            <div className="inline-block px-3 py-1 bg-slate-100 border border-slate-300 text-[10px] font-black uppercase tracking-widest mt-2 rounded">
              Official Statement of Marks (Verified)
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6 text-xs border-b border-slate-300 pb-6">
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Student Name</span>
              <span className="font-bold text-sm text-slate-900">{resultCard.studentName}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Unique Student ID</span>
              <span className="font-mono font-bold text-sm text-slate-900">{resultCard.studentId}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Father / Guardian</span>
              <span className="font-bold text-slate-900">{resultCard.guardianName}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Class &amp; Section</span>
              <span className="font-bold text-slate-900">Class {resultCard.classSection}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Roll Number</span>
              <span className="font-mono font-bold text-slate-900">{resultCard.rollNumber}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Academic Session</span>
              <span className="font-bold text-slate-900">{resultCard.academicSession}</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-800">
                Examination Category: <strong className="text-slate-900 underline">{selectedExam.examName}</strong>
              </h3>
              <span className="text-[10px] text-slate-500 font-semibold">
                Compiled: {selectedExam.displayDate || '2026-08-15'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b-2 border-slate-900 text-[10px] uppercase font-bold text-slate-600">
                    <th className="py-2.5 pr-3">Subject Title</th>
                    <th className="py-2.5 px-3 text-right">Obtained Marks</th>
                    <th className="py-2.5 px-3 text-right">Max Marks</th>
                    <th className="py-2.5 px-3 text-center">Grade</th>
                    <th className="py-2.5 pl-3">Performance Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {selectedExam.scores.map((score, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-3 pr-3 font-bold text-slate-900">{score.subjectName}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                        {score.obtainedMarks}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-600">{score.totalMarks}</td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-900">{score.grade}</td>
                      <td className="py-3 pl-3 text-slate-600 italic text-[11px]">
                        {score.remarks || 'Satisfactory'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-900 font-extrabold text-slate-900 bg-slate-50">
                    <td className="py-3 pr-3">TOTAL PERFORMANCE SUMMARY</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-950">{selectedExam.totalObtained}</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-600">{selectedExam.totalMax}</td>
                    <td className="py-3 px-3 text-center font-mono bg-slate-200">{selectedExam.grade}</td>
                    <td className="py-3 pl-3 text-xs">
                      Aggregate Percentage: <strong>{selectedExam.percentage}%</strong>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="border border-slate-300 p-3 rounded bg-slate-50">
              <span className="text-[9px] font-bold text-slate-500 uppercase block">Percentage</span>
              <span className="text-lg font-black text-slate-900">{selectedExam.percentage}%</span>
            </div>
            <div className="border border-slate-300 p-3 rounded bg-slate-50">
              <span className="text-[9px] font-bold text-slate-500 uppercase block">Aggregate Grade</span>
              <span className="text-lg font-black text-slate-900">{selectedExam.grade}</span>
            </div>
            <div className="border border-slate-300 p-3 rounded bg-slate-50">
              <span className="text-[9px] font-bold text-slate-500 uppercase block">Registry Position</span>
              <span className="text-lg font-black text-slate-900">{selectedExam.position || 'N/A'}</span>
            </div>
            <div className="border border-slate-300 p-3 rounded bg-slate-50">
              <span className="text-[9px] font-bold text-slate-500 uppercase block">Final Result</span>
              <span className="text-lg font-black text-emerald-700">{selectedExam.status}</span>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-300 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 font-bold block mb-1">Class Teacher Academic Report</span>
                <p className="text-[11px] text-slate-700 italic">
                  "{resultCard.progressNotes || 'Consistently shows active interest in classwork and adheres to school discipline.'}"
                </p>
              </div>
              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 font-bold block mb-1">Controller Remarks</span>
                <span className="text-[11px] font-bold text-slate-800">
                  {selectedExam.remarks || 'Passed the examination successfully.'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-between items-end gap-4 pt-6 text-[10px] text-slate-500">
              <div>
                <span className="block border-t border-slate-400 pt-1 font-bold w-32 text-center">Class Teacher</span>
              </div>
              <div className="text-center font-mono text-[9px] text-slate-400 bg-slate-100 p-2 rounded border border-slate-200">
                VERIFIED SECURE ID: {resultCard.studentId.toUpperCase()}-{selectedExam.id.toUpperCase()}
                <br />
                FGEI (C/G) DIRECTORATE REGISTRY
              </div>
              <div className="text-right">
                <span className="block border-t border-slate-400 pt-1 font-bold w-36 text-center">
                  Controller of Examinations
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl xl:max-w-6xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8 text-slate-900">
      <div className="text-center space-y-2.5 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#0A5C36]">
          <ShieldCheck className="w-4 h-4 text-[#0A5C36]" />
          <span>Official Student Verification Portal</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Check Student Academic Results
        </h1>
        <p className="text-sm text-slate-600">
          Enter your unique Student ID (e.g. <span className="font-mono font-bold text-[#0A5C36]">950123</span>) to retrieve your verified Firebase Realtime Database transcript.
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-md max-w-2xl mx-auto"
      >
        <form onSubmit={handleSearch} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Unique Student ID <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={studentIdInput}
                onChange={(e) => setStudentIdInput(e.target.value)}
                placeholder="e.g. 950123"
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-mono font-bold text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[rgba(10,92,54,0.20)] focus:border-[#0A5C36] uppercase tracking-wider transition-all"
                required
              />
              <Search className="w-5 h-5 text-slate-400 absolute left-3 top-3.5" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wide">
                Date of Birth (Optional Verification)
              </label>
              <input
                type="date"
                value={dobInput}
                onChange={(e) => setDobInput(e.target.value)}
                className="w-full h-[46px] min-h-[46px] block px-3.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[rgba(10,92,54,0.20)] focus:border-[#0A5C36] transition-all cursor-pointer appearance-none text-left"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5 uppercase tracking-wide">
                Security PIN (Optional)
              </label>
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="e.g. 1234"
                className="w-full h-[46px] min-h-[46px] block px-3.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[rgba(10,92,54,0.20)] focus:border-[#0A5C36] font-mono transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Searching Cloud Records...
              </>
            ) : (
              <>
                <Search className="w-4.5 h-4.5 stroke-[2.5]" />
                Check Student Result
              </>
            )}
          </button>
        </form>
      </motion.div>

      <AnimatePresence>
      {errorMsg && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="max-w-2xl mx-auto bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-start gap-3 text-xs sm:text-sm"
        >
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Result Lookup Failed</div>
            <div>{errorMsg}</div>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      {resultCard && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          id="verified-result-section"
          className="bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden print:shadow-none print:border-none scroll-mt-8"
        >
          <div className="bg-[#0A5C36] text-white p-4 sm:p-8 border-b-4 border-[#D4AF37] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-2.5 mb-1.5">
                <FgeiCrestBadge className="w-8 h-8" />
                <span className="text-xs text-[#D4AF37] font-bold uppercase tracking-widest">
                  Official Academic Transcript
                </span>
              </div>
              <h2 className="font-display text-lg sm:text-2xl font-extrabold tracking-tight">
                FG PUBLIC HIGH SCHOOL (BOYS) PESHAWAR CANTT
              </h2>
              <p className="text-xs text-emerald-100 mt-0.5">
                Khyber Road Peshawar Cantt • FGEI (C/G) Directorate
              </p>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-2 print:hidden w-full sm:w-auto">
              <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setIsPrintView(true)}
                  className="flex-1 sm:flex-none justify-center px-4 py-2.5 min-h-[40px] bg-[rgba(255,255,255,0.15)] hover:bg-[rgba(255,255,255,0.25)] text-white font-bold text-xs rounded-lg flex items-center gap-1.5 transition-all cursor-pointer border border-[rgba(255,255,255,0.28)]"
                >
                  <FileText className="w-4 h-4 text-[#D4AF37]" /> View Print-Ready Layout
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="flex-1 sm:flex-none justify-center px-4 py-2.5 min-h-[40px] bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-bold text-xs rounded-lg flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Print / Save PDF
                </button>
              </div>
              {printError && (
                <div className="bg-[rgba(255,255,255,0.10)] border border-[rgba(255,255,255,0.22)] text-emerald-50 px-3 py-1.5 rounded-lg text-[10px] font-semibold max-w-xs text-left sm:text-right">
                  {printError}
                </div>
              )}
            </div>
          </div>

          <div className="p-4 sm:p-8 space-y-6 sm:space-y-8">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-3 flex justify-center">
                {resultCard.photoUrl ? (
                  <img
                    src={resultCard.photoUrl}
                    alt={resultCard.studentName}
                    className="w-28 h-28 rounded-xl object-cover border-2 border-[rgba(10,92,54,0.32)] shadow-sm bg-white"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-28 h-28 rounded-xl bg-[#0A5C36] text-white font-display font-extrabold text-3xl flex items-center justify-center border-2 border-[#D4AF37] shadow-sm">
                    {resultCard.studentName.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="md:col-span-9 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Student Name</span>
                  <span className="font-bold text-slate-900 text-sm">{resultCard.studentName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Student ID</span>
                  <span className="font-mono font-bold text-[#0A5C36] text-sm">{resultCard.studentId}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Father / Guardian</span>
                  <span className="font-semibold text-slate-900">{resultCard.guardianName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Class &amp; Section</span>
                  <span className="font-bold text-slate-900">Class {resultCard.classSection}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Roll Number</span>
                  <span className="font-mono font-bold text-slate-900">{resultCard.rollNumber}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Academic Session</span>
                  <span className="font-semibold text-slate-900">{resultCard.academicSession}</span>
                </div>
              </div>
            </div>

            {resultCard.exams.length > 0 ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                  <span className="text-xs font-bold text-slate-600 uppercase tracking-wider mr-2">
                    Available Exams:
                  </span>
                  {resultCard.exams.map((exam) => (
                    <button
                      type="button"
                      key={exam.id}
                      onClick={() => setSelectedExam(exam)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        selectedExam?.id === exam.id
                          ? 'bg-[#0A5C36] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
                      }`}
                    >
                      {exam.examName}
                    </button>
                  ))}
                </div>

                {selectedExam && (
                  <div className="space-y-6">
                    {/* Mobile Card View for Subject Marks */}
                    <div className="sm:hidden space-y-2.5 print:hidden">
                      {selectedExam.scores.map((score, idx) => (
                        <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="font-bold text-sm text-slate-900">{score.subjectName}</div>
                            <span
                              className={`shrink-0 px-2 py-0.5 rounded font-mono font-bold text-xs ${
                                score.grade.startsWith('A')
                                  ? 'bg-[rgba(10,92,54,0.10)] text-[#0A5C36]'
                                  : 'bg-slate-200 text-slate-800'
                              }`}
                            >
                              Grade {score.grade}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500">Marks Obtained</span>
                            <span className="font-mono font-bold text-slate-900">
                              <span className="text-[#0A5C36] text-sm">{score.obtainedMarks}</span> / {score.totalMarks}
                            </span>
                          </div>
                          {score.remarks && (
                            <div className="text-[11px] text-slate-600 italic border-t border-slate-200 pt-1.5">
                              {score.remarks}
                            </div>
                          )}
                        </div>
                      ))}
                      <div className="bg-[#0A5C36] text-white rounded-xl p-4 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">Total Score</div>
                          <div className="font-mono font-extrabold text-lg">
                            {selectedExam.totalObtained} / {selectedExam.totalMax}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="bg-[#D4AF37] text-[#072B1B] px-2.5 py-1 rounded text-xs font-extrabold">
                            {selectedExam.grade} ({selectedExam.percentage}%)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Desktop / Print Table View */}
                    <div className="hidden sm:block print:block overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider">
                          <tr>
                            <th className="p-3">Subject</th>
                            <th className="p-3 text-right">Obtained Marks</th>
                            <th className="p-3 text-right">Total Marks</th>
                            <th className="p-3 text-center">Grade</th>
                            <th className="p-3">Remarks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {selectedExam.scores.map((score, idx) => (
                            <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                              <td className="p-3 font-bold text-slate-900">{score.subjectName}</td>
                              <td className="p-3 text-right font-mono font-bold text-slate-900">{score.obtainedMarks}</td>
                              <td className="p-3 text-right font-mono text-slate-500">{score.totalMarks}</td>
                              <td className="p-3 text-center">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded font-mono font-bold text-[11px] ${
                                    score.grade.startsWith('A')
                                      ? 'bg-[rgba(10,92,54,0.10)] text-[#0A5C36]'
                                      : 'bg-slate-100 text-slate-800'
                                  }`}
                                >
                                  {score.grade}
                                </span>
                              </td>
                              <td className="p-3 text-slate-600 italic">{score.remarks || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-slate-50 border-t-2 border-slate-300 font-bold text-slate-900">
                          <tr>
                            <td className="p-3 text-sm">TOTAL SCORE</td>
                            <td className="p-3 text-right text-sm font-mono text-[#0A5C36]">
                              {selectedExam.totalObtained}
                            </td>
                            <td className="p-3 text-right text-sm font-mono text-slate-500">
                              {selectedExam.totalMax}
                            </td>
                            <td className="p-3 text-center">
                              <span className="bg-[#D4AF37] text-[#072B1B] px-2.5 py-1 rounded text-xs font-extrabold">
                                {selectedExam.grade}
                              </span>
                            </td>
                            <td className="p-3 text-xs text-slate-700">
                              Percentage: <strong>{selectedExam.percentage}%</strong>
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">Percentage</span>
                        <span className="text-2xl font-black text-[#0A5C36] font-mono">{selectedExam.percentage}%</span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">Overall Grade</span>
                        <span className="text-2xl font-black text-slate-900">{selectedExam.grade}</span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">Class Position</span>
                        <span className="text-2xl font-black text-[#0A5C36] font-mono">{selectedExam.position || 'N/A'}</span>
                      </div>
                      <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">Status</span>
                        <span className={`text-2xl font-black ${selectedExam.status === 'Fail' ? 'text-rose-600' : 'text-emerald-700'}`}>
                          {selectedExam.status}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
                          <FileText className="w-4 h-4 text-[#0A5C36]" />
                          Official Result Status &amp; Controller Remarks
                        </h4>
                        {selectedExam.status === 'Fail' ? (
                          <span className="bg-rose-50 text-rose-700 text-[10px] font-bold px-2.5 py-0.5 rounded border border-rose-200">
                            FAIL DUE TO SUBJECT FAILURES
                          </span>
                        ) : (
                          <span className="bg-emerald-50 text-[#0A5C36] text-[10px] font-bold px-2.5 py-0.5 rounded border border-emerald-200">
                            PASSED &amp; PROMOTED
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                            Subject Failures
                          </span>
                          <span className="text-xs font-semibold text-slate-800">
                            {(() => {
                              const fails = selectedExam.scores.filter((s) => {
                                const obt = Number(s.obtainedMarks);
                                const tot = Number(s.totalMarks) || 100;
                                return (obt / tot) * 100 < 50;
                              });
                              return fails.length > 0
                                ? `${fails.length} paper(s) failed (${fails.map((f) => f.subjectName).join(', ')})`
                                : 'Zero subject failures (Passed in all papers)';
                            })()}
                          </span>
                        </div>

                        <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                            Controller Remarks
                          </span>
                          <span
                            className={`text-xs font-bold ${
                              selectedExam.status === 'Fail' ? 'text-rose-700' : 'text-slate-900'
                            }`}
                          >
                            {selectedExam.remarks ||
                              (selectedExam.status === 'Fail'
                                ? 'FAIL (Failed in 2 or more subjects)'
                                : 'Passed the examination successfully.')}
                          </span>
                        </div>
                      </div>

                      <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                        <span className="text-[10px] text-slate-500 uppercase font-bold block mb-1">
                          Class Teacher Academic Report
                        </span>
                        <p className="text-xs text-slate-700 italic">
                          "{resultCard.progressNotes || 'Consistently shows active interest in classwork and adheres to school discipline.'}"
                        </p>
                      </div>

                      <div className="text-[10px] text-slate-500 text-right font-semibold">
                        Controller of Examinations • Federal Board of Intermediate &amp; Secondary Education
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 p-6 rounded-xl text-center text-xs">
                <AlertCircle className="w-8 h-8 text-amber-600 mx-auto mb-2" />
                <div className="font-bold text-sm">No Published Results Found</div>
                <div>
                  Results for student {resultCard.studentName} ({resultCard.studentId}) are currently being compiled by the examination branch.
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};
