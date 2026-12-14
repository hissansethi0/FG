import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { formatErrorMessage } from '../../lib/firebase';
import { TimetableEntry, Teacher } from '../../types';
import { Calendar, Plus, Clock, School, BookOpen, UserCheck, X, ArrowLeft } from 'lucide-react';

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
    <div className="space-y-6">
      {onBack && (
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-200 hover:text-white transition-colors bg-[#0A0F24] px-3 py-1.5 rounded-lg border border-white/10 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-amber-400" />
          Back to Admin Dashboard
        </button>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#0A0F24] p-6 rounded-2xl border border-white/10 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">Class Timetable Scheduler</h1>
          <p className="text-xs text-slate-300 mt-0.5 font-normal">
            Create and manage period schedules for all 10 class sections (6-A to 10-B).
          </p>
        </div>

        {user?.role === 'ADMIN' && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" /> Add Period Slot
          </button>
        )}
      </div>

      {/* Class Section Selector */}
      <div className="bg-[#0A0F24] p-4 rounded-2xl border border-white/10 shadow-sm flex items-center gap-3">
        <span className="text-xs font-bold text-slate-300 uppercase">Select Class Section:</span>
        <select
          value={selectedClassSection}
          onChange={(e) => setSelectedClassSection(e.target.value)}
          className="px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs font-bold focus:outline-hidden"
        >
          {['6-A', '6-B', '7-A', '7-B', '8-A', '8-B', '9-A', '9-B', '10-A', '10-B'].map((sec) => (
            <option key={sec} value={sec}>Class Section {sec}</option>
          ))}
        </select>
      </div>

      {/* Timetable Matrix Table */}
      <div className="bg-[#0A0F24] border border-white/10 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 bg-[#080D24] text-white font-bold text-sm flex justify-between items-center border-b border-white/10">
          <span>Schedule Matrix for Class {selectedClassSection}</span>
          <span className="text-xs font-mono text-amber-400">{filteredTimetable.length} Periods Scheduled</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A0F24] text-amber-400 uppercase text-[10px] tracking-wider border-b border-white/10">
              <tr>
                <th className="p-3">Day</th>
                <th className="p-3">Time Period</th>
                <th className="p-3">Subject</th>
                <th className="p-3">Assigned Faculty Teacher</th>
                <th className="p-3">Classroom / Lab</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredTimetable.length > 0 ? (
                filteredTimetable.map((tt) => (
                  <tr key={tt.id} className="hover:bg-[#080D24] transition-colors">
                    <td className="p-3 font-bold text-white">{tt.day}</td>
                    <td className="p-3 font-mono text-slate-300">{tt.startTime} - {tt.endTime}</td>
                    <td className="p-3 font-bold text-amber-400">{tt.subject}</td>
                    <td className="p-3 text-slate-200 font-medium">{tt.teacherName}</td>
                    <td className="p-3 font-mono text-slate-400">{tt.room}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 italic font-normal">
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
        <div className="fixed inset-0 z-50 bg-[#050817]/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0A0F24] border border-white/12 text-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-white/10 pb-3">
              <h3 className="font-bold text-white text-base">Schedule Period Slot</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="bg-rose-950/20 border border-rose-900/50 text-rose-300 p-3 rounded-xl text-xs">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleAddSchedule} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Class Section</label>
                <select
                  value={formData.classSection}
                  onChange={(e) => setFormData({ ...formData, classSection: e.target.value })}
                  className="w-full px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs font-bold focus:outline-hidden"
                >
                  {['6-A', '6-B', '7-A', '7-B', '8-A', '8-B', '9-A', '9-B', '10-A', '10-B'].map((sec) => (
                    <option key={sec} value={sec}>Class {sec}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Day of Week</label>
                <select
                  value={formData.day}
                  onChange={(e) => setFormData({ ...formData, day: e.target.value as any })}
                  className="w-full px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs focus:outline-hidden"
                >
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs font-mono focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">End Time</label>
                  <input
                    type="time"
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs font-mono focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Teacher</label>
                <select
                  value={formData.teacherId}
                  onChange={(e) => handleTeacherChange(e.target.value)}
                  className="w-full px-3 py-2 bg-[#080D24] border border-white/10 text-white rounded-xl text-xs focus:outline-hidden"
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
                <label className="block text-xs font-bold text-slate-300 mb-1">Room / Lab</label>
                <input
                  type="text"
                  required
                  value={formData.room}
                  onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                  placeholder="Room 6A or Computer Lab"
                  className="w-full px-3 py-2 bg-[#080D24] border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-hidden focus:bg-[#0B1028]"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-[#080D24] border border-white/5 text-slate-300 hover:text-white font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl shadow cursor-pointer transition-colors"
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
