import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { Student, Teacher, ClassSection, TeacherRemark, StudentAttendance } from '../../types';
import {
  UserCheck, Shield, BookOpen, Users, Award, FileText, CheckCircle2, AlertCircle, Plus, Edit, X,
  ClipboardList, Search, Calendar, History, HelpCircle
} from 'lucide-react';

export const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const [assignedStudents, setAssignedStudents] = useState<Student[]>([]);
  const [teacherProfile, setTeacherProfile] = useState<Teacher | undefined>(undefined);
  const [selectedSection, setSelectedSection] = useState<string>('');
  
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'roster' | 'attendance' | 'diary'>('roster');

  // Attendance states
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<StudentAttendance[]>([]);

  // Diary states (all teachers have access to any class section)
  const [allClasses, setAllClasses] = useState<ClassSection[]>([]);
  const [selectedDiarySection, setSelectedDiarySection] = useState<string>('');
  const [diarySearchQuery, setDiarySearchQuery] = useState<string>('');
  const [diaryStudents, setDiaryStudents] = useState<Student[]>([]);
  const [viewingHistoryStudent, setViewingHistoryStudent] = useState<Student | null>(null);
  const [studentRemarksHistory, setStudentRemarksHistory] = useState<TeacherRemark[]>([]);

  // Remark & Diary Entry Modal
  const [isRemarkModalOpen, setIsRemarkModalOpen] = useState(false);
  const [isBulkWrite, setIsBulkWrite] = useState(false);
  const [targetStudent, setTargetStudent] = useState<Student | null>(null);
  const [remarkText, setRemarkText] = useState('');
  const [remarkSubject, setRemarkSubject] = useState('');
  const [progressStatus, setProgressStatus] = useState<'Outstanding' | 'Excellent' | 'Good' | 'Needs Improvement' | 'At Risk'>('Good');
  const [savingRemark, setSavingRemark] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'TEACHER') return;
    const refresh = () => {
      // 1. Fetch teacher profile by teacherId or normalized email
      const teachers = store.getTeachers(user);
      const profile = teachers.find(
        (t) =>
          (user.teacherId && t.id === user.teacherId) ||
          t.email.toLowerCase() === user.email.toLowerCase()
      );
      setTeacherProfile(profile);

      // 2. Fetch assigned students
      const students = store.getStudents(user);
      setAssignedStudents(students);

      const effectiveClasses = profile?.assignedClasses?.length
        ? profile.assignedClasses
        : user.assignedClasses || [];
      if (effectiveClasses.length > 0 && !selectedSection) {
        setSelectedSection(effectiveClasses[0]);
      }

      // 3. Fetch all classes for general diary selection
      const allCls = store.getClassSections();
      setAllClasses(allCls);
      if (allCls.length > 0 && !selectedDiarySection) {
        setSelectedDiarySection(allCls[0].id);
      }
    };

    refresh();
    return store.subscribe(refresh);
  }, [user, selectedSection, selectedDiarySection]);

  // Load attendance records whenever section or date changes
  useEffect(() => {
    if (!user || !selectedSection) return;
    const loadAttendance = () => {
      const records = store.getAttendanceForClassAndDate(selectedSection, selectedDate);
      setAttendanceRecords(records);
    };
    loadAttendance();
    return store.subscribe(loadAttendance);
  }, [selectedSection, selectedDate, user]);

  // Load diary students when diary class section changes
  useEffect(() => {
    if (!user || !selectedDiarySection) return;
    const loadDiaryStudents = () => {
      try {
        const students = store.getStudentsForDiary(user, selectedDiarySection);
        setDiaryStudents(students);
      } catch (err) {
        console.error("Failed to load diary students", err);
      }
    };
    loadDiaryStudents();
    return store.subscribe(loadDiaryStudents);
  }, [selectedDiarySection, user]);

  // Load history remarks for the selected timeline student
  useEffect(() => {
    if (!viewingHistoryStudent) return;
    const loadHistory = () => {
      const hist = store.getRemarksForStudent(viewingHistoryStudent.studentId);
      setStudentRemarksHistory(hist);
    };
    loadHistory();
    return store.subscribe(loadHistory);
  }, [viewingHistoryStudent]);

  const effectiveAssignedClasses = teacherProfile?.assignedClasses?.length
    ? teacherProfile.assignedClasses
    : user?.assignedClasses || [];
  const effectiveAssignedSubjects = teacherProfile?.assignedSubjects?.length
    ? teacherProfile.assignedSubjects
    : user?.assignedSubjects || [];

  const handleOpenRemark = (st: Student) => {
    setIsBulkWrite(false);
    setTargetStudent(st);
    setRemarkText(st.progressNotes || '');
    setRemarkSubject(effectiveAssignedSubjects[0] || 'Mathematics');
    setProgressStatus(st.academicProgress || 'Good');
    setModalError(null);
    setIsRemarkModalOpen(true);
  };

  const handleOpenBulkRemark = () => {
    setIsBulkWrite(true);
    setTargetStudent(null);
    setRemarkText('');
    setRemarkSubject(effectiveAssignedSubjects[0] || 'Mathematics');
    setProgressStatus('Good');
    setModalError(null);
    setIsRemarkModalOpen(true);
  };

  const handleSaveRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (isBulkWrite) {
      if (filteredDiaryStudents.length === 0) {
        setModalError("No students in the selected class section to write a diary entry for.");
        return;
      }
      setSavingRemark(true);
      try {
        for (const st of filteredDiaryStudents) {
          await store.addRemark(user, st, remarkSubject, remarkText);
          await store.addProgress(user, st, remarkSubject, progressStatus, remarkText);
        }
        setIsRemarkModalOpen(false);
        setRemarkText('');
        setFeedback({
          type: 'success',
          text: `Published diary entry to Firebase Realtime Database for all ${filteredDiaryStudents.length} students in Class ${selectedDiarySection}.`
        });
        setTimeout(() => setFeedback(null), 5000);
      } catch (err: unknown) {
        setModalError(formatErrorMessage(err, "Error saving bulk diary entries."));
      } finally {
        setSavingRemark(false);
      }
    } else {
      if (!targetStudent) return;
      setSavingRemark(true);
      try {
        await store.addRemark(user, targetStudent, remarkSubject, remarkText);
        await store.addProgress(user, targetStudent, remarkSubject, progressStatus, remarkText);
        setIsRemarkModalOpen(false);
        setRemarkText('');
        setFeedback({
          type: 'success',
          text: `Diary remark saved for ${targetStudent.name}.`
        });
        setTimeout(() => setFeedback(null), 4000);
      } catch (err: unknown) {
        setModalError(formatErrorMessage(err, "Error saving diary entry."));
      } finally {
        setSavingRemark(false);
      }
    }
  };

  const handleMarkAttendance = async (studentId: string, status: 'Present' | 'Absent' | 'Late' | 'Leave') => {
    if (!user) return;
    try {
      await store.markStudentAttendance(user, studentId, selectedDate, status, user.name);
      setFeedback({ type: 'success', text: `Attendance marked (${status}) for ${studentId}.` });
      setTimeout(() => setFeedback(null), 3000);
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: formatErrorMessage(err, "Error marking attendance.") });
    }
  };

  if (!user || user.role !== 'TEACHER') {
    return null;
  }

  // Attendance stats calculations
  const totalStudentsInSection = assignedStudents.filter((s) => s.classSection === selectedSection).length;
  const presentCount = attendanceRecords.filter((r) => r.status === 'Present').length;
  const lateCount = attendanceRecords.filter((r) => r.status === 'Late').length;
  const absentCount = attendanceRecords.filter((r) => r.status === 'Absent').length;
  const leaveCount = attendanceRecords.filter((r) => r.status === 'Leave').length;
  const markedCount = attendanceRecords.length;
  const unmarkedCount = Math.max(0, totalStudentsInSection - markedCount);
  const attendanceRate = markedCount > 0 ? Math.round(((presentCount + lateCount) / markedCount) * 100) : 100;

  // Filtered students for selected section roster
  const filteredRosterStudents = selectedSection
    ? assignedStudents.filter((s) => s.classSection === selectedSection)
    : assignedStudents;

  // Filtered diary students based on diary search query
  const filteredDiaryStudents = diaryStudents.filter((s) =>
    s.name.toLowerCase().includes(diarySearchQuery.toLowerCase()) ||
    s.studentId.toLowerCase().includes(diarySearchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-fade-in text-white">
      {/* Faculty Info Banner */}
      <div className="bg-gradient-to-r from-[#0A0F24] via-[#080D24] to-[#0A0F24] backdrop-blur-xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/10 space-y-3 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
          <Shield className="w-4 h-4 text-amber-400 stroke-[2.5]" />
          Secured Faculty Portal
        </div>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative z-10">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Welcome, {teacherProfile?.name || user?.name || 'Faculty Member'}
            </h1>
            <p className="text-xs text-slate-300 mt-1 font-normal">
              {teacherProfile?.qualification || 'Senior Educator'} • Faculty Access Level • <span className="font-mono text-amber-300">{user?.email}</span>
            </p>
          </div>

          <div className="bg-[#080D24] border border-white/10 p-3.5 rounded-2xl text-xs space-y-1.5 min-w-[220px]">
            <span className="text-[10px] text-slate-400 uppercase font-black block tracking-wide">Your Assigned Classes:</span>
            <div className="flex flex-wrap gap-1.5 font-bold">
              {effectiveAssignedClasses.map((cls) => (
                <span key={cls} className="bg-amber-500/10 text-amber-300 px-2.5 py-0.5 rounded-full text-[10px] border border-amber-500/20">
                  {cls}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-950/20 border-emerald-800/50 text-emerald-300'
              : 'bg-rose-950/20 border-rose-800/50 text-rose-300'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Modern Dashboard Navigation Tabs */}
      <div className="flex border-b border-white/10">
        <button
          onClick={() => setActiveTab('roster')}
          className={`flex items-center gap-2 px-6 py-3.5 border-b-2 font-bold text-xs transition-all uppercase tracking-wider cursor-pointer ${
            activeTab === 'roster'
              ? 'border-amber-500 text-amber-400 font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" /> Class Roster
        </button>
        <button
          onClick={() => setActiveTab('attendance')}
          className={`flex items-center gap-2 px-6 py-3.5 border-b-2 font-bold text-xs transition-all uppercase tracking-wider cursor-pointer ${
            activeTab === 'attendance'
              ? 'border-amber-500 text-amber-400 font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ClipboardList className="w-4 h-4" /> Student Attendance
        </button>
        <button
          onClick={() => setActiveTab('diary')}
          className={`flex items-center gap-2 px-6 py-3.5 border-b-2 font-bold text-xs transition-all uppercase tracking-wider cursor-pointer ${
            activeTab === 'diary'
              ? 'border-amber-500 text-amber-400 font-extrabold'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4" /> School Diary &amp; Remarks
        </button>
      </div>

      {/* 1. CLASS ROSTER TAB */}
      {activeTab === 'roster' && (
        <div className="space-y-6">
          {/* Section Filter Tabs */}
          <div className="bg-[#0A0F24] p-5 rounded-2xl border border-white/10 shadow-xs space-y-3">
            <div className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Your Authorized Class Sections:
            </div>
            <div className="flex flex-wrap gap-2">
              {effectiveAssignedClasses.map((cls) => (
                <button
                  key={cls}
                  onClick={() => setSelectedSection(cls)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    selectedSection === cls
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'bg-[#080D24] text-slate-300 hover:bg-[#0B1028] border border-white/10'
                  }`}
                >
                  Class Section {cls} ({assignedStudents.filter((s) => s.classSection === cls).length} Students)
                </button>
              ))}
            </div>
          </div>

          {/* Roster Table */}
          <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h2 className="font-bold text-white text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-amber-400" />
                Class {selectedSection} Student Roster ({filteredRosterStudents.length} Students)
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#080D24] text-amber-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                  <tr>
                    <th className="p-3">Student Info</th>
                    <th className="p-3">Student ID</th>
                    <th className="p-3">Roll No</th>
                    <th className="p-3">Guardian Name</th>
                    <th className="p-3">Academic Progress</th>
                    <th className="p-3 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredRosterStudents.length > 0 ? (
                    filteredRosterStudents.map((st) => (
                      <tr key={st.id} className="hover:bg-[#080D24]/50 transition-colors">
                        <td className="p-3">
                          <div className="flex items-center gap-3">
                            <img src={st.photoUrl} alt={st.name} className="w-9 h-9 rounded-lg object-cover border border-white/10" referrerPolicy="no-referrer" />
                            <div>
                              <div className="font-bold text-white">{st.name}</div>
                              <div className="text-[10px] text-slate-400">DOB: {st.dateOfBirth}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className="font-mono font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 text-[11px]">
                            {st.studentId}
                          </span>
                        </td>
                        <td className="p-3 font-mono font-semibold text-slate-200">{st.rollNumber}</td>
                        <td className="p-3 text-slate-300 font-normal">{st.guardianName}</td>
                        <td className="p-3">
                          <span className="inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/20">
                            {st.academicProgress}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => handleOpenRemark(st)}
                            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full shadow flex items-center gap-1 ml-auto transition-all cursor-pointer"
                          >
                            <FileText className="w-3 h-3 stroke-[2.5]" /> Remark
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 italic font-normal">
                        No assigned students found for Class Section {selectedSection}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. STUDENT ATTENDANCE PORTAL */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          {/* Class, Date Filters and Attendance Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Filter controls card */}
            <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-5 shadow-xs space-y-4 md:col-span-1">
              <h3 className="font-bold text-slate-300 text-xs uppercase tracking-wider">Attendance Configuration</h3>
              
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Select Class Section</label>
                  <select
                    value={selectedSection}
                    onChange={(e) => setSelectedSection(e.target.value)}
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs font-bold focus:outline-hidden"
                  >
                    {effectiveAssignedClasses.map((cls) => (
                      <option key={cls} value={cls}>Class Section {cls}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Select Attendance Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-[#080D24] text-slate-300 rounded-xl border border-white/5 text-[11px] space-y-1.5">
                <span className="font-bold flex items-center gap-1 text-white">
                  <Shield className="w-3.5 h-3.5 text-amber-400" /> Class Teacher Authority
                </span>
                <span className="font-normal text-slate-400">You are authorized to view and mark daily attendance for students enrolled in your assigned sections.</span>
              </div>
            </div>

            {/* Quick Stats Metric Cards */}
            <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 shadow-xs md:col-span-2 flex flex-col justify-between space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-black block tracking-wider">Attendance Rate</span>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-4xl font-black text-white">{attendanceRate}%</span>
                    <span className="text-xs text-slate-400">for Class {selectedSection}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-amber-400 bg-[#080D24] px-3 py-1 rounded-full border border-white/10">
                    Date: {selectedDate}
                  </span>
                </div>
              </div>

              {/* Progress visual bar */}
              <div className="w-full bg-[#080D24] h-2.5 rounded-full overflow-hidden border border-white/5">
                <div
                  className="h-full rounded-full transition-all duration-500 bg-amber-500"
                  style={{ width: `${attendanceRate}%` }}
                ></div>
              </div>

              {/* Attendance metrics counts breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
                <div className="bg-[#080D24] border border-white/10 p-3 rounded-xl text-center">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Enrolled</div>
                  <div className="text-lg font-extrabold text-white mt-0.5">{totalStudentsInSection}</div>
                </div>
                <div className="bg-emerald-950/20 border border-emerald-900/30 p-3 rounded-xl text-center">
                  <div className="text-[10px] font-bold text-emerald-400 uppercase">Present</div>
                  <div className="text-lg font-extrabold text-emerald-300 mt-0.5">{presentCount}</div>
                </div>
                <div className="bg-amber-500/5 border border-amber-500/15 p-3 rounded-xl text-center">
                  <div className="text-[10px] font-bold text-amber-400 uppercase">Late</div>
                  <div className="text-lg font-extrabold text-amber-300 mt-0.5">{lateCount}</div>
                </div>
                <div className="bg-rose-950/20 border border-rose-900/30 p-3 rounded-xl text-center">
                  <div className="text-[10px] font-bold text-rose-400 uppercase">Absent</div>
                  <div className="text-lg font-extrabold text-rose-300 mt-0.5">{absentCount}</div>
                </div>
                <div className="bg-blue-950/20 border border-blue-900/30 p-3 rounded-xl text-center">
                  <div className="text-[10px] font-bold text-blue-400 uppercase">Leave</div>
                  <div className="text-lg font-extrabold text-blue-300 mt-0.5">{leaveCount}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Attendance sheet roster */}
          <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="font-bold text-white text-sm">Attendance Register: Class {selectedSection}</h3>
              <span className="text-[11px] font-bold text-slate-400">
                {unmarkedCount === 0 ? (
                  <span className="text-amber-400 flex items-center gap-1 font-normal"><CheckCircle2 className="w-3.5 h-3.5" /> All attendance completed</span>
                ) : (
                  <span className="font-normal text-amber-400/90">⚠️ {unmarkedCount} students unmarked for this date</span>
                )}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#080D24] text-amber-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                  <tr>
                    <th className="p-3">Student Detail</th>
                    <th className="p-3">Student ID</th>
                    <th className="p-3">Roll No</th>
                    <th className="p-3">Registered Status</th>
                    <th className="p-3 text-center">Mark / Update Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredRosterStudents.length > 0 ? (
                    filteredRosterStudents.map((st) => {
                      const record = attendanceRecords.find((r) => r.studentId === st.studentId);
                      const currentStatus = record?.status;

                      return (
                        <tr key={st.id} className="hover:bg-[#080D24]/50 transition-colors">
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <img src={st.photoUrl} alt={st.name} className="w-9 h-9 rounded-lg object-cover border border-white/10" referrerPolicy="no-referrer" />
                              <div className="font-bold text-white">{st.name}</div>
                            </div>
                          </td>
                          <td className="p-3 font-mono text-amber-300 font-bold">{st.studentId}</td>
                          <td className="p-3 font-mono font-semibold text-slate-200">{st.rollNumber}</td>
                          <td className="p-3">
                            {currentStatus ? (
                              <span className="inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/20">
                                {currentStatus}
                              </span>
                            ) : (
                              <span className="inline-block px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-[#080D24] text-slate-400 border border-white/5 italic">
                                Unmarked
                              </span>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="flex justify-center gap-1 max-w-[320px] mx-auto">
                              <button
                                onClick={() => handleMarkAttendance(st.studentId, 'Present')}
                                className={`px-3 py-1 rounded-full text-[10px] font-black transition-all cursor-pointer ${
                                  currentStatus === 'Present'
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-[#080D24] hover:bg-[#0B1028] text-slate-300 border border-white/10'
                                }`}
                              >
                                Present
                              </button>
                              <button
                                onClick={() => handleMarkAttendance(st.studentId, 'Late')}
                                className={`px-3 py-1 rounded-full text-[10px] font-black transition-all cursor-pointer ${
                                  currentStatus === 'Late'
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-[#080D24] hover:bg-[#0B1028] text-slate-300 border border-white/10'
                                }`}
                              >
                                Late
                              </button>
                              <button
                                onClick={() => handleMarkAttendance(st.studentId, 'Absent')}
                                className={`px-3 py-1 rounded-full text-[10px] font-black transition-all cursor-pointer ${
                                  currentStatus === 'Absent'
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-[#080D24] hover:bg-[#0B1028] text-slate-300 border border-white/10'
                                }`}
                              >
                                Absent
                              </button>
                              <button
                                onClick={() => handleMarkAttendance(st.studentId, 'Leave')}
                                className={`px-3 py-1 rounded-full text-[10px] font-black transition-all cursor-pointer ${
                                  currentStatus === 'Leave'
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-[#080D24] hover:bg-[#0B1028] text-slate-300 border border-white/10'
                                }`}
                              >
                                Leave
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-slate-400 italic font-normal">
                        No students found for this class section.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. SCHOOL DIARY & REMARKS TAB */}
      {activeTab === 'diary' && (
        <div className="space-y-6">
          {/* Security & Open Access Callout */}
          <div className="bg-amber-500/10 border border-amber-500/20 text-amber-300 p-4 rounded-2xl flex items-start gap-3 text-xs backdrop-blur-md shadow-xs">
            <BookOpen className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="block text-sm font-bold text-white mb-0.5">Unrestricted School Diary Access Granted</strong>
              <span className="font-normal text-slate-300">
                As requested, security limits on the School Diary have been relaxed. **All teachers now have full authorization** to view, browse, search, and submit diary entries/remarks for **any student** in **any class section** across the entire school roster.
              </span>
            </div>
          </div>

          {/* Selection controls & search */}
          <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row justify-between gap-4">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Target Class Section</label>
                <select
                  value={selectedDiarySection}
                  onChange={(e) => setSelectedDiarySection(e.target.value)}
                  className="px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs font-bold text-white min-w-[180px] focus:outline-hidden"
                >
                  {allClasses.map((cls) => (
                    <option key={cls.id} value={cls.id}>Class Section {cls.id}</option>
                  ))}
                </select>
              </div>

              <div className="relative flex-1 sm:min-w-[260px] self-end">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search students by name or ID..."
                  value={diarySearchQuery}
                  onChange={(e) => setDiarySearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden"
                />
              </div>
            </div>

            <div className="text-xs text-slate-400 self-center font-normal">
              Viewing <span className="font-bold text-amber-400">{filteredDiaryStudents.length}</span> students in Class {selectedDiarySection}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Student list for diary entries */}
            <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 shadow-xs lg:col-span-2 space-y-4">
              <div className="flex justify-between items-center border-b border-white/10 pb-3">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-400" />
                  Class {selectedDiarySection} Student List
                </h3>
                {filteredDiaryStudents.length > 0 && (
                  <button
                    onClick={handleOpenBulkRemark}
                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1 transition-all cursor-pointer"
                    title="Write a single diary/remarks entry for all students in this class section at once"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" /> Write Entry for All ({filteredDiaryStudents.length})
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#080D24] text-amber-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                    <tr>
                      <th className="p-3">Student Info</th>
                      <th className="p-3">Unique ID</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 text-right">Diary Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {filteredDiaryStudents.length > 0 ? (
                      filteredDiaryStudents.map((st) => (
                        <tr key={st.id} className={`hover:bg-[#080D24]/30 transition-colors ${viewingHistoryStudent?.id === st.id ? 'bg-[#0B1028]' : ''}`}>
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <img src={st.photoUrl} alt={st.name} className="w-9 h-9 rounded-lg object-cover border border-white/10" referrerPolicy="no-referrer" />
                              <div>
                                <div className="font-bold text-white">{st.name}</div>
                                <div className="text-[10px] text-slate-400 font-normal">Roll: {st.rollNumber}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-3">
                            <span className="font-mono text-xs font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                              {st.studentId}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span className="text-[10px] font-bold bg-amber-500/10 text-amber-300 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
                              {st.academicProgress}
                            </span>
                          </td>
                          <td className="p-3 text-right">
                            <div className="flex justify-end gap-1.5">
                              <button
                                onClick={() => setViewingHistoryStudent(st)}
                                className="px-2.5 py-1.5 bg-[#080D24] hover:bg-[#0B1028] text-slate-300 hover:text-white font-bold text-[11px] rounded-lg flex items-center gap-1 border border-white/10 cursor-pointer"
                                title="View Diary History"
                              >
                                <History className="w-3.5 h-3.5 text-amber-400" /> History
                              </button>
                              <button
                                onClick={() => handleOpenRemark(st)}
                                className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] rounded-lg flex items-center gap-1 cursor-pointer shadow-sm"
                                title="Write Diary Entry"
                              >
                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" /> Write
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="p-8 text-center text-slate-400 italic font-normal">
                          No students matched your search criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Diary History timeline for selected student */}
            <div className="bg-[#0A0F24] border border-white/10 rounded-2xl p-6 shadow-xs md:col-span-1 space-y-4">
              <h3 className="font-bold text-white text-sm border-b border-white/10 pb-3 flex items-center gap-2">
                <History className="w-4 h-4 text-amber-400" />
                Diary Timeline History
              </h3>

              {viewingHistoryStudent ? (
                <div className="space-y-4">
                  <div className="bg-[#080D24] p-3 rounded-xl border border-white/10 space-y-1 text-xs">
                    <div className="font-bold text-white">{viewingHistoryStudent.name}</div>
                    <div className="font-mono text-[10px] text-amber-300">ID: {viewingHistoryStudent.studentId} • Class {viewingHistoryStudent.classSection}</div>
                    <div className="text-[10px] text-slate-400 mt-1 font-normal">Academic Status: <strong className="text-amber-400">{viewingHistoryStudent.academicProgress}</strong></div>
                  </div>

                  {studentRemarksHistory.length === 0 ? (
                    <div className="p-8 text-center text-slate-400 text-xs italic bg-[#080D24] border border-dashed border-white/10 rounded-xl">
                      No diary or remark entries exist for this student yet. Click "Write" to add one.
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                      {studentRemarksHistory.map((rem) => (
                        <div key={rem.id} className="relative pl-4 border-l-2 border-amber-500/20 pb-2 space-y-1">
                          <div className="absolute -left-[5px] top-1.5 w-2 h-2 bg-amber-500 rounded-full"></div>
                          <div className="flex justify-between items-start text-[10px] text-slate-400">
                            <span className="font-extrabold text-amber-300 bg-amber-500/10 px-1 py-0.2 rounded border border-amber-500/20">
                              {rem.subject}
                            </span>
                            <span className="font-mono text-[9px] text-slate-400 font-normal">{rem.createdAt}</span>
                          </div>
                          <p className="text-xs text-slate-200 font-medium italic leading-relaxed">
                            "{rem.remark}"
                          </p>
                          <div className="text-[9px] font-bold text-slate-400 flex items-center gap-1 pt-1 font-normal">
                            <span>By: {rem.teacherName}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs italic bg-[#080D24] border border-dashed border-white/10 rounded-xl space-y-2">
                  <HelpCircle className="w-8 h-8 text-amber-400/80 mx-auto" />
                  <p className="font-normal text-slate-300 leading-relaxed">Please select a student and click **History** on the left to see their complete Diary timeline record.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Submit Remark & Diary Entry Modal */}
      {isRemarkModalOpen && (targetStudent || isBulkWrite) && (
        <div className="fixed inset-0 z-50 bg-[#050817]/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0A0F24] border border-white/12 text-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="font-bold text-white text-sm">
                {isBulkWrite 
                  ? `Write Bulk Diary Entry (Class ${selectedDiarySection})`
                  : "Write Diary / Remarks Entry"
                }
              </h3>
              <button onClick={() => setIsRemarkModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalError && (
              <div className="bg-rose-950/20 border border-rose-900/50 text-rose-300 p-3 rounded-xl text-xs">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSaveRemark} className="space-y-4">
              {isBulkWrite ? (
                <div className="text-xs bg-[#080D24] text-slate-200 p-3.5 rounded-2xl space-y-1 border border-amber-500/20">
                  <div className="font-extrabold flex items-center gap-1 text-amber-400">
                    <Shield className="w-4 h-4 text-amber-400 stroke-[2.5]" /> Class-Wide Broadcast Mode
                  </div>
                  <p className="leading-relaxed font-normal text-slate-300">
                    You are publishing a single diary entry for <strong>all {filteredDiaryStudents.length} students</strong> currently listed in <strong>Class Section {selectedDiarySection}</strong>. This is perfect for broadcasting general conduct announcements, daily homework assignments, or class-wide reminders at once.
                  </p>
                </div>
              ) : (
                targetStudent && (
                  <div className="text-xs bg-[#080D24] p-3 rounded-2xl space-y-1 border border-white/10">
                    <div>Student Name: <strong className="text-white">{targetStudent.name}</strong></div>
                    <div>Student Unique ID: <strong className="font-mono text-amber-300">{targetStudent.studentId}</strong></div>
                    <div>Class &amp; Section: <strong>Class {targetStudent.classSection}</strong></div>
                  </div>
                )
              )}

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Subject / Area</label>
                <select
                  value={remarkSubject}
                  onChange={(e) => setRemarkSubject(e.target.value)}
                  className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-hidden"
                >
                  <option value="General Conduct">General Conduct &amp; Discipline</option>
                  <option value="Homework submission">Homework Submission</option>
                  <option value="Mathematics">Mathematics</option>
                  <option value="English">English</option>
                  <option value="Science">Science</option>
                  <option value="Social Studies">Social Studies</option>
                  <option value="Physics">Physics</option>
                  <option value="Chemistry">Chemistry</option>
                  {effectiveAssignedSubjects.filter(s => !["Mathematics", "English", "Science", "Physics", "Chemistry"].includes(s)).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Current Progress Assessment</label>
                <select
                  value={progressStatus}
                  onChange={(e) => setProgressStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs font-bold text-white focus:outline-hidden"
                >
                  <option value="Outstanding">Outstanding</option>
                  <option value="Excellent">Excellent</option>
                  <option value="Good">Good</option>
                  <option value="Needs Improvement">Needs Improvement</option>
                  <option value="At Risk">At Risk</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Diary Entry / Detailed Comments *</label>
                <textarea
                  rows={4}
                  required
                  value={remarkText}
                  onChange={(e) => setRemarkText(e.target.value)}
                  placeholder="Enter details on daily homework completion, classwork interest, academic achievements, or behavioral remarks..."
                  className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setIsRemarkModalOpen(false)}
                  className="px-4 py-2 bg-[#080D24] border border-white/5 text-slate-300 hover:text-white font-bold text-xs rounded-full transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRemark}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs rounded-full shadow cursor-pointer transition-colors"
                >
                  {savingRemark ? 'Publishing...' : 'Publish Diary Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
