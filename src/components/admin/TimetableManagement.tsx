import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { ALL_CLASS_SECTIONS } from '../../lib/initialData';
import { formatErrorMessage } from '../../lib/firebase';
import { TimetableEntry, Teacher } from '../../types';
import { Plus, X, ArrowLeft } from 'lucide-react';

interface TimetableManagementProps {
  onBack?: () => void;
}

export const TimetableManagement: React.FC<TimetableManagementProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selectedClassSection, setSelectedClassSection] = useState('6-A');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    day: 'Monday' as TimetableEntry['day'],
    startTime: '08:00',
    endTime: '08:45',
    classSection: '6-A',
    subject: 'Mathematics',
    teacherId: '',
    teacherName: '',
    room: 'Room 6A'
  });

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => {
      setTimetable(store.getAllTimetables());
      const nextTeachers = store.getTeachers(user);
      setTeachers(nextTeachers);
      setFormData((prev) => {
        if (!prev.teacherId && nextTeachers.length > 0) {
          return {
            ...prev,
            teacherId: nextTeachers[0].id,
            teacherName: nextTeachers[0].name,
          };
        }
        return prev;
      });
    };
    refresh();
    return store.subscribe(refresh);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  const filteredTimetable = timetable.filter((tt) => tt.classSection === selectedClassSection);

  const handleTeacherChange = (tchId: string) => {
    const tch = teachers.find((t) => t.id === tchId);
    setFormData({
      ...formData,
      teacherId: tchId,
      teacherName: tch ? tch.name : 'Assigned Faculty'
    });
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      await store.addTimetableEntry(user, {
        ...formData,
        teacherId: formData.teacherId || teachers[0]?.id || 'admin',
        teacherName: formData.teacherName || teachers[0]?.name || user.name || 'School Faculty',
      });
      setIsModalOpen(false);
    } catch (err: unknown) {
      setErrorMsg(formatErrorMessage(err, 'Failed to add timetable slot.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0A5C36] transition-colors bg-white px-3.5 py-2 rounded-lg border border-slate-200 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#0A5C36]" />
          Back to Admin Dashboard
        </button>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Class Timetable Scheduler</h1>
          <p className="text-xs text-slate-600 mt-0.5 font-normal">
            Create and manage period schedules for all {ALL_CLASS_SECTIONS.length} class sections (6-A to 10-B).
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="w-full sm:w-auto min-h-[42px] px-4 py-2.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg shadow-sm flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" /> Add Period Slot
          </button>
        )}
      </div>

      {/* Class Section Selector */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
        <span className="text-xs font-bold text-slate-700 uppercase">Select Class Section:</span>
        <select
          value={selectedClassSection}
          onChange={(e) => setSelectedClassSection(e.target.value)}
          className="w-full sm:w-auto min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-300 text-slate-900 rounded-lg text-xs font-bold focus:outline-none focus:border-[#0A5C36]"
        >
          {ALL_CLASS_SECTIONS.map((cls) => (
            <option key={cls.id} value={cls.id}>Class Section {cls.id}</option>
          ))}
        </select>
      </div>

      {/* Timetable Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="p-4 bg-slate-50 text-slate-900 font-bold text-sm flex flex-wrap justify-between items-center gap-2 border-b border-slate-200">
          <span>Schedule Matrix for Class {selectedClassSection}</span>
          <span className="text-xs font-mono text-[#0A5C36]">{filteredTimetable.length} Periods Scheduled</span>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-200">
          {filteredTimetable.length > 0 ? (
            filteredTimetable.map((tt) => (
              <div key={tt.id} className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{tt.day}</span>
                  <span className="font-mono text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded">{tt.startTime} - {tt.endTime}</span>
                </div>
                <div className="font-bold text-[#0A5C36] text-sm">{tt.subject}</div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 pt-0.5">
                  <span className="font-medium text-slate-800">{tt.teacherName}</span>
                  <span className="font-mono text-slate-500">{tt.room}</span>
                </div>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-xs text-slate-500 italic">
              No timetable schedule entries created for Section {selectedClassSection} yet.
            </div>
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3">Day</th>
                <th className="p-3">Time Period</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Assigned Faculty Teacher</th>
                <th className="p-3">Classroom / Lab</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredTimetable.length > 0 ? (
                filteredTimetable.map((tt) => (
                  <tr key={tt.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3 font-bold text-slate-900">{tt.day}</td>
                    <td className="p-3 font-mono text-slate-600">{tt.startTime} - {tt.endTime}</td>
                    <td className="p-3 font-bold text-[#0A5C36]">{tt.subject}</td>
                    <td className="p-3 text-slate-800 font-medium">{tt.teacherName}</td>
                    <td className="p-3 font-mono text-slate-500">{tt.room}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500 italic font-normal">
                    No timetable schedule entries created for Section {selectedClassSection} yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Slot Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.62)] backdrop-blur-sm flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="my-auto bg-white border border-slate-200 text-slate-900 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="font-display font-bold text-slate-900 text-base">Schedule Period Slot</h3>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleAddSchedule} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Class Section</label>
                <select
                  value={formData.classSection}
                  onChange={(e) => setFormData({ ...formData, classSection: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 text-slate-900 rounded-lg text-xs font-bold focus:outline-none"
                >
                  {ALL_CLASS_SECTIONS.map((cls) => (
                    <option key={cls.id} value={cls.id}>Class {cls.id}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Day of Week</label>
                <select
                  value={formData.day}
                  onChange={(e) => setFormData({ ...formData, day: e.target.value as TimetableEntry['day'] })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 text-slate-900 rounded-lg text-xs focus:outline-none"
                >
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 text-slate-900 rounded-lg text-xs font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">End Time</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 text-slate-900 rounded-lg text-xs font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Teacher</label>
                <select
                  value={formData.teacherId}
                  onChange={(e) => handleTeacherChange(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 text-slate-900 rounded-lg text-xs focus:outline-none"
                >
                  {teachers.length === 0 ? (
                    <option value="">School Faculty (No registered teachers yet)</option>
                  ) : (
                    teachers.map((tch) => (
                      <option key={tch.id} value={tch.id}>{tch.name}</option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Room / Lab</label>
                <input
                  type="text"
                  required
                  value={formData.room}
                  onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                  placeholder="Room 6A or Computer Lab"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:bg-white"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-[#0A5C36] hover:bg-[#074227] disabled:opacity-50 text-white font-bold text-xs rounded-lg shadow cursor-pointer transition-colors"
                >
                  {saving ? 'Adding...' : 'Add Schedule Slot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
