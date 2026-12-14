import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { Student, ExamResult, TeacherRemark, StudentProgressEntry, TimetableEntry, Announcement, StudentAttendance } from '../../types';
import { Calendar, BookOpen, Clock, FileText, Award, CheckCircle, AlertCircle, RefreshCw, LogOut, Bell, ClipboardList, User } from 'lucide-react';

export const StudentDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [student, setStudent] = useState<Student | null>(null);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [remarks, setRemarks] = useState<TeacherRemark[]>([]);
  const [progress, setProgress] = useState<StudentProgressEntry[]>([]);
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [attendance, setAttendance] = useState<StudentAttendance[]>([]);
  
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'results' | 'attendance' | 'schedule'>('overview');
  const [selectedTerm, setSelectedTerm] = useState<string>('All');
  const [loading, setLoading] = useState(true);

  const loadStudentData = () => {
    if (!user) return;
    setLoading(true);
    try {
      // Prioritize user.studentId resolved from Firestore /users/{uid}, then fallback to uid / email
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
  }, [user]);

  if (!user || user.role !== 'STUDENT') {
    return null;
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <RefreshCw className="w-8 h-8 text-amber-500 animate-spin" />
        <p className="text-sm font-semibold text-slate-300 font-mono">Loading Academic Records...</p>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="max-w-md mx-auto my-12 bg-[#0A0F24] border border-white/10 p-8 rounded-2xl text-center space-y-4 shadow-xl">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h3 className="text-lg font-bold text-white">Student Profile Not Linked</h3>
        <p className="text-xs text-slate-300 leading-relaxed font-normal">
          Your account is logged in, but we couldn't associate it with a registered student profile. Please ask the School Administration to verify your Student ID.
        </p>
        <button
          onClick={logout}
          className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold transition-colors inline-flex items-center gap-2 cursor-pointer shadow"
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
      case 'A+': case 'A': return 'bg-amber-500/10 text-amber-300 border-amber-500/20';
      case 'B': return 'bg-amber-500/10 text-amber-300 border-amber-500/20';
      case 'C': return 'bg-amber-500/10 text-amber-300 border-amber-500/20';
      default: return 'bg-rose-950/20 text-rose-300 border-rose-900/30';
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 pb-12 text-white">
      {/* Student Welcome Header Card */}
      <div className="bg-gradient-to-r from-[#0A0F24] via-[#080D24] to-[#0A0F24] rounded-2xl p-6 shadow-2xl border border-white/10 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl -z-0 pointer-events-none"></div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <img
              src={student.photoUrl || "https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80"}
              alt={student.name}
              className="w-20 h-20 rounded-2xl object-cover border-2 border-white/10 shadow-lg bg-[#080D24]"
              referrerPolicy="no-referrer"
            />
            <div className="space-y-1">
              <span className="px-2.5 py-0.5 bg-amber-500/10 text-amber-300 font-mono text-[10px] uppercase font-bold tracking-wider rounded-full border border-amber-500/20">
                {student.studentId}
              </span>
              <h1 className="text-xl md:text-2xl font-black tracking-tight text-white">{student.name}</h1>
              <p className="text-xs text-slate-300 font-normal">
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
              className="p-2.5 bg-[#080D24] hover:bg-[#0B1028] text-white rounded-xl border border-white/10 transition-colors cursor-pointer"
              title="Refresh Records"
            >
              <RefreshCw className="w-4 h-4 text-amber-400" />
            </button>
            <button
              onClick={logout}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Sub-Tabs */}
      <div className="flex border-b border-white/10 overflow-x-auto scrollbar-none gap-2">
        {[
          { id: 'overview', label: 'My Overview', icon: User },
          { id: 'results', label: 'Exam Results', icon: Award },
          { id: 'attendance', label: 'Attendance logs', icon: ClipboardList },
          { id: 'schedule', label: 'Class Schedule', icon: Calendar }
        ].map((tab) => {
          const IconComponent = tab.icon;
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-3 font-bold text-xs border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                isActive 
                  ? 'border-amber-500 text-amber-400 font-extrabold' 
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <IconComponent className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SUB-TAB CONTENTS */}
      
      {/* 1. OVERVIEW TAB */}
      {activeSubTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
          {/* Left Column: Quick Stats & Achievements */}
          <div className="lg:col-span-2 space-y-6">
            {/* Academic Summary Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-5 space-y-1.5 relative overflow-hidden">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Attendance Rate</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-white font-mono">{attendancePercentage}%</span>
                  <span className="text-[10px] text-slate-400 font-normal">({presentDays}/{totalDays} days)</span>
                </div>
                <div className="w-full bg-[#080D24] h-1.5 rounded-full mt-2 border border-white/5">
                  <div 
                    className="h-full rounded-full bg-amber-500" 
                    style={{ width: `${attendancePercentage}%` }}
                  ></div>
                </div>
              </div>

              <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-5 space-y-1.5 relative overflow-hidden">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Academic Progress</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-amber-300">{student.academicProgress}</span>
                </div>
                <p className="text-[10px] text-slate-400 font-normal mt-2">Evaluated by Subject Head Teacher</p>
              </div>

              <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-5 space-y-1.5 relative overflow-hidden">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Subjects Enrolled</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-white font-mono">{student.subjects.length}</span>
                  <span className="text-xs text-slate-400 font-normal ml-1">Courses</span>
                </div>
                <p className="text-[10px] text-slate-300 truncate font-normal mt-2" title={student.subjects.join(', ')}>
                  {student.subjects.slice(0, 3).join(', ')}...
                </p>
              </div>
            </div>

            {/* Latest Announcements Board */}
            <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-white/10 pb-3">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Bell className="w-4 h-4 text-amber-400" />
                  School Announcements &amp; Event Schedule
                </h3>
                <span className="text-[10px] font-bold text-slate-400">Total: {announcements.length}</span>
              </div>
              
              {announcements.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center font-normal italic">No active school announcements at this time.</p>
              ) : (
                <div className="space-y-4 divide-y divide-white/10">
                  {announcements.slice(0, 3).map((ann, idx) => (
                    <div key={ann.id} className="pt-4 first:pt-0 space-y-1.5">
                      <div className="flex justify-between items-start gap-4">
                        <h4 className="font-bold text-white text-xs leading-snug">{ann.title}</h4>
                        <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap font-normal">{ann.displayDate || ann.createdAt}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-normal">{ann.description}</p>
                      <div className="flex items-center gap-2 pt-0.5">
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase bg-amber-500/10 text-amber-300 border border-amber-500/20">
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
            <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 space-y-4">
              <h3 className="font-bold text-white text-sm flex items-center gap-2 border-b border-white/10 pb-3">
                <ClipboardList className="w-4 h-4 text-amber-400" />
                Latest Teacher Remarks &amp; Behavior feedback
              </h3>
              
              {remarks.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center font-normal italic">No supervisor remarks have been issued for you yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {remarks.map((rem) => (
                    <div key={rem.id} className="bg-[#080D24] border border-white/5 p-4 rounded-xl space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                          {rem.subject}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono font-normal">{rem.displayDate || rem.createdAt}</span>
                      </div>
                      <p className="text-xs text-slate-200 italic font-medium leading-relaxed">
                        "{rem.remark}"
                      </p>
                      <div className="pt-2 border-t border-white/10 flex items-center gap-2">
                        <div className="w-5 h-5 bg-[#0B1028] border border-white/10 rounded-full flex items-center justify-center font-bold text-[9px] text-amber-300 uppercase">
                          {rem.teacherName.charAt(0)}
                        </div>
                        <span className="text-[10px] font-bold text-slate-300">{rem.teacherName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Profile details & Subjects */}
          <div className="space-y-6">
            <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 space-y-4">
              <h3 className="font-bold text-white text-sm border-b border-white/10 pb-3">Academic Bio</h3>
              <div className="space-y-3.5 text-xs font-normal">
                <div className="flex justify-between">
                  <span className="text-slate-400">Father/Guardian</span>
                  <span className="font-bold text-slate-200">{student.guardianName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Date of Birth</span>
                  <span className="font-semibold text-slate-200">{student.dateOfBirth}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Admission Date</span>
                  <span className="font-semibold text-slate-200">{student.admissionDate}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Academic Term</span>
                  <span className="font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/25">
                    Active (Session {student.academicSession})
                  </span>
                </div>
              </div>
            </div>

            {/* Dynamic Subject Cards */}
            <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 space-y-4">
              <h3 className="font-bold text-white text-sm border-b border-white/10 pb-3">Enrolled Subjects</h3>
              <div className="flex flex-wrap gap-2">
                {student.subjects.map((sub, idx) => (
                  <span 
                    key={idx}
                    className="px-3 py-1.5 bg-[#080D24] hover:bg-[#0B1028] text-slate-300 hover:text-white text-[11px] font-bold rounded-xl border border-white/10 transition-colors"
                  >
                    {sub}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. EXAM RESULTS TAB */}
      {activeSubTab === 'results' && (
        <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-white/10 pb-4">
            <div className="space-y-1">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Award className="w-4 h-4 text-amber-400" />
                Detailed Report Card &amp; Subject Marks
              </h3>
              <p className="text-[11px] text-slate-400 font-normal">Official grades, percentages, and exam classifications.</p>
            </div>
            
            {/* Term Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-300">Filter Exam Term:</span>
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="px-3 py-1.5 bg-[#080D24] border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-hidden"
              >
                {availableTerms.map((term) => (
                  <option key={term} value={term}>{term}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredResults.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <FileText className="w-12 h-12 text-slate-400 mx-auto" />
              <h4 className="text-sm font-bold text-slate-300">No Results Logged</h4>
              <p className="text-xs text-slate-400 font-normal">There are currently no recorded results for the selected exam term.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Desktop view for results */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#080D24] text-amber-400 uppercase text-[9px] tracking-wider font-bold border-b border-white/10">
                    <tr>
                      <th className="p-3">Subject</th>
                      <th className="p-3">Exam Term</th>
                      <th className="p-3">Max Marks</th>
                      <th className="p-3">Obtained Marks</th>
                      <th className="p-3">Percentage</th>
                      <th className="p-3">Grade</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 font-medium">
                    {filteredResults.flatMap((res) => 
                      res.scores.map((score, sIdx) => {
                        const percent = Math.round((score.obtainedMarks / score.totalMarks) * 100);
                        const isPassed = percent >= 50; // passing is 50% as per FBISE rules
                        return (
                          <tr key={`${res.id}-${score.subjectName}-${sIdx}`} className="hover:bg-[#080D24]/50 transition-colors">
                            <td className="p-3 font-bold text-white">{score.subjectName}</td>
                            <td className="p-3 text-slate-300 font-normal">{res.examName}</td>
                            <td className="p-3 text-slate-200 font-mono font-bold">{score.totalMarks}</td>
                            <td className="p-3 text-amber-300 font-mono font-bold">{score.obtainedMarks}</td>
                            <td className="p-3 font-mono font-bold">
                              <div className="flex items-center gap-2">
                                <span className="text-slate-200">{percent}%</span>
                                <div className="w-16 bg-[#080D24] h-1.5 rounded-full overflow-hidden border border-white/5">
                                  <div 
                                    className="h-full rounded-full bg-amber-500"
                                    style={{ width: `${percent}%` }}
                                  ></div>
                                </div>
                              </div>
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${getGradeColor(score.grade)}`}>
                                {score.grade}
                              </span>
                            </td>
                            <td className="p-3">
                              <span className={`inline-block px-2 py-0.5 rounded text-[9px] font-bold ${
                                isPassed 
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25' 
                                  : 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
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
              <div className="bg-[#080D24] border border-white/10 p-5 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Average Percentage</span>
                  <span className="text-2xl font-black text-amber-400 font-mono">
                    {filteredResults.length > 0 
                      ? Math.round(filteredResults.reduce((acc, r) => acc + r.percentage, 0) / filteredResults.length) 
                      : 0}%
                  </span>
                </div>
                <div className="space-y-1 border-y md:border-y-0 md:border-x border-white/10 py-4 md:py-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Subjects Evaluated</span>
                  <span className="text-2xl font-black text-white font-mono">
                    {filteredResults.reduce((acc, r) => acc + r.scores.length, 0)}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Passing Ratio</span>
                  <span className="text-2xl font-black text-emerald-400 font-mono">
                    {filteredResults.length > 0 
                      ? Math.round((filteredResults.filter(r => r.status === 'Pass').length / filteredResults.length) * 100) 
                      : 0}%
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. ATTENDANCE LOGS TAB */}
      {activeSubTab === 'attendance' && (
        <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 space-y-6 animate-fade-in">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-white/10 pb-4">
            <div className="space-y-1">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-amber-400" />
                Comprehensive Attendance Summary
              </h3>
              <p className="text-[11px] text-slate-400 font-normal">Monthly registers logged by school instructors.</p>
            </div>
            
            <div className="bg-[#080D24] px-3 py-1.5 rounded-xl border border-white/10 font-mono text-xs font-bold text-amber-400">
              Attendance Quality Rate: <span>{attendancePercentage}%</span>
            </div>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-emerald-950/20 border border-emerald-900/30 rounded-xl p-4 text-center">
              <span className="text-[10px] font-extrabold text-emerald-400 uppercase block tracking-wider mb-1">Present</span>
              <span className="text-xl font-extrabold text-emerald-300 font-mono">{presentDays}</span>
              <span className="text-[10px] text-emerald-500 block font-normal">Days registered</span>
            </div>

            <div className="bg-blue-950/20 border border-blue-900/30 rounded-xl p-4 text-center">
              <span className="text-[10px] font-extrabold text-blue-400 uppercase block tracking-wider mb-1">Late Arrivals</span>
              <span className="text-xl font-extrabold text-blue-300 font-mono">{lateDays}</span>
              <span className="text-[10px] text-blue-500 block font-normal">Slightly delayed</span>
            </div>

            <div className="bg-amber-500/5 border border-amber-500/15 rounded-xl p-4 text-center">
              <span className="text-[10px] font-extrabold text-amber-400 uppercase block tracking-wider mb-1">Authorized Leave</span>
              <span className="text-xl font-extrabold text-amber-300 font-mono">{leaveDays}</span>
              <span className="text-[10px] text-amber-500 block font-normal">Explanations given</span>
            </div>

            <div className="bg-rose-950/20 border border-rose-900/30 rounded-xl p-4 text-center">
              <span className="text-[10px] font-extrabold text-rose-400 uppercase block tracking-wider mb-1">Unexcused Absent</span>
              <span className="text-xl font-extrabold text-rose-300 font-mono">{absentDays}</span>
              <span className="text-[10px] text-rose-500 block font-normal">Missed sessions</span>
            </div>
          </div>

          {/* Detailed Register list */}
          <div className="space-y-4">
            <h4 className="font-bold text-slate-300 text-xs uppercase tracking-wider">Recent Attendance Logs</h4>
            
            {attendance.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center font-normal italic">No attendance records have been registered for you yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {attendance.slice(0, 15).map((att) => (
                  <div 
                    key={att.id} 
                    className="flex justify-between items-center bg-[#080D24] border border-white/10 p-3 rounded-xl hover:bg-[#0B1028] transition-colors"
                  >
                    <div className="space-y-0.5">
                      <span className="font-mono text-xs font-bold text-white">{att.date}</span>
                      <span className="text-[10px] text-slate-400 block font-normal">Marked by {att.markedBy}</span>
                    </div>
                    <span className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border ${
                      att.status === 'Present' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/15' :
                      att.status === 'Absent' ? 'bg-rose-500/10 text-rose-400 border-rose-500/15' :
                      att.status === 'Late' ? 'bg-amber-500/10 text-amber-300 border-amber-500/15' :
                      'bg-blue-500/10 text-blue-400 border-blue-500/15'
                    }`}>
                      {att.status.toUpperCase()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. CLASS SCHEDULE (TIMETABLE) TAB */}
      {activeSubTab === 'schedule' && (
        <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 space-y-6 animate-fade-in">
          <div className="border-b border-white/10 pb-4">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-400" />
              Weekly Class Timetable (Class {student.classSection})
            </h3>
            <p className="text-[11px] text-slate-400 font-normal">Scheduled hours, lectures, and supervisor names.</p>
          </div>

          {timetable.length === 0 ? (
            <div className="text-center py-12">
              <Clock className="w-12 h-12 text-slate-400 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-slate-300">No Class Schedule Configured</h4>
              <p className="text-xs text-slate-400 font-normal">Class {student.classSection} does not have a registered timetable yet.</p>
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
                    <h4 className="font-extrabold text-white text-xs border-l-4 border-amber-500 pl-2.5 uppercase tracking-wide">
                      {day}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {dayLessons.map((lesson, idx) => (
                        <div 
                          key={lesson.id} 
                          className="bg-[#080D24] border border-white/10 p-4 rounded-xl space-y-2 relative hover:border-amber-500/30 hover:bg-[#0B1028] transition-all"
                        >
                          <span className="absolute top-3 right-3 text-[10px] font-bold text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                            Period {idx + 1}
                          </span>
                          <div className="space-y-0.5 pr-14">
                            <h5 className="font-bold text-white text-xs leading-tight truncate">{lesson.subject}</h5>
                            <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1 font-normal">
                              <Clock className="w-3 h-3 text-amber-400" />
                              {lesson.startTime} - {lesson.endTime}
                            </span>
                          </div>
                          <div className="pt-2 border-t border-white/10 flex items-center gap-1.5">
                            <div className="w-4 h-4 bg-[#0B1028] border border-white/10 rounded-full flex items-center justify-center text-[8px] font-bold text-amber-300 uppercase">
                              {lesson.teacherName.charAt(0)}
                            </div>
                            <span className="text-[10px] font-bold text-slate-300 truncate">{lesson.teacherName}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
