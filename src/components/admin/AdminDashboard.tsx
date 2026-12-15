import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { Student, Teacher, ClassSection, AuditLog } from '../../types';
import {
  Users, UserCheck, School, BookOpen, Award, Bell, Shield,
  Plus, Activity, ChevronRight, Calendar, ClipboardPlus,
  Database, Trash2, RefreshCw, ShieldAlert
} from 'lucide-react';

interface AdminDashboardProps {
  onNavigateTab: (tab: string, param?: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ onNavigateTab }) => {
  const { user } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassSection[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [dbMsg, setDbMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [dbBusy, setDbBusy] = useState(false);
  const [confirmWipeOpen, setConfirmWipeOpen] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const updateData = () => {
      setStudents(store.getStudents(user));
      setTeachers(store.getTeachers(user));
      setClasses(store.getClassSections());
      setAuditLogs(store.getAuditLogs(user).slice(0, 5));
    };

    updateData();
    return store.subscribe(updateData);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const handleClearDatabase = async () => {
    setDbBusy(true);
    try {
      await store.clearAllData(user);
      setConfirmWipeOpen(false);
      setDbMsg({ type: 'success', text: 'Realtime Database student, teacher, result, timetable, and attendance records cleared.' });
      setTimeout(() => setDbMsg(null), 5000);
    } catch (err: unknown) {
      setConfirmWipeOpen(false);
      setDbMsg({ type: 'error', text: formatErrorMessage(err, 'Registry wipe failed.') });
    } finally {
      setDbBusy(false);
    }
  };

  const handleSeedDatabase = async () => {
    setDbBusy(true);
    try {
      await store.loadDemoData(user);
      setDbMsg({ type: 'success', text: 'Sample students, faculty teachers, exam results, and attendance synced to Firebase Realtime Database!' });
      setTimeout(() => setDbMsg(null), 5000);
    } catch (err: unknown) {
      setDbMsg({ type: 'error', text: formatErrorMessage(err, 'Database seeding failed.') });
    } finally {
      setDbBusy(false);
    }
  };

  const totalStudents = students.length;
  const activeStudents = students.filter((s) => s.status === 'active').length;
  const totalTeachers = teachers.length;

  return (
    <div className="space-y-8 text-slate-900">
      {/* Admin Header */}
      <div className="bg-[#0B2E22] text-white rounded-2xl p-6 sm:p-8 border border-[#174A38] shadow-lg flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-bold uppercase tracking-wider mb-1">
            <Shield className="w-4 h-4" /> Principal / Administrator Master Control
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            FG Public High School Management Portal
          </h1>
          <p className="text-xs text-emerald-100/80 mt-1">
            Managing {classes.length || 11} Class Sections (6-A to 10-B) • Strict Role-Based Access Governance
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigateTab('admin-admissions')}
            className="px-4 py-2.5 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-bold text-xs rounded-lg shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <ClipboardPlus className="w-4 h-4 stroke-[2.5]" /> Admissions &amp; Old Records
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('admin-students')}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#D4AF37] stroke-[2.5]" /> Add New Student
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('admin-teachers')}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <UserCheck className="w-4 h-4 text-[#D4AF37]" /> Assign Teacher
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('admin-news')}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Bell className="w-4 h-4 text-[#D4AF37]" /> News &amp; Notices
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('admin-timetables')}
            className="px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-[#D4AF37]" /> Timetables
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('admin-users')}
            className="px-4 py-2.5 bg-[#0A5C36] hover:bg-[#0D7243] text-white border border-[#D4AF37]/40 font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-4 h-4 text-[#D4AF37]" /> User Access Control
          </button>
        </div>
      </div>

      {/* Overview Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase">
            <span>Total Enrolled</span>
            <Users className="w-5 h-5 text-[#0A5C36]" />
          </div>
          <div className="text-3xl font-black text-slate-900 font-mono">{totalStudents}</div>
          <p className="text-[11px] text-[#0A5C36] font-semibold">
            {activeStudents} Active Profiles Across {classes.length || 11} Sections
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase">
            <span>Faculty Teachers</span>
            <UserCheck className="w-5 h-5 text-[#0A5C36]" />
          </div>
          <div className="text-3xl font-black text-slate-900 font-mono">{totalTeachers}</div>
          <p className="text-[11px] text-slate-600 font-medium">
            Assigned to Specific Classes &amp; Subjects
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase">
            <span>Class Sections</span>
            <School className="w-5 h-5 text-[#0A5C36]" />
          </div>
          <div className="text-3xl font-black text-slate-900 font-mono">{classes.length || 11}</div>
          <p className="text-[11px] text-[#0A5C36] font-semibold">
            Independent Dashboard for 6A to 10B (incl. 9C)
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-5 rounded-xl shadow-xs space-y-2">
          <div className="flex justify-between items-center text-slate-500 text-xs font-bold uppercase">
            <span>Active Subjects</span>
            <BookOpen className="w-5 h-5 text-[#0A5C36]" />
          </div>
          <div className="text-3xl font-black text-slate-900 font-mono">8</div>
          <p className="text-[11px] text-slate-600 font-medium">
            FBISE Federal Board Syllabus
          </p>
        </div>
      </div>

      {/* 11 CLASS SECTIONS UNIQUE DASHBOARDS GRID */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              {classes.length || 11} Class Section Dashboards (6-A to 10-B)
            </h2>
            <p className="text-xs text-slate-600">
              Select any section card to launch its class dashboard with student roster, timetable, and exam results.
            </p>
          </div>
          <span className="text-xs font-bold text-[#0A5C36] uppercase tracking-wider">
            {classes.length || 11} Active Dashboards
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
          {classes.map((cls) => {
            const sectionStudents = students.filter((s) => s.classSection === cls.id);
            return (
              <div
                key={cls.id}
                onClick={() => onNavigateTab('admin-section-dashboard', cls.id)}
                className="bg-slate-50 hover:bg-emerald-50/40 border border-slate-200 hover:border-[#0A5C36] p-4 rounded-xl transition-all cursor-pointer group shadow-xs hover:shadow-md hover:-translate-y-0.5"
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono font-extrabold text-[#0A5C36] text-lg">
                    {cls.id}
                  </span>
                  <span className="text-[10px] font-bold bg-white text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                    {sectionStudents.length} Students
                  </span>
                </div>
                <div className="text-xs font-bold text-slate-900 truncate">{cls.className}</div>
                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                  Teacher: {cls.classTeacherName || 'Unassigned'}
                </div>
                <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-[#0A5C36] font-bold">
                  <span>Section Dashboard</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Admin Management Quick Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div
          onClick={() => onNavigateTab('admin-admissions')}
          className="bg-white border border-slate-200 p-6 rounded-2xl hover:border-[#0A5C36] transition-all cursor-pointer group shadow-xs hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-[#D4AF37]/15 text-[#9B7B16] font-bold flex items-center justify-center">
            <ClipboardPlus className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base group-hover:text-[#0A5C36]">
            Admissions &amp; Old Student Records
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            Admit new students or enter missing legacy admission records with Class 6–8 and 9–10 subject streams.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-students')}
          className="bg-white border border-slate-200 p-6 rounded-2xl hover:border-[#0A5C36] transition-all cursor-pointer group shadow-xs hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-[#0A5C36]/10 text-[#0A5C36] font-bold flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base group-hover:text-[#0A5C36]">
            Student Management &amp; Photo Upload
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            Add students, upload profile photos, auto-generate unique Student IDs, and assign subjects.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-teachers')}
          className="bg-white border border-slate-200 p-6 rounded-2xl hover:border-[#0A5C36] transition-all cursor-pointer group shadow-xs hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-[#0A5C36]/10 text-[#0A5C36] font-bold flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base group-hover:text-[#0A5C36]">
            Teacher Assignments &amp; Restrictions
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            Assign teachers to specific classes and subjects. Control permissions so teachers only access assigned students.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-results')}
          className="bg-white border border-slate-200 p-6 rounded-2xl hover:border-[#0A5C36] transition-all cursor-pointer group shadow-xs hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-[#D4AF37]/15 text-[#9B7B16] font-bold flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base group-hover:text-[#0A5C36]">
            Exam Results &amp; Verification System
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            Publish term exam marks. Enables public verification via unique Student IDs.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-news')}
          className="bg-white border border-slate-200 p-6 rounded-2xl hover:border-[#0A5C36] transition-all cursor-pointer group shadow-xs hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-[#0A5C36]/10 text-[#0A5C36] font-bold flex items-center justify-center">
            <Bell className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base group-hover:text-[#0A5C36]">
            News, Announcements &amp; Events Board
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            Publish school events, FBISE examination schedules, holiday notices, and announcements.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-timetables')}
          className="bg-white border border-slate-200 p-6 rounded-2xl hover:border-[#0A5C36] transition-all cursor-pointer group shadow-xs hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-[#0A5C36]/10 text-[#0A5C36] font-bold flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base group-hover:text-[#0A5C36]">
            Academic Timetables &amp; Schedules
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            Create, edit, and publish class-wise schedules, classrooms, timelines, and teacher assignments.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-users')}
          className="bg-white border border-slate-200 p-6 rounded-2xl hover:border-[#0A5C36] transition-all cursor-pointer group shadow-xs hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-lg bg-[#0A5C36] text-[#D4AF37] font-bold flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base group-hover:text-[#0A5C36]">
            User Accounts &amp; Role Access
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed font-normal">
            Create portal accounts and grant or update Admin, Teacher, and Student login permissions.
          </p>
        </div>
      </div>

      {/* Recent Audit Log */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex justify-between items-center border-b border-slate-200 pb-3">
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#0A5C36]" />
            Recent Security &amp; Administrative Audit Trail
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab('admin-audit-logs')}
            className="text-xs font-bold text-[#0A5C36] hover:underline cursor-pointer"
          >
            Full Audit Log →
          </button>
        </div>

        <div className="divide-y divide-slate-200 text-xs">
          {auditLogs.length === 0 ? (
            <div className="py-4 text-center text-slate-500 italic">No administrative actions logged yet in this session.</div>
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-col sm:flex-row justify-between sm:items-center gap-1">
                <div>
                  <span className="font-bold text-slate-900">{log.user}</span>
                  <span className="text-slate-400 mx-1">•</span>
                  <span className="font-mono text-[#0A5C36] font-semibold">{log.action}</span>
                  <span className="text-slate-600 ml-2">Target: {log.target}</span>
                </div>
                <span className="text-[11px] text-slate-500 font-mono">{log.timestamp}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Database Management Controls Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Database className="w-4 h-4 text-[#0A5C36]" />
              Administrative Database &amp; Registry Controls
            </h3>
            <p className="text-xs text-slate-600">
              Clear student and teacher lists to start with an empty school, or quickly reload sample sandbox data for evaluation.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              disabled={dbBusy}
              onClick={() => setConfirmWipeOpen(true)}
              className="px-4 py-2 bg-rose-50 hover:bg-rose-100 disabled:opacity-50 border border-rose-200 text-rose-700 font-bold text-xs rounded-lg flex items-center gap-2 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Wipe Student &amp; Teacher Registry
            </button>
            <button
              type="button"
              disabled={dbBusy}
              onClick={handleSeedDatabase}
              className="px-4 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg flex items-center gap-2 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${dbBusy ? 'animate-spin' : ''}`} />
              {dbBusy ? 'Syncing Database...' : 'Seed Sample School Data'}
            </button>
          </div>
        </div>

        {dbMsg && (
          <div className={`p-3.5 rounded-xl border text-xs font-bold ${
            dbMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}>
            {dbMsg.text}
          </div>
        )}
      </div>

      {confirmWipeOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-rose-200 text-slate-900 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-slate-900">Wipe School Database Registry?</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  This permanently deletes all student profiles, faculty records, exam scores, timetables, and attendance logs from Firebase Realtime Database.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                disabled={dbBusy}
                onClick={() => setConfirmWipeOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={dbBusy}
                onClick={handleClearDatabase}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow cursor-pointer"
              >
                {dbBusy ? 'Wiping...' : 'Confirm Wipe'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
