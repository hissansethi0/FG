import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import {
  Student,
  ExamResult,
  TeacherRemark,
  StudentProgressEntry,
  TimetableEntry,
  Announcement,
  StudentAttendance,
  FeeChallan,
  FeeChallanStatus,
  FeePayment,
} from '../../types';
import {
  Calendar,
  Clock,
  FileText,
  Award,
  AlertCircle,
  RefreshCw,
  LogOut,
  Bell,
  ClipboardList,
  User,
  Wallet,
  Printer,
  Receipt,
  X,
} from 'lucide-react';

const formatPKR = (amount: number): string => {
  const safe = Math.round(Number(amount) || 0);
  return `PKR ${safe.toLocaleString('en-PK')}`;
};

const getFeeStatusBadge = (status: FeeChallanStatus): string => {
  switch (status) {
    case 'Paid':
      return 'bg-emerald-50 text-[#0A5C36] border-emerald-200';
    case 'Partial':
      return 'bg-sky-50 text-sky-800 border-sky-200';
    case 'Overdue':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'Waived':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
};

export const StudentDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [remarks, setRemarks] = useState<TeacherRemark[]>([]);
  const [, setProgress] = useState<StudentProgressEntry[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [attendance, setAttendance] = useState<StudentAttendance[]>([]);
  const [feeChallans, setFeeChallans] = useState<FeeChallan[]>([]);
  const [feePayments, setFeePayments] = useState<FeePayment[]>([]);
  const [printableFeeDoc, setPrintableFeeDoc] = useState<
    | { kind: 'challan'; challan: FeeChallan }
    | { kind: 'receipt'; payment: FeePayment; challan?: FeeChallan }
    | null
  >(null);

  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'results' | 'fees' | 'attendance' | 'schedule'>('overview');
  const [selectedTerm, setSelectedTerm] = useState<string>('All');
  const [loading, setLoading] = useState(true);

  const loadStudentData = () => {
    if (!user) return;
    setLoading(true);
    try {
      // Prioritize user.studentId resolved from RTDB /users/{uid}, then fallback to uid / email
      let studentRec = user.studentId ? store.getStudentByUniqueId(user.studentId) : undefined;
      if (!studentRec) {
        studentRec = store.getStudentByUniqueId(user.uid);
      }
      if (!studentRec && user.email) {
        const parts = user.email.split('@');
        if (parts[1] === 'student.fgps.edu.pk') {
          studentRec = store.getStudentByUniqueId(parts[0]);
        }
      }
      if (!studentRec) {
        const scoped = store.getStudents(user);
        if (scoped.length > 0) studentRec = scoped[0];
      }
      
      if (studentRec) {
        setStudent(studentRec);
        
        // Load academic records
        const stId = studentRec.studentId;
        setResults(store.getResultsForStudent(stId));
        setRemarks(store.getRemarksForStudent(stId));
        setProgress(store.getProgressForStudent(stId));
        setTimetable(store.getTimetableForClass(studentRec.classSection));
        setAnnouncements(store.getAnnouncements(true));
        setAttendance(store.getAttendanceForStudent(stId));
        setFeeChallans(store.getFeeChallansForStudent(stId));
        setFeePayments(store.getFeePaymentsForStudent(stId));
      }
    } catch (error) {
      console.error("Error loading student details:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudentData();
    // Subscribe to store updates to keep results and attendance real-time
    const unsubscribe = store.subscribe(() => {
      loadStudentData();
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (!user || user.role !== 'STUDENT') {
    return null;
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <RefreshCw className="w-8 h-8 text-[#0A5C36] animate-spin" />
        <p className="text-sm font-semibold text-slate-600 font-mono">Loading Academic Records...</p>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white border border-slate-200 p-8 rounded-2xl text-center space-y-4 shadow-md">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h3 className="text-lg font-bold text-slate-900">Student Profile Not Linked</h3>
        <p className="text-xs text-slate-600 leading-relaxed font-normal">
          Your account is logged in, but we couldn&apos;t associate it with a registered student profile. Please ask the School Administration to verify your Student ID.
        </p>
        <button
          onClick={logout}
          className="px-4 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-2 cursor-pointer shadow-sm"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout Account
        </button>
      </div>
    );
  }

  // Calculate Attendance Stats
  const totalDays = attendance.length;
  const presentDays = attendance.filter(a => a.status === 'Present').length;
  const lateDays = attendance.filter(a => a.status === 'Late').length;
  const absentDays = attendance.filter(a => a.status === 'Absent').length;
  const leaveDays = attendance.filter(a => a.status === 'Leave').length;
  
  const attendancePercentage = totalDays > 0 
    ? Math.round(((presentDays + lateDays * 0.7) / totalDays) * 100)
    : 100;

  // Filter Results by Term
  const availableTerms = ['All', ...Array.from(new Set(results.map(r => r.examName)))];
  const filteredResults = selectedTerm === 'All' 
    ? results 
    : results.filter(r => r.examName === selectedTerm);

  // Group Timetable by Day
  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  
  // Custom grade color helper
  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A+': case 'A': return 'bg-emerald-50 text-[#0A5C36] border-emerald-200';
      case 'B': return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'C': return 'bg-slate-100 text-slate-700 border-slate-200';
      default: return 'bg-rose-50 text-rose-700 border-rose-200';
    }
  };

  // Fee calculations
  const activeFeeChallans = feeChallans.filter((c) => c.status !== 'Waived');
  const totalFeePending = activeFeeChallans.reduce((sum, c) => sum + c.balanceDue, 0);
  const totalFeePaid = activeFeeChallans.reduce((sum, c) => sum + c.paidAmount, 0);
  const unpaidChallansCount = activeFeeChallans.filter((c) => c.balanceDue > 0).length;

  const triggerFeePrint = () => {
    document.body.classList.add('printing-fee-doc');
    const cleanup = () => document.body.classList.remove('printing-fee-doc');
    window.addEventListener('afterprint', cleanup, { once: true });
    window.print();
    setTimeout(cleanup, 2500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className="space-y-6 max-w-7xl mx-auto px-4 pb-12 text-slate-900"
    >
      {/* Student Welcome Header Card */}
      <div className="bg-[#0B2E22] text-white rounded-2xl p-6 shadow-lg border border-[#174A38] relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src={student.photoUrl || "https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80"}
              alt={student.name}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-[#D4AF37]/60 shadow-md bg-[#072B1B]"
              referrerPolicy="no-referrer"
            />
            <div className="space-y-1">
              <span className="px-2.5 py-0.5 bg-[#D4AF37]/20 text-[#F4E19C] font-mono text-[10px] uppercase font-bold tracking-wider rounded-md border border-[#D4AF37]/30">
                {student.studentId}
              </span>
              <h1 className="font-display text-xl md:text-2xl font-extrabold tracking-tight text-white">{student.name}</h1>
              <p className="text-xs text-emerald-100/80 font-normal">
                Class <span className="font-bold text-white">{student.classSection}</span> • Roll No: <span className="font-bold text-white font-mono">{student.rollNumber}</span> • Session: <span className="text-white font-medium">{student.academicSession}</span>
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setLoading(true);
                setTimeout(loadStudentData, 300);
              }}
              className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-lg border border-white/20 transition-colors cursor-pointer"
              title="Refresh Records"
            >
              <RefreshCw className="w-4 h-4 text-[#D4AF37]" />
            </button>
            <button
              onClick={logout}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-200 bg-white px-2 rounded-t-xl overflow-x-auto scrollbar-none gap-2">
        {[
          { id: 'overview', label: 'My Overview', icon: User },
          { id: 'results', label: 'Exam Results', icon: Award },
          { id: 'fees', label: 'Fee & Challans', icon: Wallet, badge: unpaidChallansCount },
          { id: 'attendance', label: 'Attendance Logs', icon: ClipboardList },
          { id: 'schedule', label: 'Class Schedule', icon: Calendar }
        ].map((tab) => {
          const IconComponent = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as 'overview' | 'results' | 'fees' | 'attendance' | 'schedule')}
              className={`flex items-center gap-2 px-4 py-3.5 font-bold text-xs border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                isActive 
                  ? 'border-[#0A5C36] text-[#0A5C36] font-extrabold' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <IconComponent className="w-4 h-4" />
              {tab.label}
              {'badge' in tab && (tab.badge ?? 0) > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 font-mono text-[10px] font-extrabold tabular-nums">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB CONTENTS */}
      
      {/* 1. OVERVIEW TAB */}
      {activeSubTab === 'overview' && (
        <motion.div
          key="student-overview"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          {/* Left Column: Quick Stats & Achievements */}
          <div className="lg:col-span-2 space-y-6">
            {/* Academic Summary Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5 shadow-xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Attendance Rate</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-[#0A5C36] font-mono">{attendancePercentage}%</span>
                  <span className="text-[10px] text-slate-500 font-normal">({presentDays}/{totalDays} days)</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 border border-slate-200">
                  <div 
                    className="h-full rounded-full bg-[#0A5C36]" 
                    style={{ width: `${attendancePercentage}%` }}
                  ></div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5 shadow-xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Academic Progress</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-amber-700">{student.academicProgress}</span>
                </div>
                <p className="text-[10px] text-slate-500 font-normal mt-2">Evaluated by Subject Head Teacher</p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-1.5 shadow-xs">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Subjects Enrolled</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-slate-900 font-mono">{student.subjects.length}</span>
                  <span className="text-xs text-slate-500 font-normal ml-1">Courses</span>
                </div>
                <p className="text-[10px] text-slate-500 truncate font-normal mt-2" title={student.subjects.join(', ')}>
                  {student.subjects.slice(0, 3).join(', ')}...
                </p>
              </div>
            </div>

            {/* Fee Dues Quick Status Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0A5C36] flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    School Fee Status
                  </span>
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="font-mono font-black text-lg text-amber-800 tabular-nums">
                      {totalFeePending > 0 ? `${formatPKR(totalFeePending)} Due` : 'All Dues Cleared'}
                    </span>
                    <span className="text-[11px] font-mono text-[#0A5C36] font-bold tabular-nums">
                      ({formatPKR(totalFeePaid)} Paid)
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubTab('fees')}
                className="min-h-[40px] px-4 py-2 bg-[#0A5C36] hover:bg-[#074227] active:scale-[0.98] text-white font-bold text-xs rounded-xl transition-all cursor-pointer shrink-0"
              >
                View Challans &amp; Receipts
              </button>
            </div>

            {/* Latest Announcements Board */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#0A5C36]" />
                  School Announcements &amp; Event Schedule
                </h3>
                <span className="text-[10px] font-bold text-slate-500">Total: {announcements.length}</span>
              </div>
              
              {announcements.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center font-normal italic">No active school announcements at this time.</p>
              ) : (
                <div className="space-y-4 divide-y divide-slate-100">
                  {announcements.slice(0, 3).map((ann) => (
                    <div key={ann.id} className="pt-4 first:pt-0 space-y-1.5">
                      <div className="flex justify-between items-start gap-4">
                        <h4 className="font-bold text-slate-900 text-xs leading-snug">{ann.title}</h4>
                        <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap font-normal">{ann.displayDate || ann.createdAt}</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed font-normal">{ann.description}</p>
                      <div className="flex items-center gap-2 pt-0.5">
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase bg-emerald-50 text-[#0A5C36] border border-emerald-200">
                          {ann.category}
                        </span>
                        <span className="text-[10px] text-slate-400 font-normal">Published by Administration</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Teacher Remarks Summary */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
              <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-200 pb-3">
                <ClipboardList className="w-4 h-4 text-[#0A5C36]" />
                Latest Teacher Remarks &amp; Behavior Feedback
              </h3>
              
              {remarks.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center font-normal italic">No supervisor remarks have been issued for you yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {remarks.map((rem) => (
                    <div key={rem.id} className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-[#0A5C36] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {rem.subject}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono font-normal">{rem.displayDate || rem.createdAt}</span>
                      </div>
                      <p className="text-xs text-slate-700 italic font-medium leading-relaxed">
                        &quot;{rem.remark}&quot;
                      </p>
                      <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
                        <div className="w-5 h-5 bg-[#0A5C36] rounded-full flex items-center justify-center font-bold text-[9px] text-white uppercase">
                          {rem.teacherName.charAt(0)}
                        </div>
                        <span className="text-[10px] font-bold text-slate-700">{rem.teacherName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Profile details & Subjects */}
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
              <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-3">Academic Bio</h3>
              <div className="space-y-3.5 text-xs font-normal">
                <div className="flex justify-between">
                  <span className="text-slate-500">Father/Guardian</span>
                  <span className="font-bold text-slate-900">{student.guardianName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date of Birth</span>
                  <span className="font-semibold text-slate-800">{student.dateOfBirth}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Admission Date</span>
                  <span className="font-semibold text-slate-800">{student.admissionDate}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Academic Term</span>
                  <span className="font-bold text-[#0A5C36] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Active (Session {student.academicSession})
                  </span>
                </div>
              </div>
            </div>

            {/* Dynamic Subject Cards */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
              <h3 className="font-display font-bold text-slate-900 text-sm border-b border-slate-200 pb-3">Enrolled Subjects</h3>
              <div className="flex flex-wrap gap-2">
                {student.subjects.map((sub, idx) => (
                  <span 
                    key={idx}
                    className="px-3 py-1.5 bg-slate-50 text-slate-700 text-[11px] font-bold rounded-lg border border-slate-200"
                  >
                    {sub}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* 2. EXAM RESULTS TAB */}
      {activeSubTab === 'results' && (
        <motion.div
          key="student-results"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-200 pb-4">
            <div className="space-y-1">
              <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                <Award className="w-4 h-4 text-[#0A5C36]" />
                Detailed Report Card &amp; Subject Marks
              </h3>
              <p className="text-[11px] text-slate-500 font-normal">Official grades, percentages, and exam classifications.</p>
            </div>
            
            {/* Term Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">Filter Exam Term:</span>
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-hidden focus:bg-white focus:border-[#0A5C36]"
              >
                {availableTerms.map((term) => (
                  <option key={term} value={term}>{term}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredResults.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <FileText className="w-12 h-12 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-700">No Results Logged</h4>
              <p className="text-xs text-slate-500 font-normal">There are currently no recorded results for the selected exam term.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Desktop view for results */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider font-bold border-b border-[#074227]">
                    <tr>
                      <th className="p-3.5">Subject</th>
                      <th className="p-3.5">Exam Term</th>
                      <th className="p-3.5">Max Marks</th>
                      <th className="p-3.5">Obtained Marks</th>
                      <th className="p-3.5">Percentage</th>
                      <th className="p-3.5">Grade</th>
                      <th className="p-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-medium">
                    {filteredResults.flatMap((res) => 
                      res.scores.map((score, sIdx) => {
                        const percent = Math.round((score.obtainedMarks / score.totalMarks) * 100);
                        const isPassed = percent >= 50; // passing is 50% as per FBISE rules
                        return (
                          <tr key={`${res.id}-${score.subjectName}-${sIdx}`} className="hover:bg-slate-50 transition-colors">
                            <td className="p-3.5 font-bold text-slate-900">{score.subjectName}</td>
                            <td className="p-3.5 text-slate-600 font-normal">{res.examName}</td>
                            <td className="p-3.5 text-slate-700 font-mono font-bold">{score.totalMarks}</td>
                            <td className="p-3.5 text-[#0A5C36] font-mono font-bold">{score.obtainedMarks}</td>
                            <td className="p-3.5 font-mono font-bold">
                              <div className="flex items-center gap-2">
                                <span className="text-slate-700">{percent}%</span>
                                <div className="w-16 bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200">
                                  <div 
                                    className="h-full rounded-full bg-[#0A5C36]"
                                    style={{ width: `${percent}%` }}
                                  ></div>
                                </div>
                              </div>
                            </td>
                            <td className="p-3.5">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${getGradeColor(score.grade)}`}>
                                {score.grade}
                              </span>
                            </td>
                            <td className="p-3.5">
                              <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold border ${
                                isPassed 
                                  ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200' 
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}>
                                {isPassed ? 'PASS' : 'FAIL'}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Progress Summary Statistics */}
              <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Average Percentage</span>
                  <span className="text-2xl font-black text-[#0A5C36] font-mono">
                    {filteredResults.length > 0 
                      ? Math.round(filteredResults.reduce((acc, r) => acc + r.percentage, 0) / filteredResults.length) 
                      : 0}%
                  </span>
                </div>
                <div className="space-y-1 border-y md:border-y-0 md:border-x border-slate-200 py-4 md:py-0">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Subjects Evaluated</span>
                  <span className="text-2xl font-black text-slate-900 font-mono">
                    {filteredResults.reduce((acc, r) => acc + r.scores.length, 0)}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Passing Ratio</span>
                  <span className="text-2xl font-black text-emerald-700 font-mono">
                    {filteredResults.length > 0 
                      ? Math.round((filteredResults.filter(r => r.status === 'Pass').length / filteredResults.length) * 100) 
                      : 0}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* 2B. FEE & CHALLANS TAB */}
      {activeSubTab === 'fees' && (
        <motion.div
          key="student-fees"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
        >
          {/* Student Fee Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Pending Fee Balance
              </span>
              <div className="text-2xl font-black text-amber-800 font-mono tabular-nums">
                {formatPKR(totalFeePending)}
              </div>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {unpaidChallansCount} Open Challan{unpaidChallansCount === 1 ? '' : 's'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Total Fee Paid
              </span>
              <div className="text-2xl font-black text-[#0A5C36] font-mono tabular-nums">
                {formatPKR(totalFeePaid)}
              </div>
              <p className="text-[11px] text-emerald-700 font-semibold tabular-nums">
                {feePayments.length} Verified Receipt{feePayments.length === 1 ? '' : 's'}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Challans Issued
              </span>
              <div className="text-2xl font-black text-slate-900 font-mono tabular-nums">
                {feeChallans.length}
              </div>
              <p className="text-[11px] text-slate-500">Session {student.academicSession}</p>
            </div>
          </div>

          {/* Issued Fee Challans */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-[#0A5C36]" />
                  Monthly Fee Challans
                </h3>
                <p className="text-[11px] text-slate-500">
                  View fee breakdowns and print official FGEI fee vouchers.
                </p>
              </div>
            </div>

            {feeChallans.length === 0 ? (
              <div className="text-center py-10 space-y-2">
                <FileText className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No Fee Challans Issued Yet</p>
                <p className="text-[11px] text-slate-500">
                  Monthly challans generated by the School Accounts Office will appear here.
                </p>
              </div>
            ) : (
              <>
                <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider font-bold">
                      <tr>
                        <th className="p-3.5">Challan No.</th>
                        <th className="p-3.5">Month</th>
                        <th className="p-3.5">Due Date</th>
                        <th className="p-3.5 text-right">Net Payable</th>
                        <th className="p-3.5 text-right">Paid</th>
                        <th className="p-3.5 text-right">Balance Due</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Voucher</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {feeChallans.map((ch) => (
                        <tr key={ch.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3.5 font-mono font-bold text-[#0A5C36]">{ch.challanNumber}</td>
                          <td className="p-3.5 font-semibold text-slate-800">{ch.billingLabel}</td>
                          <td className="p-3.5 font-mono text-slate-600">{ch.dueDate}</td>
                          <td className="p-3.5 text-right font-mono font-bold text-slate-900 tabular-nums">
                            {formatPKR(ch.netPayable)}
                          </td>
                          <td className="p-3.5 text-right font-mono font-bold text-[#0A5C36] tabular-nums">
                            {formatPKR(ch.paidAmount)}
                          </td>
                          <td className="p-3.5 text-right font-mono font-extrabold text-amber-800 tabular-nums">
                            {formatPKR(ch.balanceDue)}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`inline-block px-2 py-0.5 rounded border text-[10px] font-extrabold uppercase ${getFeeStatusBadge(
                                ch.status
                              )}`}
                            >
                              {ch.status}
                            </span>
                          </td>
                          <td className="p-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setPrintableFeeDoc({ kind: 'challan', challan: ch })}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" /> View / Print
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Challan Cards */}
                <div className="md:hidden grid grid-cols-1 gap-3">
                  {feeChallans.map((ch) => (
                    <div key={ch.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <span className="font-mono text-xs font-extrabold text-[#0A5C36] block">
                            {ch.challanNumber}
                          </span>
                          <span className="text-xs font-bold text-slate-900">{ch.billingLabel}</span>
                          <span className="text-[11px] font-mono text-slate-500 block">Due: {ch.dueDate}</span>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-extrabold uppercase ${getFeeStatusBadge(
                            ch.status
                          )}`}
                        >
                          {ch.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-200">
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase block">Total</span>
                          <span className="font-mono font-bold text-slate-900 tabular-nums">
                            {formatPKR(ch.netPayable)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase block">Paid</span>
                          <span className="font-mono font-bold text-[#0A5C36] tabular-nums">
                            {formatPKR(ch.paidAmount)}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 uppercase block">Balance</span>
                          <span className="font-mono font-extrabold text-amber-800 tabular-nums">
                            {formatPKR(ch.balanceDue)}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPrintableFeeDoc({ kind: 'challan', challan: ch })}
                        className="w-full min-h-[40px] px-3 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold text-xs rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-4 h-4" /> View / Print Challan
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Payment Receipts History */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
            <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-200 pb-3">
              <Receipt className="w-4 h-4 text-[#0A5C36]" />
              Payment Receipts History
            </h3>

            {feePayments.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center italic">
                No fee payment receipts recorded yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {feePayments.map((pay) => (
                  <div
                    key={pay.id}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-[#0A5C36]">
                          {pay.receiptNumber}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">{pay.paymentDate}</span>
                      </div>
                      <div className="text-base font-black font-mono text-slate-900 tabular-nums">
                        {formatPKR(pay.amountPaid)}
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {pay.billingLabel} • {pay.paymentMethod}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPrintableFeeDoc({
                          kind: 'receipt',
                          payment: pay,
                          challan: feeChallans.find((c) => c.id === pay.challanId),
                        })
                      }
                      className="min-h-[38px] px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold text-xs rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print Receipt
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* 3. ATTENDANCE LOGS TAB */}
      {activeSubTab === 'attendance' && (
        <motion.div
          key="student-attendance"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-slate-200 pb-4">
            <div className="space-y-1">
              <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-[#0A5C36]" />
                Comprehensive Attendance Summary
              </h3>
              <p className="text-[11px] text-slate-500 font-normal">Monthly registers logged by school instructors.</p>
            </div>
            
            <div className="bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 font-mono text-xs font-bold text-[#0A5C36]">
              Attendance Quality Rate: <span>{attendancePercentage}%</span>
            </div>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
              <span className="text-[10px] font-extrabold text-[#0A5C36] uppercase block tracking-wider mb-1">Present</span>
              <span className="text-xl font-extrabold text-[#0A5C36] font-mono">{presentDays}</span>
              <span className="text-[10px] text-emerald-700 block font-normal">Days registered</span>
            </div>

            <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 text-center">
              <span className="text-[10px] font-extrabold text-sky-700 uppercase block tracking-wider mb-1">Late Arrivals</span>
              <span className="text-xl font-extrabold text-sky-700 font-mono">{lateDays}</span>
              <span className="text-[10px] text-sky-600 block font-normal">Slightly delayed</span>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center">
              <span className="text-[10px] font-extrabold text-amber-800 uppercase block tracking-wider mb-1">Authorized Leave</span>
              <span className="text-xl font-extrabold text-amber-800 font-mono">{leaveDays}</span>
              <span className="text-[10px] text-amber-700 block font-normal">Explanations given</span>
            </div>

            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-center">
              <span className="text-[10px] font-extrabold text-rose-700 uppercase block tracking-wider mb-1">Unexcused Absent</span>
              <span className="text-xl font-extrabold text-rose-700 font-mono">{absentDays}</span>
              <span className="text-[10px] text-rose-600 block font-normal">Missed sessions</span>
            </div>
          </div>

          {/* Detailed Register list */}
          <div className="space-y-4">
            <h4 className="font-bold text-slate-700 text-xs uppercase tracking-wider">Recent Attendance Logs</h4>
            
            {attendance.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center font-normal italic">No attendance records have been registered for you yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {attendance.slice(0, 15).map((att) => (
                  <div 
                    key={att.id} 
                    className="flex justify-between items-center bg-slate-50 border border-slate-200 p-3 rounded-xl hover:bg-white transition-colors"
                  >
                    <div className="space-y-0.5">
                      <span className="font-mono text-xs font-bold text-slate-900">{att.date}</span>
                      <span className="text-[10px] text-slate-500 block font-normal">Marked by {att.markedBy}</span>
                    </div>
                    <span className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border ${
                      att.status === 'Present' ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200' :
                      att.status === 'Absent' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                      att.status === 'Late' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                      'bg-sky-50 text-sky-700 border-sky-200'
                    }`}>
                      {att.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* 4. CLASS SCHEDULE (TIMETABLE) TAB */}
      {activeSubTab === 'schedule' && (
        <motion.div
          key="student-schedule"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 shadow-xs"
        >
          <div className="border-b border-slate-200 pb-4">
            <h3 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#0A5C36]" />
              Weekly Class Timetable (Class {student.classSection})
            </h3>
            <p className="text-[11px] text-slate-500 font-normal">Scheduled hours, lectures, and supervisor names.</p>
          </div>

          {timetable.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="w-12 h-12 text-slate-300 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-700">No Class Schedule Configured</h4>
              <p className="text-xs text-slate-500 font-normal">Class {student.classSection} does not have a registered timetable yet.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {daysOfWeek.map((day) => {
                const dayLessons = timetable
                  .filter((t) => t.day.trim().toLowerCase() === day.toLowerCase())
                  .sort((a, b) => a.startTime.localeCompare(b.startTime));
                  
                if (dayLessons.length === 0) return null;

                return (
                  <div key={day} className="space-y-3">
                    <h4 className="font-extrabold text-[#0A5C36] text-xs border-l-4 border-[#D4AF37] pl-2.5 uppercase tracking-wide">
                      {day}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {dayLessons.map((lesson, idx) => (
                        <div 
                          key={lesson.id} 
                          className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2 relative hover:border-[#0A5C36]/40 hover:bg-white transition-all"
                        >
                          <span className="absolute top-3 right-3 text-[10px] font-bold text-[#0A5C36] bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            Period {idx + 1}
                          </span>
                          <div className="space-y-0.5 pr-14">
                            <h5 className="font-bold text-slate-900 text-xs leading-tight truncate">{lesson.subject}</h5>
                            <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1 font-normal">
                              <Clock className="w-3 h-3 text-[#0A5C36]" />
                              {lesson.startTime} - {lesson.endTime}
                            </span>
                          </div>
                          <div className="pt-2 border-t border-slate-200 flex items-center gap-1.5">
                            <div className="w-4 h-4 bg-[#0A5C36] rounded-full flex items-center justify-center text-[8px] font-bold text-white uppercase">
                              {lesson.teacherName.charAt(0)}
                            </div>
                            <span className="text-[10px] font-bold text-slate-700 truncate">{lesson.teacherName}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      {/* Printable Fee Challan / Payment Receipt Modal */}
      <AnimatePresence>
        {printableFeeDoc && (
          <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto print-modal-host">
            <motion.div
              id="printable-fee-document"
              initial={{ opacity: 0, scale: 0.97, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 10 }}
              transition={{ duration: 0.18 }}
              className="bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl my-8"
            >
              <div className="flex justify-between items-center border-b border-slate-200 pb-3 no-print">
                <h3 className="font-display font-bold text-base text-slate-900">
                  {printableFeeDoc.kind === 'challan'
                    ? 'Official Student Fee Challan'
                    : 'Official Fee Payment Receipt'}
                </h3>
                <button
                  type="button"
                  onClick={() => setPrintableFeeDoc(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="border-2 border-slate-800 rounded-xl p-5 space-y-4 bg-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
                  <div>
                    <div className="text-[10px] font-extrabold text-[#0A5C36] uppercase tracking-wider">
                      FGEI (C/G) Directorate • Peshawar Cantt
                    </div>
                    <h4 className="font-display font-black text-base text-slate-900">
                      FG PUBLIC HIGH SCHOOL (BOYS)
                    </h4>
                  </div>
                  <span className="inline-block px-2.5 py-1 rounded border border-[#0A5C36] bg-emerald-50 text-[#0A5C36] font-mono font-bold text-xs">
                    {printableFeeDoc.kind === 'challan'
                      ? printableFeeDoc.challan.challanNumber
                      : printableFeeDoc.payment.receiptNumber}
                  </span>
                </div>

                {printableFeeDoc.kind === 'challan' ? (
                  <>
                    <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Student</span>
                        <span className="font-bold text-slate-900">{printableFeeDoc.challan.studentName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Class &amp; ID</span>
                        <span className="font-mono font-bold text-slate-900">
                          {printableFeeDoc.challan.classSection} • {printableFeeDoc.challan.studentId}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Billing Month</span>
                        <span className="font-bold text-slate-900">{printableFeeDoc.challan.billingLabel}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Due Date</span>
                        <span className="font-mono font-bold text-rose-700">{printableFeeDoc.challan.dueDate}</span>
                      </div>
                    </div>

                    <table className="w-full text-xs border-collapse border border-slate-200">
                      <thead className="bg-slate-100 text-slate-700 text-[10px] uppercase font-bold">
                        <tr>
                          <th className="p-2 text-left border-b border-slate-200">Particular</th>
                          <th className="p-2 text-right border-b border-slate-200">Amount (PKR)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {printableFeeDoc.challan.feeHeads.map((h, i) => (
                          <tr key={i}>
                            <td className="p-2 text-slate-800">{h.title}</td>
                            <td className="p-2 text-right font-mono font-bold tabular-nums">
                              {formatPKR(h.amount)}
                            </td>
                          </tr>
                        ))}
                        {printableFeeDoc.challan.discountAmount > 0 && (
                          <tr>
                            <td className="p-2 text-[#0A5C36]">
                              Concession ({printableFeeDoc.challan.concessionPercent}%)
                            </td>
                            <td className="p-2 text-right font-mono font-bold text-[#0A5C36] tabular-nums">
                              - {formatPKR(printableFeeDoc.challan.discountAmount)}
                            </td>
                          </tr>
                        )}
                        {printableFeeDoc.challan.lateFine > 0 && (
                          <tr>
                            <td className="p-2 text-rose-700">Late Fine</td>
                            <td className="p-2 text-right font-mono font-bold text-rose-700 tabular-nums">
                              + {formatPKR(printableFeeDoc.challan.lateFine)}
                            </td>
                          </tr>
                        )}
                        <tr className="bg-slate-100 font-bold">
                          <td className="p-2">Net Payable</td>
                          <td className="p-2 text-right font-mono tabular-nums">
                            {formatPKR(printableFeeDoc.challan.netPayable)}
                          </td>
                        </tr>
                        <tr>
                          <td className="p-2 text-[#0A5C36]">Paid Amount</td>
                          <td className="p-2 text-right font-mono font-bold text-[#0A5C36] tabular-nums">
                            {formatPKR(printableFeeDoc.challan.paidAmount)}
                          </td>
                        </tr>
                        <tr className="bg-amber-50 font-black">
                          <td className="p-2 text-amber-900">Balance Due</td>
                          <td className="p-2 text-right font-mono text-amber-900 tabular-nums">
                            {formatPKR(printableFeeDoc.challan.balanceDue)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Student</span>
                        <span className="font-bold text-slate-900">{printableFeeDoc.payment.studentName}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Challan No.</span>
                        <span className="font-mono font-bold text-slate-900">{printableFeeDoc.payment.challanNumber}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Month</span>
                        <span className="font-bold text-slate-900">{printableFeeDoc.payment.billingLabel}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Payment Date</span>
                        <span className="font-mono font-bold text-slate-900">{printableFeeDoc.payment.paymentDate}</span>
                      </div>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                      <span className="text-[10px] font-bold uppercase text-[#0A5C36] block">
                        Paid via {printableFeeDoc.payment.paymentMethod}
                      </span>
                      <span className="text-2xl font-black font-mono text-[#0A5C36] tabular-nums">
                        {formatPKR(printableFeeDoc.payment.amountPaid)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 no-print">
                <button
                  type="button"
                  onClick={() => setPrintableFeeDoc(null)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={triggerFeePrint}
                  className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" /> Print / Save PDF
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
