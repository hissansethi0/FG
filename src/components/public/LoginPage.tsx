import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { auth } from '../../lib/firebase';
import { FgeiCrestBadge } from '../common/FgeiCrestBadge';
import {
  Lock, Mail, ArrowRight, UserCheck, AlertCircle, Award, CheckCircle2,
  KeyRound, RefreshCw, LogOut, ShieldAlert
} from 'lucide-react';

interface LoginPageProps {
  onSuccessNavigate: (tab: string) => void;
  initialTab?: 'staff' | 'student';
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccessNavigate, initialTab = 'staff' }) => {
  const {
    user,
    loginWithEmail,
    loginAsStudent,
    sendPasswordReset,
    retrySyncProfile,
    logout,
    accessError,
  } = useAuth();
  const [loginTab, setLoginTab] = useState<'staff' | 'student'>(initialTab);
  const [authMode, setAuthMode] = useState<'signin' | 'reset'>('signin');

  // Staff / Reset credentials
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Student credentials
  const [studentIdentifier, setStudentIdentifier] = useState('');
  const [studentPassword, setStudentPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoginTab(initialTab);
  }, [initialTab]);

  const resetMessages = () => {
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleStaffSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await loginWithEmail(email, password);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await sendPasswordReset(email);
      setInfoMsg(`Password reset instructions have been sent to ${email.trim().toLowerCase()}. Check your inbox and spam folder.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setLoading(true);
    try {
      await loginAsStudent(studentIdentifier, studentPassword);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid Student email/ID or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xl  space-y-6">
        <div className="text-center space-y-2">
          <FgeiCrestBadge className="w-14 h-14 mx-auto" />
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0A5C36] tracking-tight">
            FG Public High School (Boys)
          </h1>
          <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
            Khyber Road Peshawar Cantt • Portal Access
          </p>
        </div>

        {/* Portal Role Selector */}
        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => {
              setLoginTab('staff');
              setAuthMode('signin');
              resetMessages();
            }}
            className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              loginTab === 'staff'
                ? 'bg-[#0A5C36] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Staff &amp; Admin Portal
          </button>
          <button
            type="button"
            onClick={() => {
              setLoginTab('student');
              setAuthMode('signin');
              resetMessages();
            }}
            className={`py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              loginTab === 'student'
                ? 'bg-[#0A5C36] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Student Portal
          </button>
        </div>

        {loginTab === 'staff' ? (
          <div className="bg-[rgba(10,92,54,0.06)] border border-[rgba(10,92,54,0.22)] rounded-xl p-4 text-xs space-y-1.5">
            <div className="font-bold flex items-center gap-1.5 text-[#0A5C36]">
              <UserCheck className="w-4 h-4 shrink-0" />
              Admin &amp; Faculty Sign-In
            </div>
            <p className="leading-relaxed text-slate-600 font-normal">
              Sign in with the Email &amp; Password issued for your Principal (<span className="font-mono text-[#0A5C36] font-semibold">hissansethi0@gmail.com</span>) or Teacher account. Only the School Administrator can create accounts and grant access.
            </p>
          </div>
        ) : (
          <div className="bg-[rgba(10,92,54,0.06)] border border-[rgba(10,92,54,0.22)] rounded-xl p-4 text-xs space-y-2">
            <div className="font-bold flex items-center gap-1.5 text-[#0A5C36]">
              <Award className="w-4 h-4 shrink-0" />
              Student Academic Hub
            </div>
            <p className="leading-relaxed text-slate-600 font-normal">
              Sign in using the Student Email/ID and Password provisioned by the School Administrator, or look up results publicly without signing in. New applicants cannot self-create accounts and must submit an admission application first.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSuccessNavigate('apply-admission')}
                className="px-3.5 py-2 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-extrabold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                New student? Apply for Admission <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSuccessNavigate('check-result')}
                className="text-xs font-bold text-[#0A5C36] hover:underline flex items-center gap-1 cursor-pointer outline-none"
              >
                Public Results Lookup <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {auth.currentUser && !user && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 p-4 rounded-xl text-xs space-y-3">
            <div className="font-bold text-amber-900">
              Signed in as <span className="font-mono">{auth.currentUser.email}</span>
            </div>
            <p className="text-amber-800 leading-relaxed">
              Authentication succeeded, waiting for Firebase Realtime Database access verification to open your dashboard.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={async () => {
                  resetMessages();
                  setLoading(true);
                  try {
                    await retrySyncProfile();
                  } finally {
                    setLoading(false);
                  }
                }}
                className="px-3.5 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry Dashboard Login
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-800 font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer border border-slate-200"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          </div>
        )}

        {(errorMsg || accessError) && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3 rounded-xl text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg || accessError}</span>
          </div>
        )}

        {infoMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {authMode === 'reset' ? (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Account Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@domain.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[rgba(10,92,54,0.20)] focus:border-[#0A5C36] transition-all"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <KeyRound className="w-4 h-4" />
              {loading ? 'Sending Reset Link...' : 'Send Password Reset Email'}
            </button>
          </form>
        ) : loginTab === 'staff' ? (
          <form onSubmit={handleStaffSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Official Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teacher@fgps.edu.pk"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[rgba(10,92,54,0.20)] focus:border-[#0A5C36] transition-all"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[rgba(10,92,54,0.20)] focus:border-[#0A5C36] transition-all"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Authenticating...' : 'Sign In with Email & Password'} <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleStudentLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Student Email or Student ID *</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={studentIdentifier}
                  onChange={(e) => setStudentIdentifier(e.target.value)}
                  placeholder="e.g. ahmad@gmail.com or 950123"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-[rgba(10,92,54,0.20)] focus:border-[#0A5C36] transition-all"
                />
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Login Password *</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={studentPassword}
                  onChange={(e) => setStudentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[rgba(10,92,54,0.20)] focus:border-[#0A5C36] transition-all"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Authenticating...' : 'Sign In to Student Dashboard'} <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>
        )}

        {/* Secondary Auth Actions */}
        <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          {authMode === 'signin' ? (
            <>
              <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5 text-[#0A5C36] shrink-0" />
                Admin-provisioned accounts only
              </span>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('reset');
                  resetMessages();
                }}
                className="text-[#0A5C36] hover:underline font-semibold transition-colors cursor-pointer"
              >
                Forgot Password?
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthMode('signin');
                resetMessages();
              }}
              className="text-[#0A5C36] hover:underline font-bold transition-colors cursor-pointer mx-auto"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
