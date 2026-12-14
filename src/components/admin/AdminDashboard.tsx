import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { Student, Teacher, ClassSection, AuditLog } from '../../types';
import {
  Users, UserCheck, School, BookOpen, Award, FileText, Bell, Shield,
  ArrowUpRight, Plus, Search, Filter, Activity, ChevronRight, CheckCircle2, Calendar,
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
    <div className="space-y-8">
      {/* Admin Header */}
      <div className="bg-gradient-to-br from-[#050817] via-[#0A0F24] to-[#0D153A] text-white rounded-3xl p-6 sm:p-8 border border-white/12 shadow-2xl flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Shield className="w-4 h-4 text-amber-400" /> Principal / Administrator Master Control
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            FG Public School Management Portal
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Managing 10 Class Sections (6-A to 10-B) • Strict Server Authorization
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => onNavigateTab('admin-students')}
            className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full shadow-lg shadow-amber-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" /> Add New Student
          </button>

          <button
            onClick={() => onNavigateTab('admin-teachers')}
            className="px-5 py-2.5 bg-[#080D24] hover:bg-[#0B1028] text-amber-400 hover:text-amber-300 border border-amber-500/30 hover:border-amber-500/50 font-bold text-xs rounded-full transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <UserCheck className="w-4 h-4" /> Assign Teacher
          </button>

          <button
            onClick={() => onNavigateTab('admin-news')}
            className="px-5 py-2.5 bg-[#080D24] hover:bg-[#0B1028] text-amber-400 hover:text-amber-300 border border-amber-500/30 hover:border-amber-500/50 font-bold text-xs rounded-full transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Bell className="w-4 h-4" /> News &amp; Events Board
          </button>

          <button
            onClick={() => onNavigateTab('admin-timetables')}
            className="px-5 py-2.5 bg-[#080D24] hover:bg-[#0B1028] text-amber-400 hover:text-amber-300 border border-amber-500/30 hover:border-amber-500/50 font-bold text-xs rounded-full transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Calendar className="w-4 h-4" /> Timetables Planner
          </button>

          <button
            onClick={() => onNavigateTab('admin-users')}
            className="px-5 py-2.5 bg-[#080D24] hover:bg-[#0B1028] text-emerald-300 hover:text-emerald-200 border border-emerald-500/30 hover:border-emerald-500/50 font-bold text-xs rounded-full transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-4 h-4" /> User Access Control
          </button>
        </div>
      </div>

      {/* Overview Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0A0F24] border border-white/10 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all space-y-2">
          <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
            <span>Total Enrolled</span>
            <Users className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white">{totalStudents}</div>
          <p className="text-[11px] text-amber-400 font-medium">
            {activeStudents} Active Profiles Across 10 Sections
          </p>
        </div>

        <div className="bg-[#0A0F24] border border-white/10 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all space-y-2">
          <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
            <span>Faculty Teachers</span>
            <UserCheck className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white">{totalTeachers}</div>
          <p className="text-[11px] text-slate-300 font-medium">
            Assigned to Specific Classes &amp; Subjects
          </p>
        </div>

        <div className="bg-[#0A0F24] border border-white/10 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all space-y-2">
          <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
            <span>Class Sections</span>
            <School className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white">10</div>
          <p className="text-[11px] text-amber-400 font-medium">
            Independent Dashboard for 6A to 10B
          </p>
        </div>

        <div className="bg-[#0A0F24] border border-white/10 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all space-y-2">
          <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
            <span>Active Subjects</span>
            <BookOpen className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white">8</div>
          <p className="text-[11px] text-slate-300 font-medium">
            FBISE Federal Board Syllabus
          </p>
        </div>
      </div>

      {/* 10 CLASS SECTIONS UNIQUE DASHBOARDS GRID */}
      <div className="bg-[#0A0F24] border border-white/10 rounded-3xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-white/10 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white">
              10 Class Section Dashboards (6-A to 10-B)
            </h2>
            <p className="text-xs text-slate-300">
              Click any section card to launch its unique class dashboard with student roster, timetable, and results.
            </p>
          </div>
          <span className="text-xs font-bold bg-amber-500/10 text-amber-300 px-3.5 py-1.5 rounded-full border border-amber-500/20 backdrop-blur-md">
            10 Active Dashboards
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
          {classes.map((cls) => {
            const sectionStudents = students.filter((s) => s.classSection === cls.id);
            return (
              <div
                key={cls.id}
                onClick={() => onNavigateTab('admin-section-dashboard', cls.id)}
                className="bg-[#080D24] hover:bg-[#0B1028] border border-white/10 hover:border-amber-500/30 p-4 rounded-2xl transition-all cursor-pointer group shadow-sm hover:shadow-md hover:-translate-y-0.5"
              >
                <div className="flex justify-between items-center mb-2">
                  <span className="font-black text-white text-lg group-hover:text-amber-400">
                    {cls.id}
                  </span>
                  <span className="text-[10px] font-bold bg-[#0A0F24] text-slate-300 px-2 py-0.5 rounded-full border border-white/10">
                    {sectionStudents.length} Students
                  </span>
                </div>
                <div className="text-xs font-semibold text-white truncate">{cls.className}</div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  Teacher: {cls.classTeacherName || 'Unassigned'}
                </div>
                <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-amber-400 font-bold">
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
          onClick={() => onNavigateTab('admin-students')}
          className="bg-[#0A0F24] border border-white/10 p-6 rounded-3xl hover:border-amber-500/30 transition-all cursor-pointer group shadow-sm hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base group-hover:text-amber-400">
            Student Management &amp; Photo Upload
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed font-normal">
            Add students, upload profile photos, auto-generate unique Student IDs, and assign subjects.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-teachers')}
          className="bg-[#0A0F24] border border-white/10 p-6 rounded-3xl hover:border-amber-500/30 transition-all cursor-pointer group shadow-sm hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base group-hover:text-amber-400">
            Teacher Assignments &amp; Restrictions
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed font-normal">
            Assign teachers to specific classes and subjects. Control permissions so teachers only access assigned students.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-results')}
          className="bg-[#0A0F24] border border-white/10 p-6 rounded-3xl hover:border-amber-500/30 transition-all cursor-pointer group shadow-sm hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base group-hover:text-amber-400">
            Exam Results &amp; Result Checking System
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed font-normal">
            Publish Mid-Term and Final Term exam marks. Enables public verification via unique Student IDs.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-news')}
          className="bg-[#0A0F24] border border-white/10 p-6 rounded-3xl hover:border-amber-500/30 transition-all cursor-pointer group shadow-sm hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center">
            <Bell className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base group-hover:text-amber-400">
            News, Announcements &amp; Events Board
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed font-normal">
            Publish school events, FBISE examination schedules, holiday notices, and notices to the public portal.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-timetables')}
          className="bg-[#0A0F24] border border-white/10 p-6 rounded-3xl hover:border-amber-500/30 transition-all cursor-pointer group shadow-sm hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base group-hover:text-amber-400">
            Academic Timetables &amp; Schedules
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed font-normal">
            Create, edit, and publish class-wise schedules, classrooms, timelines, and teacher assignments.
          </p>
        </div>

        <div
          onClick={() => onNavigateTab('admin-users')}
          className="bg-[#0A0F24] border border-white/10 p-6 rounded-3xl hover:border-emerald-500/30 transition-all cursor-pointer group shadow-sm hover:shadow-md space-y-3"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 font-bold flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-white text-base group-hover:text-emerald-300">
            User Accounts &amp; Role Access
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed font-normal">
            Create portal accounts and grant or update Admin, Teacher, and Student login permissions.
          </p>
        </div>
      </div>

      {/* Recent Audit Log */}
      <div className="bg-[#0A0F24] border border-white/10 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex justify-between items-center border-b border-white/10 pb-3">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Activity className="w-4 h-4 text-amber-400" />
            Recent Security &amp; Administrative Audit Trail
          </h3>
          <button
            onClick={() => onNavigateTab('admin-audit-logs')}
            className="text-xs font-bold text-amber-400 hover:underline cursor-pointer"
          >
            Full Audit Log →
          </button>
        </div>

        <div className="divide-y divide-white/10 text-xs">
          {auditLogs.length === 0 ? (
            <div className="py-4 text-center text-slate-400 italic">No administrative actions logged yet in this session.</div>
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-col sm:flex-row justify-between sm:items-center gap-1">
                <div>
                  <span className="font-bold text-white">{log.user}</span>
                  <span className="text-slate-500 mx-1">•</span>
                  <span className="font-mono text-amber-400 font-semibold">{log.action}</span>
                  <span className="text-slate-300 ml-2">Target: {log.target}</span>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">{log.timestamp}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Database Management Controls Panel */}
      <div className="bg-[#0A0F24]/60 border border-white/10 rounded-3xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="space-y-1">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Database className="w-4 h-4 text-amber-400" />
              Administrative Database &amp; Registry Controls
            </h3>
            <p className="text-xs text-slate-300">
              Clear student and teacher lists to start with an empty school, or quickly reload mock sandbox data for evaluation.
            </p>
          </div>
          
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              disabled={dbBusy}
              onClick={() => setConfirmWipeOpen(true)}
              className="px-4 py-2 bg-rose-600/10 hover:bg-rose-600/25 disabled:opacity-50 border border-rose-500/20 text-rose-300 hover:text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Wipe Student &amp; Teacher Registry
            </button>
            <button
              type="button"
              disabled={dbBusy}
              onClick={handleSeedDatabase}
              className="px-4 py-2 bg-emerald-600/10 hover:bg-emerald-600/25 disabled:opacity-50 border border-emerald-500/20 text-emerald-300 hover:text-white font-bold text-xs rounded-xl flex items-center gap-2 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${dbBusy ? 'animate-spin' : ''}`} />
              {dbBusy ? 'Syncing Database...' : 'Seed Sample School Data'}
            </button>
          </div>
        </div>

        {dbMsg && (
          <div className={`p-3.5 rounded-xl border text-xs font-bold animate-fade-in ${
            dbMsg.type === 'success' 
              ? 'bg-emerald-950/20 border-emerald-800/50 text-emerald-300' 
              : 'bg-rose-950/20 border-rose-800/50 text-rose-300'
          }`}>
            {dbMsg.text}
          </div>
        )}
      </div>

      {confirmWipeOpen && (
        <div className="fixed inset-0 z-50 bg-[#050817]/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0A0F24] border border-rose-900/50 text-white rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-base text-white">Wipe School Database Registry?</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  This permanently deletes all student profiles, faculty records, exam scores, timetables, and attendance logs from Firebase Realtime Database.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                disabled={dbBusy}
                onClick={() => setConfirmWipeOpen(false)}
                className="px-4 py-2 bg-[#080D24] border border-white/10 text-slate-300 hover:text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={dbBusy}
                onClick={handleClearDatabase}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow cursor-pointer"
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
