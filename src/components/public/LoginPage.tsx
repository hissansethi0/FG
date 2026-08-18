import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Shield, Lock, Mail, ArrowRight, UserCheck, AlertCircle, ChevronDown, Award } from 'lucide-react';

interface LoginPageProps {
  onSuccessNavigate: (tab: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccessNavigate }) => {
  const { loginWithEmail, loginAsStudent, loginAsDemoAdmin, loginAsDemoTeacher, user } = useAuth();
  const [loginTab, setLoginTab] = useState<'staff' | 'student'>('staff');
  
  // Staff credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Student credentials
  const [studentId, setStudentId] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDemo, setShowDemo] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      await loginWithEmail(email, password);
      const lowerEmail = email.toLowerCase().trim();
      if (lowerEmail.includes('admin') || lowerEmail === 'hissansethi0@gmail.com') {
        onSuccessNavigate('admin-dashboard');
      } else {
        onSuccessNavigate('teacher-dashboard');
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      await loginAsStudent(studentId, studentPassword);
      onSuccessNavigate('student-dashboard');
    } catch (err: any) {
      setErrorMsg(err.message || "Invalid Student ID or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-[#0A0F24] border border-white/12 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 font-black text-xl flex items-center justify-center mx-auto shadow-lg shadow-amber-500/20">
            FG
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">FG Public School</h1>
          <p className="text-xs text-amber-400 font-bold uppercase tracking-wider">
            KHYBER ROAD PESHAWAR CANTT
          </p>
        </div>

        {/* Tab Selector */}
        <div className="grid grid-cols-2 bg-[#080D24] p-1 rounded-2xl border border-white/10">
          <button
            type="button"
            onClick={() => {
              setLoginTab('staff');
              setErrorMsg(null);
            }}
            className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              loginTab === 'staff' 
                ? 'bg-amber-500 text-slate-950 shadow-xs font-black' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Staff Portal
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginTab('student');
              setErrorMsg(null);
            }}
            className={`py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              loginTab === 'student' 
                ? 'bg-amber-500 text-slate-950 shadow-xs font-black' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Student Portal
          </button>
        </div>

        {loginTab === 'staff' && (
          <div className="bg-amber-950/20 border border-amber-900/40 rounded-2xl p-4 text-xs text-amber-300 space-y-2">
            <div className="font-bold flex items-center gap-1.5 text-amber-300">
              <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
              Primary Admin Info
            </div>
            <p className="leading-relaxed text-slate-300 font-normal">
              Authorized staff such as Principal (Hissan Sethi) and Vice Principals log in here to manage student registers, timetables, and teacher allocations.
            </p>
          </div>
        )}

        {loginTab === 'student' && (
          <div className="bg-amber-950/20 border border-amber-900/40 rounded-2xl p-4 text-xs text-amber-300 space-y-2">
            <div className="font-bold flex items-center gap-1.5 text-amber-300">
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
              Student Academic Hub
            </div>
            <p className="leading-relaxed text-slate-300 font-normal">
              Students, please enter your unique <strong>Student ID</strong> and custom password provided by school admin to check your grades, attendance records, and schedule.
            </p>
            <button
              type="button"
              onClick={() => onSuccessNavigate('check-result')}
              className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 transition-colors underline cursor-pointer outline-none"
            >
              Go to Public Results Check Screen <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="bg-rose-950/20 border border-rose-900/50 text-rose-300 p-3 rounded-2xl text-xs flex items-center gap-2 backdrop-blur-md">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {loginTab === 'staff' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Official Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="abc1@gmail.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#080D24] border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#080D24] border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? "Authenticating..." : "Sign In to Staff Portal"} <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleStudentLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Student ID *</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. FGPS-2025-001"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#080D24] border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 font-mono focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all uppercase"
                />
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Login Password *</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={studentPassword}
                  onChange={(e) => setStudentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#080D24] border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? "Authenticating..." : "Sign In to Student Dashboard"} <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
