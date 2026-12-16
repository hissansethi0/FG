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
    <div className="space-y-6 text-slate-900">
      {onBack && (
        <button
          onClick={onBack}
          className="group inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#0A5C36] transition-colors bg-white px-3.5 py-2 rounded-lg border border-slate-200 shadow-xs cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5 text-[#0A5C36]" />
          Back to Admin Dashboard
        </button>
      )}

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#0B2E22] text-white p-4 sm:p-6 rounded-2xl border border-[#174A38] shadow-md">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight">Security &amp; Administrative Audit Log</h1>
          <p className="text-xs text-emerald-100 mt-0.5">
            Real-time security trail recording state mutations, role access checks, and teacher activity.
          </p>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1.5 bg-[rgba(212,175,55,0.20)] text-[#F4E19C] rounded-lg font-bold text-xs border border-[rgba(212,175,55,0.35)] shrink-0">
          <ShieldCheck className="w-4 h-4" /> System Guard Active
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-slate-200">
          {logs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 italic">
              No administrative actions logged yet.
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 truncate">{log.user}</span>
                  <span className="font-mono text-[10px] font-bold text-[#0A5C36] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded shrink-0">
                    {log.userRole}
                  </span>
                </div>
                <div className="font-mono font-bold text-slate-800 text-[11px]">{log.action}</div>
                <div className="text-slate-700 text-[11px]">Target: {log.target}</div>
                {log.details && <div className="text-slate-500 italic text-[11px]">{log.details}</div>}
                <div className="font-mono text-[10px] text-slate-400 pt-0.5">{log.timestamp}</div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A5C36] text-white uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3.5">Timestamp</th>
                <th className="p-3.5">User</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Action Performed</th>
                <th className="p-3.5">Target Entity</th>
                <th className="p-3.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="p-3.5 font-mono text-slate-500 text-[11px]">{log.timestamp}</td>
                  <td className="p-3.5 font-bold text-slate-900">{log.user}</td>
                  <td className="p-3.5 font-mono font-semibold text-[#0A5C36]">{log.userRole}</td>
                  <td className="p-3.5 font-mono font-bold text-slate-800">{log.action}</td>
                  <td className="p-3.5 text-slate-700">{log.target}</td>
                  <td className="p-3.5 text-slate-500 italic">{log.details || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
