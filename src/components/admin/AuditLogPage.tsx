import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { store } from '../../lib/store';
import { AuditLog } from '../../types';
import { Activity, ShieldCheck, Lock, ArrowLeft } from 'lucide-react';

interface AuditLogPageProps {
  onBack?: () => void;
}

export const AuditLogPage: React.FC<AuditLogPageProps> = ({ onBack }) => {
  const { user } = useAuth();
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    if (!user || user.role !== 'ADMIN') return;
    const refresh = () => setLogs(store.getAuditLogs(user));
    refresh();
    return store.subscribe(refresh);
  }, [user]);

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-800 p-8 rounded-2xl text-center space-y-2">
        <Lock className="w-10 h-10 text-rose-600 mx-auto" />
        <h2 className="text-lg font-bold">Access Denied</h2>
        <p className="text-xs">Security Audit Logs are strictly restricted to Administrators.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors bg-white px-3 py-1.5 rounded-lg border border-slate-200/80 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
          Back to Admin Dashboard
        </button>
      )}

      <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Security & Administrative Audit Log</h1>
          <p className="text-xs text-slate-500">
            Real-time security trail recording state mutations, role access checks, and teacher activity.
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-full font-bold text-xs border border-blue-200">
          <ShieldCheck className="w-4 h-4" /> System Guard Active
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900 text-white uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3">Timestamp</th>
                <th className="p-3">User</th>
                <th className="p-3">Role</th>
                <th className="p-3">Action Performed</th>
                <th className="p-3">Target Entity</th>
                <th className="p-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="p-3 font-mono text-slate-500 text-[11px]">{log.timestamp}</td>
                  <td className="p-3 font-bold text-slate-900">{log.user}</td>
                  <td className="p-3 font-mono font-semibold text-blue-700">{log.userRole}</td>
                  <td className="p-3 font-mono font-bold text-slate-800">{log.action}</td>
                  <td className="p-3 text-slate-700">{log.target}</td>
                  <td className="p-3 text-slate-500 italic">{log.details || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
