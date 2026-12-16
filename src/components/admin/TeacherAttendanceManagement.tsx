import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { Teacher, TeacherAttendance, TeacherAttendanceStatus } from '../../types';
import {
  ArrowLeft,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Filter,
  History,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';

interface TeacherAttendanceManagementProps {
  onBack?: () => void;
  onOpenArrangements?: () => void;
}

const ATTENDANCE_STATUSES: TeacherAttendanceStatus[] = [
  'Present',
  'Absent',
  'Late',
  'On Leave',
  'Half Day',
];

const STATUS_BADGE_MAP: Record<TeacherAttendanceStatus, string> = {
  Present: 'bg-emerald-50 text-[#0A5C36] border-emerald-200',
  Absent: 'bg-rose-50 text-rose-700 border-rose-200',
  Late: 'bg-amber-50 text-amber-800 border-amber-200',
  'On Leave': 'bg-sky-50 text-sky-800 border-sky-200',
  'Half Day': 'bg-indigo-50 text-indigo-800 border-indigo-200',
};

const ACTIVE_BUTTON_MAP: Record<TeacherAttendanceStatus, string> = {
  Present: 'bg-[#0A5C36] text-white border-[#0A5C36]',
  Absent: 'bg-rose-600 text-white border-rose-600',
  Late: 'bg-[#D4AF37] text-[#072B1B] border-[#C29B27]',
  'On Leave': 'bg-sky-600 text-white border-sky-600',
  'Half Day': 'bg-indigo-600 text-white border-indigo-600',
};

export const TeacherAttendanceManagement: React.FC<TeacherAttendanceManagementProps> = ({
  onBack,
  onOpenArrangements,
}) => {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [allRecords, setAllRecords] = useState<TeacherAttendance[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Unmarked' | TeacherAttendanceStatus>('ALL');
  const [historyTeacherFilter, setHistoryTeacherFilter] = useState<string>('ALL');

  const [busyTeacherId, setBusyTeacherId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Note / Check-In Editor Modal
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editStatus, setEditStatus] = useState<TeacherAttendanceStatus>('Present');
  const [editCheckIn, setEditCheckIn] = useState('07:50');
  const [editNote, setEditNote] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => {
      setTeachers(store.getTeachers(user));
      setAllRecords(store.getAllTeacherAttendance(user));
    };
    refresh();
    return store.subscribe(refresh);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const dateRecords = allRecords.filter((r) => r.date === selectedDate);
  const recordByTeacher = new Map<string, TeacherAttendance>();
  dateRecords.forEach((r) => recordByTeacher.set(r.teacherId, r));

  const presentCount = dateRecords.filter((r) => r.status === 'Present').length;
  const absentCount = dateRecords.filter((r) => r.status === 'Absent').length;
  const lateOrLeaveCount = dateRecords.filter(
    (r) => r.status === 'Late' || r.status === 'On Leave' || r.status === 'Half Day'
  ).length;
  const onLeaveCount = dateRecords.filter((r) => r.status === 'On Leave').length;
  const unmarkedCount = Math.max(0, teachers.length - dateRecords.length);
  const attendanceRate =
    teachers.length > 0 && dateRecords.length > 0
      ? Math.round(
          ((presentCount +
            dateRecords.filter((r) => r.status === 'Late' || r.status === 'Half Day').length) /
            dateRecords.length) *
            100
        )
      : 0;

  const absentOrLeaveTeachers = teachers.filter((t) => {
    const rec = recordByTeacher.get(t.id);
    return rec?.status === 'Absent' || rec?.status === 'On Leave';
  });

  const filteredTeachers = teachers.filter((t) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      t.assignedSubjects.some((s) => s.toLowerCase().includes(q)) ||
      t.assignedClasses.some((c) => c.toLowerCase().includes(q));
    const rec = recordByTeacher.get(t.id);
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'Unmarked' && !rec) ||
      rec?.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleQuickMark = async (teacher: Teacher, status: TeacherAttendanceStatus) => {
    setBusyTeacherId(teacher.id);
    setFeedback(null);
    const existing = recordByTeacher.get(teacher.id);
    const defaultCheckIn =
      status === 'Present' ? '07:50' : status === 'Late' ? '08:15' : status === 'Half Day' ? '07:50' : undefined;
    try {
      await store.markTeacherAttendance(user, {
        teacherId: teacher.id,
        date: selectedDate,
        status,
        checkInTime: existing?.checkInTime || defaultCheckIn,
        note: existing?.note,
      });
      setFeedback({
        type: 'success',
        text: `Marked ${teacher.name} as ${status} for ${selectedDate}.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: formatErrorMessage(err, 'Failed to update teacher attendance.'),
      });
    } finally {
      setBusyTeacherId(null);
    }
  };

  const handleBulkMarkPresent = async () => {
    setBulkBusy(true);
    setFeedback(null);
    try {
      const updated = await store.bulkMarkTeachersPresent(user, selectedDate, '07:50');
      setFeedback({
        type: 'success',
        text:
          updated > 0
            ? `Marked ${updated} unmarked faculty member${updated > 1 ? 's' : ''} Present for ${selectedDate}.`
            : `All ${teachers.length} faculty members already have attendance recorded for ${selectedDate}.`,
      });
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: formatErrorMessage(err, 'Bulk attendance update failed.'),
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const openDetailsModal = (teacher: Teacher) => {
    const existing = recordByTeacher.get(teacher.id);
    setEditingTeacher(teacher);
    setEditStatus(existing?.status || 'Present');
    setEditCheckIn(existing?.checkInTime || '07:50');
    setEditNote(existing?.note || '');
  };

  const handleSaveDetailsModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher) return;
    setSavingEdit(true);
    setFeedback(null);
    try {
      await store.markTeacherAttendance(user, {
        teacherId: editingTeacher.id,
        date: selectedDate,
        status: editStatus,
        checkInTime:
          editStatus === 'Absent' || editStatus === 'On Leave' ? undefined : editCheckIn.trim() || undefined,
        note: editNote.trim() || undefined,
      });
      setFeedback({
        type: 'success',
        text: `Saved attendance details for ${editingTeacher.name} (${selectedDate}).`,
      });
      setEditingTeacher(null);
    } catch (err: unknown) {
      setFeedback({
        type: 'error',
        text: formatErrorMessage(err, 'Failed to save attendance details.'),
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const recentHistory = allRecords
    .filter((r) => historyTeacherFilter === 'ALL' || r.teacherId === historyTeacherFilter)
    .slice(0, 20);

  return (
    <div className="space-y-6 text-slate-900">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0A5C36] transition-colors bg-white px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#0A5C36]" />
          Back to Admin Dashboard
        </button>
      )}

      {/* Header */}
      <div className="bg-[#0B2E22] text-white p-6 sm:p-7 rounded-2xl border border-[#174A38] shadow-md flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#D4AF37] text-[11px] font-bold uppercase tracking-wider">
            <UserCheck className="w-4 h-4" /> Daily Faculty Attendance Register
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">
            Teachers Attendance Management
          </h1>
          <p className="text-xs text-emerald-100 max-w-2xl">
            Record daily faculty presence, arrival timings, and leave notes. Any teacher marked Absent or On Leave can immediately be covered through Teachers Arrangements.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            disabled={bulkBusy || unmarkedCount === 0}
            onClick={() => void handleBulkMarkPresent()}
            className="flex-1 sm:flex-none min-h-[40px] px-4 py-2 bg-[#D4AF37] hover:bg-[#C29B27] disabled:opacity-50 text-[#072B1B] font-extrabold text-xs rounded-lg shadow-sm transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{bulkBusy ? 'Marking...' : `Mark Unmarked Present (${unmarkedCount})`}</span>
          </button>
          {onOpenArrangements && (
            <button
              type="button"
              onClick={onOpenArrangements}
              className="flex-1 sm:flex-none min-h-[40px] px-4 py-2 bg-[rgba(255,255,255,0.10)] hover:bg-[rgba(255,255,255,0.20)] text-white border border-[rgba(255,255,255,0.22)] font-bold text-xs rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowRightLeft className="w-4 h-4 text-[#D4AF37]" />
              <span>Teachers Arrangements</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 shadow-xs ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-[#0A5C36]'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Absent / On Leave Substitute Prompt */}
      {absentOrLeaveTeachers.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-amber-900">
              {absentOrLeaveTeachers.length} Faculty Member{absentOrLeaveTeachers.length > 1 ? 's' : ''} Absent or On Leave ({selectedDate})
            </div>
            <p className="text-xs text-amber-800">
              {absentOrLeaveTeachers.map((t) => t.name).join(', ')} — assign substitute teachers so scheduled periods remain covered.
            </p>
          </div>
          {onOpenArrangements && (
            <button
              type="button"
              onClick={onOpenArrangements}
              className="min-h-[40px] px-4 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ArrowRightLeft className="w-4 h-4 text-[#D4AF37]" />
              <span>Assign Substitute Arrangements</span>
            </button>
          )}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Total Faculty</div>
          <div className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">{teachers.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{unmarkedCount} Unmarked Today</div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Present</div>
          <div className="text-2xl font-black text-[#0A5C36] font-mono tabular-nums mt-1">{presentCount}</div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">On Campus Duty</div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Absent</div>
          <div className="text-2xl font-black text-rose-700 font-mono tabular-nums mt-1">{absentCount}</div>
          <div className="text-[11px] text-rose-600 mt-0.5">Needs Cover</div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Late / On Leave</div>
          <div className="text-2xl font-black text-amber-700 font-mono tabular-nums mt-1">{lateOrLeaveCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{onLeaveCount} Approved Leave</div>
        </div>
        <div className="col-span-2 lg:col-span-1 bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Attendance Rate</div>
          <div className="text-2xl font-black text-[#0A5C36] font-mono tabular-nums mt-1">{attendanceRate}%</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Of {dateRecords.length} Marked</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row gap-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#0A5C36] shrink-0" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
          />
        </div>

        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search faculty by name, email, subject, or class..."
            className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-[#0A5C36] shrink-0 hidden sm:block" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'Unmarked' | TeacherAttendanceStatus)}
            className="w-full sm:w-auto min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#0A5C36]"
          >
            <option value="ALL">All Statuses ({teachers.length})</option>
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
            <option value="Late">Late</option>
            <option value="On Leave">On Leave</option>
            <option value="Half Day">Half Day</option>
            <option value="Unmarked">Unmarked</option>
          </select>
        </div>
      </div>

      {/* Daily Register */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2 text-xs">
          <span className="font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0A5C36]" />
            Faculty Register — <span className="font-mono tabular-nums text-[#0A5C36]">{selectedDate}</span>
          </span>
          <span className="text-[11px] text-slate-500">
            Showing {filteredTeachers.length} of {teachers.length} faculty members
          </span>
        </div>

        {filteredTeachers.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No faculty members match the selected filter.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5">Faculty Member</th>
                    <th className="p-3.5">Classes &amp; Subjects</th>
                    <th className="p-3.5">Status &amp; Arrival</th>
                    <th className="p-3.5 text-center">Mark Attendance</th>
                    <th className="p-3.5 text-right">Time / Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredTeachers.map((tch) => {
                    const rec = recordByTeacher.get(tch.id);
                    const isBusy = busyTeacherId === tch.id;

                    return (
                      <tr key={tch.id} className="hover:bg-slate-50 transition-colors">
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-[#0A5C36] text-white font-bold text-xs flex items-center justify-center shrink-0">
                              {tch.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-bold text-slate-900">{tch.name}</div>
                              <div className="text-[11px] text-slate-500 font-mono">{tch.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5 space-y-1">
                          <div className="flex flex-wrap gap-1">
                            {(tch.assignedClasses || []).slice(0, 4).map((cls) => (
                              <span
                                key={cls}
                                className="px-1.5 py-0.5 bg-emerald-50 text-[#0A5C36] border border-emerald-200 rounded font-mono text-[10px] font-bold"
                              >
                                {cls}
                              </span>
                            ))}
                            {(tch.assignedClasses || []).length > 4 && (
                              <span className="text-[10px] text-slate-500 font-semibold">
                                +{(tch.assignedClasses || []).length - 4}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                            {(tch.assignedSubjects || []).join(', ') || 'Faculty'}
                          </div>
                        </td>
                        <td className="p-3.5 space-y-1">
                          {rec ? (
                            <>
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${STATUS_BADGE_MAP[rec.status]}`}
                              >
                                {rec.status}
                              </span>
                              <div className="text-[11px] text-slate-500 font-mono tabular-nums flex items-center gap-1">
                                {rec.checkInTime && (
                                  <>
                                    <Clock className="w-3 h-3 text-[#0A5C36]" /> {rec.checkInTime}
                                  </>
                                )}
                                {rec.note && <span className="font-sans truncate max-w-[160px]">• {rec.note}</span>}
                              </div>
                            </>
                          ) : (
                            <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                              Unmarked
                            </span>
                          )}
                        </td>
                        <td className="p-3.5">
                          <div className="flex flex-wrap justify-center gap-1.5">
                            {ATTENDANCE_STATUSES.map((st) => (
                              <button
                                key={st}
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleQuickMark(tch, st)}
                                className={`min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                                  rec?.status === st
                                    ? ACTIVE_BUTTON_MAP[st]
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openDetailsModal(tch)}
                            className="min-h-[36px] px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Cards */}
            <div className="lg:hidden divide-y divide-slate-200">
              {filteredTeachers.map((tch) => {
                const rec = recordByTeacher.get(tch.id);
                const isBusy = busyTeacherId === tch.id;

                return (
                  <div key={tch.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-[#0A5C36] text-white font-bold text-sm flex items-center justify-center shrink-0">
                          {tch.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 text-sm truncate">{tch.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono truncate">{tch.email}</div>
                        </div>
                      </div>
                      {rec ? (
                        <span
                          className={`shrink-0 px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${STATUS_BADGE_MAP[rec.status]}`}
                        >
                          {rec.status}
                        </span>
                      ) : (
                        <span className="shrink-0 px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-500 border border-slate-200">
                          Unmarked
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                      <span className="truncate">
                        Classes: <strong className="text-slate-900">{(tch.assignedClasses || []).join(', ') || 'None'}</strong>
                      </span>
                      {rec?.checkInTime && (
                        <span className="font-mono font-bold text-[#0A5C36] tabular-nums">
                          In: {rec.checkInTime}
                        </span>
                      )}
                    </div>

                    {rec?.note && (
                      <div className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                        Note: {rec.note}
                      </div>
                    )}

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {ATTENDANCE_STATUSES.map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleQuickMark(tch, st)}
                          className={`min-h-[40px] px-2 py-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                            rec?.status === st
                              ? ACTIVE_BUTTON_MAP[st]
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => openDetailsModal(tch)}
                        className="min-h-[40px] px-2 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg border border-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Note
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Recent Faculty Attendance History */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-200 pb-3">
          <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-2">
            <History className="w-4 h-4 text-[#0A5C36]" />
            Recent Faculty Attendance Log
          </h2>
          <select
            value={historyTeacherFilter}
            onChange={(e) => setHistoryTeacherFilter(e.target.value)}
            className="min-h-[38px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#0A5C36]"
          >
            <option value="ALL">All Faculty Members</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        {recentHistory.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            No teacher attendance history recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-200 text-xs">
            {recentHistory.map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-slate-600 tabular-nums">{item.date}</span>
                  <span className="font-bold text-slate-900">{item.teacherName}</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${STATUS_BADGE_MAP[item.status]}`}
                  >
                    {item.status}
                  </span>
                  {item.checkInTime && (
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      ({item.checkInTime})
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500">
                  {item.note ? item.note : `Marked by ${item.markedBy}`}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Arrival Time & Note Modal */}
      {editingTeacher && (
        <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  Attendance Details — {editingTeacher.name}
                </h3>
                <p className="text-[11px] font-mono text-[#0A5C36] font-bold">{selectedDate}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDetailsModal} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Attendance Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as TeacherAttendanceStatus)}
                  className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                >
                  {ATTENDANCE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {editStatus !== 'Absent' && editStatus !== 'On Leave' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Check-In Time</label>
                  <input
                    type="time"
                    value={editCheckIn}
                    onChange={(e) => setEditCheckIn(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Remarks / Leave Reason</label>
                <textarea
                  rows={3}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder="Optional medical leave, official duty, or arrival remarks..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingTeacher(null)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg cursor-pointer"
                >
                  {savingEdit ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
