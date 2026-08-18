import React, { useState, useEffect } from 'react';
import { store } from '../../lib/store';
import { Student, ExamResult } from '../../types';
import {
  Search, ShieldCheck, Printer, AlertCircle, CheckCircle2, XCircle,
  FileText, Award, Calendar, User, UserCheck, ArrowLeft, RefreshCw
} from 'lucide-react';

export const CheckResultPage: React.FC = () => {
  const [studentIdInput, setStudentIdInput] = useState('950123');
  const [dobInput, setDobInput] = useState('');
  const [pinInput, setPinInput] = useState('');
  
  const [searchedStudent, setSearchedStudent] = useState<Student | null>(null);
  const [examResults, setExamResults] = useState<ExamResult[]>([]);
  const [selectedExam, setSelectedExam] = useState<ExamResult | null>(null);
  
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const [isPrintView, setIsPrintView] = useState(false);

  // URL Query Params auto-lookup for iframe-safe printable pages
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    const dob = params.get('dob') || '';
    const pin = params.get('pin') || '';
    const autoPrint = params.get('print') === 'true';

    if (id) {
      setStudentIdInput(id);
      setDobInput(dob);
      setPinInput(pin);
      
      const foundStudent = store.getStudentByUniqueId(id.trim().toUpperCase());
      if (foundStudent) {
        setSearchedStudent(foundStudent);
        const results = store.getResultsForStudent(foundStudent.studentId);
        setExamResults(results);
        if (results.length > 0) {
          setSelectedExam(results[0]);
        }
        setHasSearched(true);

        if (autoPrint) {
          setTimeout(() => {
            try {
              window.print();
            } catch (err) {
              console.error("Auto print failed: ", err);
            }
          }, 800);
        }
      }
    }
  }, []);

  // High-reliability viewport scroll effect
  useEffect(() => {
    if (searchedStudent) {
      setPrintError(null);
      const timer = setTimeout(() => {
        const el = document.getElementById('verified-result-section');
        if (el) {
          const rect = el.getBoundingClientRect();
          const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
          const targetY = rect.top + scrollTop - 40; // 40px offset for elegant header spacing
          
          try {
            window.scrollTo({
              top: targetY,
              behavior: 'smooth'
            });
          } catch (e) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [searchedStudent]);

  // Sync body-class with print mode to hide header/footer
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

  const performSearch = (studentId: string, dob: string, pin: string) => {
    setErrorMsg(null);
    setPrintError(null);
    setSearchedStudent(null);
    setExamResults([]);
    setSelectedExam(null);
    setHasSearched(true);

    const cleanId = studentId.trim().toUpperCase();
    if (!cleanId) {
      setErrorMsg("Please enter a valid Student ID.");
      return;
    }

    const foundStudent = store.getStudentByUniqueId(cleanId);
    if (!foundStudent) {
      setErrorMsg(`No active record found for Student ID "${cleanId}". Please check the ID and try again.`);
      return;
    }

    // Optional Verification Check if DOB or PIN provided
    if (dob && foundStudent.dateOfBirth !== dob) {
      setErrorMsg("Verification failed: Date of Birth does not match student records.");
      return;
    }

    if (pin && foundStudent.verifiedPin && foundStudent.verifiedPin !== pin) {
      setErrorMsg("Verification failed: Incorrect security PIN.");
      return;
    }

    // Success
    setSearchedStudent(foundStudent);
    const results = store.getResultsForStudent(foundStudent.studentId);
    setExamResults(results);
    if (results.length > 0) {
      setSelectedExam(results[0]);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(studentIdInput, dobInput, pinInput);
  };

  const handlePrint = () => {
    setPrintError(null);
    const isInsideIframe = typeof window !== 'undefined' && window.self !== window.top;
    
    if (isInsideIframe) {
      // Direct opening in new tab with auto-print to bypass iframe security sandbox blocks
      const printUrl = `${window.location.origin}${window.location.pathname}?id=${searchedStudent?.studentId}&dob=${dobInput}&pin=${pinInput}&print=true`;
      window.open(printUrl, '_blank');
    } else {
      try {
        window.print();
      } catch (err) {
        const printUrl = `${window.location.origin}${window.location.pathname}?id=${searchedStudent?.studentId}&dob=${dobInput}&pin=${pinInput}&print=true`;
        window.open(printUrl, '_blank');
      }
    }
  };

  if (isPrintView && searchedStudent && selectedExam) {
    return (
      <div className="min-h-screen bg-white text-slate-900 p-4 sm:p-8 font-sans antialiased selection:bg-slate-200">
        {/* Bypass Navigation Bar */}
        <div className="fixed top-0 left-0 right-0 bg-slate-900 text-white p-3.5 flex flex-wrap justify-between items-center gap-3 print:hidden z-50 shadow-lg">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center">FG</div>
            <span className="text-xs font-bold tracking-tight">Print-Ready Academic Transcript</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 hidden sm:inline">📱 Safe for screenshots &amp; mobile shares</span>
            <button
              onClick={() => {
                try { window.print(); } catch (err) { alert("Standard print trigger failed. Please capture a screenshot of this layout."); }
              }}
              className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg transition-all cursor-pointer"
            >
              Print / Save PDF
            </button>
            <button
              onClick={() => setIsPrintView(false)}
              className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg transition-all cursor-pointer"
            >
              Exit Layout
            </button>
          </div>
        </div>

        {/* Outer Transcript Container */}
        <div className="max-w-3xl mx-auto my-12 p-6 sm:p-10 border-2 border-slate-900 rounded-lg space-y-8 bg-white shadow-xs">
          {/* Letterhead */}
          <div className="text-center pb-6 border-b-2 border-slate-900 space-y-1">
            <h1 className="text-2xl font-black tracking-tight uppercase">FG Public (Boys) School Peshawar Cantt</h1>
            <p className="text-xs text-slate-600 font-semibold tracking-wide">Khyber Road Peshawar Cantt • Federal Directorate of Education</p>
            <div className="inline-block px-3 py-1 bg-slate-100 border border-slate-300 text-[10px] font-black uppercase tracking-widest mt-2 rounded">
              Official Statement of Marks (Verified)
            </div>
          </div>

          {/* Student Dossier */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6 text-xs border-b border-slate-300 pb-6">
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Student Name</span>
              <span className="font-bold text-sm text-slate-900">{searchedStudent.name}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Unique Student ID</span>
              <span className="font-mono font-bold text-sm text-slate-900">{searchedStudent.studentId}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Father / Guardian</span>
              <span className="font-bold text-slate-900">{searchedStudent.guardianName}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Class &amp; Section</span>
              <span className="font-bold text-slate-900">Class {searchedStudent.classSection}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Roll Number</span>
              <span className="font-mono font-bold text-slate-900">{searchedStudent.rollNumber}</span>
            </div>
            <div>
              <span className="text-slate-500 block uppercase font-bold text-[10px]">Academic Session</span>
              <span className="font-bold text-slate-900">{searchedStudent.academicSession}</span>
            </div>
          </div>

          {/* Transcript Marks Table */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-800">
                Examination Category: <strong className="text-slate-900 underline">{selectedExam.examName}</strong>
              </h3>
              <span className="text-[10px] text-slate-500 font-semibold">Compiled: {selectedExam.createdAt || "2026-08-15"}</span>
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
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="py-3 pr-3 font-bold text-slate-900">{score.subjectName}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">{score.obtainedMarks}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-600">{score.totalMarks}</td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-900">{score.grade}</td>
                      <td className="py-3 pl-3 text-slate-600 italic text-[11px]">{score.remarks || 'Satisfactory'}</td>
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

          {/* Performance Summary Metrics */}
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

          {/* Signatures & Official Validation Footer */}
          <div className="pt-6 border-t border-slate-300 space-y-4">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 font-bold block mb-1">Class Teacher Academic Report</span>
                <p className="text-[11px] text-slate-700 italic">
                  "{searchedStudent.progressNotes || "Consistently shows active interest in classwork and adheres to school discipline."}"
                </p>
              </div>
              <div className="bg-slate-50 p-3 rounded border border-slate-200">
                <span className="text-[9px] text-slate-500 font-bold block mb-1">Controller Remarks</span>
                <span className="text-[11px] font-bold text-slate-800">
                  {selectedExam.remarks || "Passed the examination successfully."}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-end pt-6 text-[10px] text-slate-500">
              <div>
                <span className="block border-t border-slate-400 pt-1 font-bold w-32 text-center">Class Teacher</span>
              </div>
              <div className="text-center font-mono text-[9px] text-slate-400 bg-slate-100 p-2 rounded border border-slate-200">
                VERIFIED SECURE ID: {searchedStudent.studentId.toUpperCase()}-{selectedExam.id.toUpperCase()}<br/>
                FG FEDERAL EDUCATION REGISTRY
              </div>
              <div className="text-right">
                <span className="block border-t border-slate-400 pt-1 font-bold w-36 text-center">Controller of Examinations</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8 text-white">
      {/* Search Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-500/10 text-amber-300 text-xs font-bold uppercase tracking-wider border border-amber-500/20 backdrop-blur-md">
          <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
          Official Student Verification Portal
        </div>
        <h1 className="text-3xl font-black text-white tracking-tight">
          Check Student Academic Results
        </h1>
        <p className="text-sm text-slate-300">
          Enter your unique Student ID (e.g. <span className="font-mono font-bold text-amber-400">950123</span>) to access your verified official report card.
        </p>
      </div>

      {/* Lookup Form */}
      <div className="bg-[#0A0F24] border border-white/12 rounded-3xl p-6 sm:p-8 shadow-lg max-w-2xl mx-auto">
        <form onSubmit={handleSearch} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
              Unique Student ID <span className="text-amber-400">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={studentIdInput}
                onChange={(e) => setStudentIdInput(e.target.value)}
                placeholder="e.g. 950123"
                className="w-full pl-10 pr-4 py-3 bg-[#080D24] border border-white/12 rounded-2xl text-white font-mono font-bold text-sm focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 uppercase tracking-wider transition-all"
                required
              />
              <Search className="w-5 h-5 text-slate-400 absolute left-3 top-3.5" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wide">
                Date of Birth (Optional Verification)
              </label>
              <input
                type="date"
                value={dobInput}
                onChange={(e) => setDobInput(e.target.value)}
                className="w-full h-[46px] min-h-[46px] block px-3.5 bg-[#080D24] border border-white/12 rounded-2xl text-white text-xs focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all cursor-pointer [&::-webkit-calendar-picker-indicator]:invert [&::-webkit-calendar-picker-indicator]:opacity-80 appearance-none text-left"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wide">
                Security PIN / Roll No (Optional)
              </label>
              <input
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="e.g. 1234"
                className="w-full h-[46px] min-h-[46px] block px-3.5 bg-[#080D24] border border-white/12 rounded-2xl text-white text-xs focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 font-mono transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm rounded-full shadow-lg shadow-amber-500/20 hover:shadow-amber-500/35 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Search className="w-4.5 h-4.5 text-slate-950 stroke-[3]" />
            Check Student Result
          </button>
        </form>
      </div>

      {/* Error State */}
      {errorMsg && (
        <div className="max-w-2xl mx-auto bg-rose-950/20 border border-rose-900/50 text-rose-300 p-4 rounded-xl flex items-start gap-3 text-xs sm:text-sm">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Result Lookup Failed</div>
            <div>{errorMsg}</div>
          </div>
        </div>
      )}

      {/* Result Display Card (Printable) */}
      {searchedStudent && (
        <div id="verified-result-section" className="bg-[#0A0F24] border border-white/12 rounded-3xl shadow-xl overflow-hidden print:shadow-none print:border-none scroll-mt-8">
          {/* Printable Official Banner */}
          <div className="bg-gradient-to-r from-[#050817] via-[#080D24] to-[#0A0F24] text-white p-6 sm:p-8 border-b-4 border-amber-500 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 font-black text-sm flex items-center justify-center">
                  FG
                </div>
                <span className="text-xs text-amber-400 font-bold uppercase tracking-widest">Official Academic Transcript</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                FG PUBLIC (BOYS) SCHOOL PESHAWAR CANTT
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">Khyber Road Peshawar Cantt • Federal Directorate of Education</p>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-2 print:hidden">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setIsPrintView(true)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs rounded-full flex items-center gap-1.5 shadow-sm transition-all cursor-pointer border border-white/10"
                >
                  <FileText className="w-4 h-4" /> View Print-Ready Layout
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Print / Save PDF
                </button>
              </div>
              {printError && (
                <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 px-3 py-1.5 rounded-lg text-[10px] font-semibold max-w-xs animate-pulse text-left sm:text-right">
                  ⚠️ {printError}
                </div>
              )}
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            {/* Student Profile Overview */}
            <div className="bg-[#080D24] border border-white/10 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-3 flex justify-center">
                <img
                  src={searchedStudent.photoUrl}
                  alt={searchedStudent.name}
                  className="w-28 h-28 rounded-xl object-cover border-2 border-amber-500/30 shadow-md"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="md:col-span-9 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Student Name</span>
                  <span className="font-bold text-white text-sm">{searchedStudent.name}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Student ID</span>
                  <span className="font-mono font-bold text-amber-400 text-sm">{searchedStudent.studentId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Father / Guardian</span>
                  <span className="font-semibold text-white">{searchedStudent.guardianName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Class &amp; Section</span>
                  <span className="font-bold text-white">Class {searchedStudent.classSection}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Roll Number</span>
                  <span className="font-mono font-bold text-white">{searchedStudent.rollNumber}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-semibold">Academic Session</span>
                  <span className="font-semibold text-white">{searchedStudent.academicSession}</span>
                </div>
              </div>
            </div>

            {/* Exam Selector Tabs */}
            {examResults.length > 0 ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider mr-2">Available Exams:</span>
                  {examResults.map((exam) => (
                    <button
                      key={exam.id}
                      onClick={() => setSelectedExam(exam)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        selectedExam?.id === exam.id
                          ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10'
                          : 'bg-[#080D24] text-slate-300 hover:bg-[#0B1028] border border-white/10'
                      }`}
                    >
                      {exam.examName}
                    </button>
                  ))}
                </div>

                {selectedExam && (
                  <div className="space-y-6">
                    {/* Marks Table */}
                    <div className="overflow-x-auto border border-white/10 rounded-xl">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#080D24] text-amber-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                          <tr>
                            <th className="p-3">Subject</th>
                            <th className="p-3 text-right">Obtained Marks</th>
                            <th className="p-3 text-right">Total Marks</th>
                            <th className="p-3 text-center">Grade</th>
                            <th className="p-3">Remarks</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {selectedExam.scores.map((score, idx) => (
                            <tr key={idx} className={idx % 2 === 0 ? 'bg-[#0A0F24]' : 'bg-[#080D24]/60'}>
                              <td className="p-3 font-bold text-white">{score.subjectName}</td>
                              <td className="p-3 text-right font-mono font-bold text-white">{score.obtainedMarks}</td>
                              <td className="p-3 text-right font-mono text-slate-400">{score.totalMarks}</td>
                              <td className="p-3 text-center">
                                <span className={`inline-block px-2 py-0.5 rounded font-mono font-bold text-[11px] ${
                                  score.grade.startsWith('A')
                                    ? 'bg-amber-500/10 text-amber-400'
                                    : 'bg-white/10 text-white'
                                }`}>
                                  {score.grade}
                                </span>
                              </td>
                              <td className="p-3 text-slate-300 italic">{score.remarks || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-[#080D24] border-t-2 border-white/10 font-bold text-white">
                          <tr>
                            <td className="p-3 text-sm">TOTAL SCORE</td>
                            <td className="p-3 text-right text-sm font-mono text-amber-400">{selectedExam.totalObtained}</td>
                            <td className="p-3 text-right text-sm font-mono text-slate-400">{selectedExam.totalMax}</td>
                            <td className="p-3 text-center">
                              <span className="bg-amber-500 text-slate-950 px-2 py-1 rounded text-xs font-extrabold shadow-sm">
                                {selectedExam.grade}
                              </span>
                            </td>
                            <td className="p-3 text-xs text-slate-300">
                              Percentage: <strong>{selectedExam.percentage}%</strong>
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    {/* Result Metrics Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="bg-[#080D24] border border-white/10 p-4 rounded-xl text-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Percentage</span>
                        <span className="text-2xl font-black text-amber-400">{selectedExam.percentage}%</span>
                      </div>
                      <div className="bg-[#080D24] border border-white/10 p-4 rounded-xl text-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Overall Grade</span>
                        <span className="text-2xl font-black text-white">{selectedExam.grade}</span>
                      </div>
                      <div className="bg-[#080D24] border border-white/10 p-4 rounded-xl text-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Class Position</span>
                        <span className="text-2xl font-black text-amber-400">{selectedExam.position || 'N/A'}</span>
                      </div>
                      <div className="bg-[#080D24] border border-white/10 p-4 rounded-xl text-center">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Status</span>
                        <span className="text-2xl font-black text-white">{selectedExam.status}</span>
                      </div>
                    </div>

                    {/* Official Exam Remarks */}
                    <div className="bg-[#080D24] border border-white/10 rounded-2xl p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <h4 className="font-bold text-white text-xs uppercase tracking-wider flex items-center gap-2">
                          <FileText className="w-4 h-4 text-amber-400" />
                          Official Result Status &amp; Controller Remarks
                        </h4>
                        {selectedExam.status === 'Fail' ? (
                          <span className="bg-rose-950/30 text-rose-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-rose-900/50">
                            FAIL DUE TO SUBJECT FAILURES
                          </span>
                        ) : (
                          <span className="bg-amber-500/10 text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/20">
                            PASSED &amp; PROMOTED
                          </span>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="bg-[#0A0F24] p-3.5 rounded-xl border border-white/10 shadow-xs">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Subject Failures</span>
                          <span className="text-xs font-semibold text-slate-200">
                            {(() => {
                              const fails = selectedExam.scores.filter(s => {
                                const obt = Number(s.obtainedMarks);
                                const tot = Number(s.totalMarks) || 100;
                                return (obt / tot) * 100 < 50;
                              });
                              return fails.length > 0 
                                ? `${fails.length} paper(s) failed (${fails.map(f => f.subjectName).join(', ')})`
                                : "Zero subject failures (Passed in all papers)";
                            })()}
                          </span>
                        </div>

                        <div className="bg-[#0A0F24] p-3.5 rounded-xl border border-white/10 shadow-xs">
                          <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Controller Remarks</span>
                          <span className={`text-xs font-bold ${selectedExam.status === 'Fail' ? 'text-rose-400' : 'text-slate-200'}`}>
                            {selectedExam.remarks || (selectedExam.status === 'Fail' ? "FAIL (Failed in 2 or more subjects)" : "Passed the examination successfully.")}
                          </span>
                        </div>
                      </div>

                      <div className="bg-[#0A0F24] p-3.5 rounded-xl border border-white/10 shadow-xs">
                        <span className="text-[10px] text-slate-400 uppercase font-bold block mb-1">Class Teacher Academic Report</span>
                        <p className="text-xs text-slate-300 italic">
                          "{searchedStudent.progressNotes || "Consistently shows active interest in classwork and adheres to school discipline."}"
                        </p>
                      </div>

                      <div className="text-[10px] text-slate-400 text-right font-semibold">
                        Controller of Examinations • Federal Board of Intermediate &amp; Secondary Education
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-amber-950/20 border border-amber-900/40 text-amber-300 p-6 rounded-xl text-center text-xs">
                <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                <div className="font-bold text-sm">No Published Results Found</div>
                <div>Results for student {searchedStudent.name} ({searchedStudent.studentId}) are currently being compiled by the examination branch.</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
