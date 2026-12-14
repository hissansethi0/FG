import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Lock, Mail, ArrowRight, UserCheck, AlertCircle, Award, Chrome } from 'lucide-react';

interface LoginPageProps {
  onSuccessNavigate: (tab: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccessNavigate }) => {
  const { loginWithGoogle, loginWithEmail, loginAsStudent } = useAuth();
  const [loginTab, setLoginTab] = useState<'staff' | 'student'>('staff');

  // Staff email/password credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Student ID/password credentials
  const [studentId, setStudentId] = useState('');
  const [studentPassword, setStudentPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const navigateForRole = (role?: string) => {
    if (role === 'ADMIN') onSuccessNavigate('admin-dashboard');
    else if (role === 'TEACHER') onSuccessNavigate('teacher-dashboard');
    else if (role === 'STUDENT') onSuccessNavigate('student-dashboard');
    else if (role === 'PENDING') onSuccessNavigate('pending-verification');
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const profile = await loginWithGoogle();
      navigateForRole(profile?.role);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      await loginWithEmail(email, password);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid credentials.');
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
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid Student ID or password.');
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

        {loginTab === 'staff' ? (
          <div className="bg-amber-950/20 border border-amber-900/40 rounded-2xl p-4 text-xs text-amber-300 space-y-2">
            <div className="font-bold flex items-center gap-1.5 text-amber-300">
              <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
              Admin &amp; Faculty Sign-In
            </div>
            <p className="leading-relaxed text-slate-300 font-normal">
              Sign in with Google using your authorized Principal (<span className="font-mono text-amber-300">hissansethi0@gmail.com</span>) or registered Teacher email to manage students, classes, attendance, and grades.
            </p>
          </div>
        ) : (
          <div className="bg-amber-950/20 border border-amber-900/40 rounded-2xl p-4 text-xs text-amber-300 space-y-2">
            <div className="font-bold flex items-center gap-1.5 text-amber-300">
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
              Student Academic Hub
            </div>
            <p className="leading-relaxed text-slate-300 font-normal">
              Students whose Google email is registered by School Administration can sign in with Google below, or check results publicly without signing in.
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
          <div className="bg-rose-950/20 border border-rose-900/50 text-rose-300 p-3 rounded-2xl text-xs flex items-start gap-2 backdrop-blur-md">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Primary Google Sign-In CTA */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full py-3.5 bg-white hover:bg-slate-100 text-slate-950 font-black text-xs rounded-full shadow-lg transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
        >
          <Chrome className="w-4 h-4 text-amber-600" />
          {loading ? 'Connecting to Google...' : 'Continue with Google'}
        </button>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-white/10 w-full"></div>
          <span className="bg-[#0A0F24] px-3 text-[10px] uppercase tracking-wider font-bold text-slate-400 whitespace-nowrap">
            Or Password Credentials
          </span>
          <div className="border-t border-white/10 w-full"></div>
        </div>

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
                  placeholder="teacher@fgps.edu.pk"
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
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Authenticating...' : 'Sign In with Email & Password'} <ArrowRight className="w-4 h-4 stroke-[2.5]" />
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
                  placeholder="e.g. 950123"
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
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Authenticating...' : 'Sign In to Student Dashboard'} <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
