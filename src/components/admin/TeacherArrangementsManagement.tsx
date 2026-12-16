import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { ALL_CLASS_SECTIONS, getDefaultSubjectsForClass } from '../../lib/initialData';
import { formatErrorMessage } from '../../lib/firebase';
import {
  Teacher,
  TeacherArrangement,
  TeacherAttendance,
  TimetableEntry,
} from '../../types';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit,
  Plus,
  Printer,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';

interface TeacherArrangementsManagementProps {
  onBack?: () => void;
}

const PERIOD_PRESETS = [
  { label: 'Period 1', start: '08:00', end: '08:45' },
  { label: 'Period 2', start: '08:45', end: '09:30' },
  { label: 'Period 3', start: '09:30', end: '10:15' },
  { label: 'Period 4', start: '10:30', end: '11:15' },
  { label: 'Period 5', start: '11:15', end: '12:00' },
  { label: 'Period 6', start: '12:00', end: '12:45' },
  { label: 'Period 7', start: '12:45', end: '13:30' },
  { label: 'Period 8', start: '13:30', end: '14:15' },
];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function getWeekdayName(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 'Monday';
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return WEEKDAYS[dt.getDay()] || 'Monday';
}

function guessPeriodLabel(startTime: string): string {
  const match = PERIOD_PRESETS.find((p) => p.start === startTime);
  return match ? match.label : `Period (${startTime})`;
}

export const TeacherArrangementsManagement: React.FC<TeacherArrangementsManagementProps> = ({
  onBack,
}) => {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [teacherAttendance, setTeacherAttendance] = useState<TeacherAttendance[]>([]);
  const [timetables, setTimetables] = useState<TimetableEntry[]>([]);
  const [arrangements, setArrangements] = useState<TeacherArrangement[]>([]);

  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | TeacherArrangement['status']>('ALL');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [absentTeacherId, setAbsentTeacherId] = useState('');
  const [substituteTeacherId, setSubstituteTeacherId] = useState('');
  const [classSection, setClassSection] = useState('6-A');
  const [periodLabel, setPeriodLabel] = useState('Period 1');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('08:45');
  const [subject, setSubject] = useState('Mathematics');
  const [room, setRoom] = useState('Room 101');
  const [instructions, setInstructions] = useState('');
  const [status, setStatus] = useState<TeacherArrangement['status']>('Assigned');
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => {
      setTeachers(store.getTeachers(user));
      setTeacherAttendance(store.getAllTeacherAttendance(user));
      setTimetables(store.getAllTimetables());
      setArrangements(store.getAllTeacherArrangements(user));
    };
    refresh();
    return store.subscribe(refresh);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const dayName = getWeekdayName(selectedDate);
  const isSunday = dayName === 'Sunday';

  const dayAttendance = teacherAttendance.filter((a) => a.date === selectedDate);
  const absentTeacherIds = new Set(
    dayAttendance
      .filter((a) => a.status === 'Absent' || a.status === 'On Leave')
      .map((a) => a.teacherId)
  );
  const absentTeachers = teachers.filter((t) => absentTeacherIds.has(t.id));

  const dayArrangements = arrangements.filter((a) => a.date === selectedDate);
  const visibleArrangements = dayArrangements.filter(
    (a) => statusFilter === 'ALL' || a.status === statusFilter
  );

  // Cross-reference absent/on-leave teachers with timetable entries for selected weekday
  const uncoveredPeriods = timetables.filter((tt) => {
    if (tt.day !== dayName) return false;
    const matchesAbsentTeacher =
      absentTeacherIds.has(tt.teacherId) ||
      absentTeachers.some((t) => t.name.toLowerCase() === tt.teacherName.toLowerCase());
    if (!matchesAbsentTeacher) return false;

    const alreadyCovered = dayArrangements.some(
      (arr) =>
        arr.status !== 'Cancelled' &&
        arr.classSection === tt.classSection &&
        arr.startTime === tt.startTime
    );
    return !alreadyCovered;
  });

  const openNewArrangementModal = (prefill?: {
    absentTeacherId?: string;
    classSection?: string;
    startTime?: string;
    endTime?: string;
    subject?: string;
    room?: string;
  }) => {
    const defaultAbsentId =
      prefill?.absentTeacherId || absentTeachers[0]?.id || teachers[0]?.id || '';
    const defaultSub = teachers.find(
      (t) => t.id !== defaultAbsentId && !absentTeacherIds.has(t.id)
    );
    const nextClass = prefill?.classSection || '6-A';
    const nextStart = prefill?.startTime || '08:00';
    const nextEnd = prefill?.endTime || '08:45';

    setEditingId(null);
    setAbsentTeacherId(defaultAbsentId);
    setSubstituteTeacherId(defaultSub?.id || '');
    setClassSection(nextClass);
    setPeriodLabel(guessPeriodLabel(nextStart));
    setStartTime(nextStart);
    setEndTime(nextEnd);
    setSubject(prefill?.subject || getDefaultSubjectsForClass(nextClass)[0] || 'Mathematics');
    setRoom(prefill?.room || 'Room 101');
    setInstructions('');
    setStatus('Assigned');
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (arr: TeacherArrangement) => {
    setEditingId(arr.id);
    setAbsentTeacherId(arr.absentTeacherId);
    setSubstituteTeacherId(arr.substituteTeacherId);
    setClassSection(arr.classSection);
    setPeriodLabel(arr.periodLabel);
    setStartTime(arr.startTime);
    setEndTime(arr.endTime);
    setSubject(arr.subject);
    setRoom(arr.room || '');
    setInstructions(arr.instructions || '');
    setStatus(arr.status);
    setModalError(null);
    setIsModalOpen(true);
  };

  const handlePeriodPresetChange = (label: string) => {
    setPeriodLabel(label);
    const preset = PERIOD_PRESETS.find((p) => p.label === label);
    if (preset) {
      setStartTime(preset.start);
      setEndTime(preset.end);
    }
  };

  const getTeacherAvailabilityNote = (teacher: Teacher): { label: string; disabled: boolean } => {
    if (teacher.id === absentTeacherId) {
      return { label: 'Marked Absent (Current Teacher)', disabled: true };
    }
    const att = dayAttendance.find((a) => a.teacherId === teacher.id);
    if (att && (att.status === 'Absent' || att.status === 'On Leave')) {
      return { label: `${att.status} on ${selectedDate}`, disabled: false };
    }
    const busyTimetable = timetables.find(
      (tt) =>
        tt.day === dayName &&
        tt.startTime === startTime &&
        (tt.teacherId === teacher.id || tt.teacherName.toLowerCase() === teacher.name.toLowerCase())
    );
    if (busyTimetable) {
      return { label: `Teaching ${busyTimetable.classSection}`, disabled: false };
    }
    const busyArrangement = dayArrangements.find(
      (arr) =>
        arr.id !== editingId &&
        arr.status !== 'Cancelled' &&
        arr.startTime === startTime &&
        arr.substituteTeacherId === teacher.id
    );
    if (busyArrangement) {
      return { label: `Covering ${busyArrangement.classSection}`, disabled: false };
    }
    return { label: 'Free / Available', disabled: false };
  };

  const handleSaveArrangement = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    const absentTeacher = teachers.find((t) => t.id === absentTeacherId);
    const substituteTeacher = teachers.find((t) => t.id === substituteTeacherId);

    if (!absentTeacher || !substituteTeacher) {
      setModalError('Please select both the absent teacher and a substitute teacher.');
      return;
    }
    if (absentTeacher.id === substituteTeacher.id) {
      setModalError('Substitute teacher cannot be the same person as the absent teacher.');
      return;
    }

    setSaving(true);
    try {
      await store.saveTeacherArrangement(user, {
        id: editingId || undefined,
        date: selectedDate,
        day: dayName,
        periodLabel,
        startTime,
        endTime,
        classSection,
        subject,
        room: room.trim() || undefined,
        absentTeacherId: absentTeacher.id,
        absentTeacherName: absentTeacher.name,
        substituteTeacherId: substituteTeacher.id,
        substituteTeacherName: substituteTeacher.name,
        instructions: instructions.trim() || undefined,
        status,
      });
      setFeedback({
        type: 'success',
        text: `${editingId ? 'Updated' : 'Assigned'} substitute arrangement: ${substituteTeacher.name} covering Class ${classSection} (${periodLabel}).`,
      });
      setIsModalOpen(false);
    } catch (err: unknown) {
      setModalError(formatErrorMessage(err, 'Failed to save teacher arrangement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (arrId: string, nextStatus: TeacherArrangement['status']) => {
    setFeedback(null);
    try {
      await store.updateTeacherArrangementStatus(user, arrId, nextStatus);
      setFeedback({ type: 'success', text: `Arrangement status updated to ${nextStatus}.` });
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: formatErrorMessage(err, 'Failed to update status.') });
    }
  };

  const handleDelete = async (arr: TeacherArrangement) => {
    setFeedback(null);
    try {
      await store.deleteTeacherArrangement(user, arr.id);
      setFeedback({
        type: 'success',
        text: `Removed arrangement for Class ${arr.classSection} (${arr.periodLabel}).`,
      });
    } catch (err: unknown) {
      setFeedback({ type: 'error', text: formatErrorMessage(err, 'Failed to delete arrangement.') });
    }
  };

  const availableSubjects = getDefaultSubjectsForClass(classSection);

  return (
    <div className="space-y-6 text-slate-900">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0A5C36] transition-colors bg-white px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 shadow-xs cursor-pointer print:hidden"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#0A5C36]" />
          Back to Admin Dashboard
        </button>
      )}

      {/* Header */}
      <div className="bg-[#0B2E22] text-white p-6 sm:p-7 rounded-2xl border border-[#174A38] shadow-md flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 print:hidden">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#D4AF37] text-[11px] font-bold uppercase tracking-wider">
            <ArrowRightLeft className="w-4 h-4" /> Daily Relief &amp; Substitute Coverage
          </div>
          <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">
            Teachers Arrangements Board
          </h1>
          <p className="text-xs text-emerald-100 max-w-2xl">
            Assign substitute teachers for absent or on-leave faculty, detect uncovered timetable periods automatically, and print daily arrangement slips.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 sm:flex-none min-h-[40px] px-4 py-2 bg-[rgba(255,255,255,0.10)] hover:bg-[rgba(255,255,255,0.20)] text-white border border-[rgba(255,255,255,0.22)] font-bold text-xs rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#D4AF37]" />
            <span>Print Daily Slip</span>
          </button>
          <button
            type="button"
            onClick={() => openNewArrangementModal()}
            className="flex-1 sm:flex-none min-h-[40px] px-4 py-2 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-extrabold text-xs rounded-lg shadow-sm transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Assign Arrangement</span>
          </button>
        </div>
      </div>

      {/* Print Header */}
      <div className="hidden print:block border-b-2 border-[#0A5C36] pb-3 mb-4">
        <div className="text-xs font-bold uppercase tracking-wider text-[#0A5C36]">
          FG Public High School (Boys) Khyber Road Peshawar Cantt
        </div>
        <h2 className="font-display text-xl font-extrabold text-slate-900">
          Daily Substitute Teacher Arrangements — {dayName}, {selectedDate}
        </h2>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 shadow-xs print:hidden ${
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

      {/* Date & Status Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#0A5C36]" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
            />
          </div>
          <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-[#0A5C36] border border-emerald-200 text-xs font-bold">
            {dayName}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | TeacherArrangement['status'])}
            className="w-full sm:w-auto min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#0A5C36]"
          >
            <option value="ALL">All Arrangements ({dayArrangements.length})</option>
            <option value="Assigned">Assigned</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {isSunday && (
        <div className="bg-slate-100 border border-slate-200 rounded-2xl p-4 text-xs font-semibold text-slate-700">
          {selectedDate} is a Sunday. Regular timetable periods are not scheduled on Sundays, though special arrangements can still be logged if needed.
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Absent / On Leave</div>
          <div className="text-2xl font-black text-rose-700 font-mono tabular-nums mt-1">
            {absentTeachers.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
            {absentTeachers.length > 0
              ? absentTeachers.map((t) => t.name).join(', ')
              : 'No absent teachers marked'}
          </div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Uncovered Periods</div>
          <div className="text-2xl font-black text-amber-700 font-mono tabular-nums mt-1">
            {uncoveredPeriods.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Matched from {dayName} timetable</div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Active Arrangements</div>
          <div className="text-2xl font-black text-[#0A5C36] font-mono tabular-nums mt-1">
            {dayArrangements.filter((a) => a.status === 'Assigned').length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Substitute duties assigned</div>
        </div>
        <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Completed Duties</div>
          <div className="text-2xl font-black text-slate-900 font-mono tabular-nums mt-1">
            {dayArrangements.filter((a) => a.status === 'Completed').length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">For {selectedDate}</div>
        </div>
      </div>

      {/* Auto-Detected Uncovered Timetable Periods */}
      {uncoveredPeriods.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-4 print:hidden">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Uncovered Scheduled Periods Requiring Substitutes ({uncoveredPeriods.length})</span>
            </div>
            <span className="text-[11px] font-semibold text-amber-800">
              Cross-referenced from Absent/On Leave teachers &amp; {dayName} Timetable
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {uncoveredPeriods.map((tt) => (
              <div
                key={tt.id}
                className="bg-white border border-amber-200 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#0A5C36] border border-emerald-200 font-mono font-bold text-xs">
                      Class {tt.classSection}
                    </span>
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums">
                      {tt.startTime} – {tt.endTime}
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 text-sm">{tt.subject}</div>
                  <div className="text-xs text-rose-700 font-semibold">
                    Absent: {tt.teacherName}
                  </div>
                  <div className="text-[11px] text-slate-500">{tt.room}</div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openNewArrangementModal({
                      absentTeacherId: tt.teacherId,
                      classSection: tt.classSection,
                      startTime: tt.startTime,
                      endTime: tt.endTime,
                      subject: tt.subject,
                      room: tt.room,
                    })
                  }
                  className="w-full min-h-[40px] px-3 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Assign Substitute
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Daily Arrangements List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between items-center gap-2 text-xs">
          <span className="font-bold text-slate-900 flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#0A5C36]" />
            Daily Arrangements Schedule — {dayName},{' '}
            <span className="font-mono tabular-nums text-[#0A5C36]">{selectedDate}</span>
          </span>
          <span className="text-[11px] text-slate-500">
            {visibleArrangements.length} arrangement{visibleArrangements.length === 1 ? '' : 's'}
          </span>
        </div>

        {visibleArrangements.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-xs text-slate-500">
              No teacher arrangements logged for {selectedDate}. Click &ldquo;Assign Arrangement&rdquo; to schedule substitute coverage.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-3.5">Period &amp; Time</th>
                    <th className="p-3.5">Class &amp; Subject</th>
                    <th className="p-3.5">Absent Faculty</th>
                    <th className="p-3.5">Substitute Teacher</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right print:hidden">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {visibleArrangements.map((arr) => (
                    <tr key={arr.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-3.5 space-y-1">
                        <div className="font-bold text-slate-900">{arr.periodLabel}</div>
                        <div className="font-mono text-[11px] text-slate-500 tabular-nums flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#0A5C36]" /> {arr.startTime} – {arr.endTime}
                        </div>
                      </td>
                      <td className="p-3.5 space-y-1">
                        <div className="font-bold text-[#0A5C36]">
                          Class {arr.classSection} • {arr.subject}
                        </div>
                        {arr.room && <div className="text-[11px] text-slate-500">{arr.room}</div>}
                        {arr.instructions && (
                          <div className="text-[11px] text-slate-600 max-w-[240px] truncate" title={arr.instructions}>
                            Note: {arr.instructions}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-rose-700">{arr.absentTeacherName}</span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-bold text-slate-900 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg inline-block">
                          {arr.substituteTeacherName}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-[10px] font-bold border ${
                            arr.status === 'Completed'
                              ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200'
                              : arr.status === 'Cancelled'
                              ? 'bg-slate-100 text-slate-500 border-slate-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {arr.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap print:hidden">
                        <div className="inline-flex items-center gap-1.5">
                          {arr.status === 'Assigned' && (
                            <button
                              type="button"
                              onClick={() => void handleStatusChange(arr.id, 'Completed')}
                              className="min-h-[36px] px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-[#0A5C36] font-bold text-[11px] rounded-lg border border-emerald-200 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Done
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(arr)}
                            className="min-h-[36px] px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] rounded-lg border border-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(arr)}
                            className="min-h-[36px] p-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200 cursor-pointer"
                            title="Delete Arrangement"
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
              {visibleArrangements.map((arr) => (
                <div key={arr.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        Class {arr.classSection} • {arr.subject}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {arr.periodLabel} ({arr.startTime} – {arr.endTime}) {arr.room ? `• ${arr.room}` : ''}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold border ${
                        arr.status === 'Completed'
                          ? 'bg-emerald-50 text-[#0A5C36] border-emerald-200'
                          : arr.status === 'Cancelled'
                          ? 'bg-slate-100 text-slate-500 border-slate-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {arr.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Absent Teacher</span>
                      <span className="font-semibold text-rose-700">{arr.absentTeacherName}</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Substitute Duty</span>
                      <span className="font-bold text-[#0A5C36]">{arr.substituteTeacherName}</span>
                    </div>
                  </div>

                  {arr.instructions && (
                    <p className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                      {arr.instructions}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 print:hidden">
                    {arr.status === 'Assigned' && (
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(arr.id, 'Completed')}
                        className="flex-1 min-h-[40px] px-3 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Mark Done
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(arr)}
                      className="min-h-[40px] px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg border border-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Edit className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(arr)}
                      className="min-h-[40px] px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200 cursor-pointer"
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

      {/* Add / Edit Arrangement Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {editingId ? 'Edit Substitute Arrangement' : 'Assign Substitute Teacher Arrangement'}
                </h2>
                <p className="text-[11px] font-mono text-[#0A5C36] font-bold">
                  {dayName}, {selectedDate}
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

            {modalError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs font-medium">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSaveArrangement} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Absent / On Leave Teacher *</label>
                  <select
                    required
                    value={absentTeacherId}
                    onChange={(e) => setAbsentTeacherId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  >
                    <option value="">Select Teacher...</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} {absentTeacherIds.has(t.id) ? '(Absent / Leave)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Substitute Teacher *</label>
                  <select
                    required
                    value={substituteTeacherId}
                    onChange={(e) => setSubstituteTeacherId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  >
                    <option value="">Select Substitute...</option>
                    {teachers.map((t) => {
                      const info = getTeacherAvailabilityNote(t);
                      return (
                        <option key={t.id} value={t.id} disabled={info.disabled}>
                          {t.name} — {info.label}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Class Section *</label>
                  <select
                    value={classSection}
                    onChange={(e) => {
                      const nextCls = e.target.value;
                      setClassSection(nextCls);
                      const nextSubjects = getDefaultSubjectsForClass(nextCls);
                      if (!nextSubjects.includes(subject)) {
                        setSubject(nextSubjects[0] || 'Mathematics');
                      }
                    }}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  >
                    {ALL_CLASS_SECTIONS.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        Class {cls.id}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Period *</label>
                  <select
                    value={periodLabel}
                    onChange={(e) => handlePeriodPresetChange(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  >
                    {PERIOD_PRESETS.map((p) => (
                      <option key={p.label} value={p.label}>
                        {p.label} ({p.start} – {p.end})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Time *</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">End Time *</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Subject *</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  >
                    {availableSubjects.map((sbj) => (
                      <option key={sbj} value={sbj}>
                        {sbj}
                      </option>
                    ))}
                    <option value="Supervised Study / Revision">Supervised Study / Revision</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Room / Lab</label>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    placeholder="e.g. Room 101"
                    className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Arrangement Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TeacherArrangement['status'])}
                  className="w-full min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                >
                  <option value="Assigned">Assigned</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Lesson / Supervision Instructions</label>
                <textarea
                  rows={2}
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Optional topic or worksheet instructions for the substitute teacher..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#0A5C36]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg cursor-pointer"
                >
                  {saving ? 'Saving...' : editingId ? 'Update Arrangement' : 'Save Arrangement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
