import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { auth } from '../../lib/firebase';
import { Lock, Mail, ArrowRight, UserCheck, AlertCircle, Award, CheckCircle2, UserPlus, KeyRound, RefreshCw, LogOut } from 'lucide-react';

interface LoginPageProps {
  onSuccessNavigate: (tab: string) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccessNavigate }) => {
  const {
    user,
    loginWithEmail,
    registerWithEmail,
    loginAsStudent,
    sendPasswordReset,
    retrySyncProfile,
    logout,
    accessError,
  } = useAuth();
  const [loginTab, setLoginTab] = useState<'staff' | 'student'>('staff');
  const [authMode, setAuthMode] = useState<'signin' | 'register' | 'reset'>('signin');

  // Staff / Registration credentials
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Student credentials
  const [studentIdentifier, setStudentIdentifier] = useState('');
  const [studentPassword, setStudentPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      await registerWithEmail(fullName, email, password);
      setInfoMsg('Account created! Please verify your email address using the link sent to your inbox.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create account.');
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

        {/* Portal Role Selector */}
        <div className="grid grid-cols-2 bg-[#080D24] p-1 rounded-2xl border border-white/10">
          <button
            type="button"
            onClick={() => {
              setLoginTab('staff');
              setAuthMode('signin');
              resetMessages();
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
              setAuthMode('signin');
              resetMessages();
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
              Sign in with Email &amp; Password using your Principal (<span className="font-mono text-amber-300">hissansethi0@gmail.com</span>) or registered Teacher email. First time logging in? Create your account below using your authorized email.
            </p>
          </div>
        ) : (
          <div className="bg-amber-950/20 border border-amber-900/40 rounded-2xl p-4 text-xs text-amber-300 space-y-2">
            <div className="font-bold flex items-center gap-1.5 text-amber-300">
              <Award className="w-4 h-4 text-amber-400 shrink-0" />
              Student Academic Hub
            </div>
            <p className="leading-relaxed text-slate-300 font-normal">
              Sign in with your registered Student Email &amp; Password to view your private dashboard. First time here? Use <span className="font-bold text-amber-300">Create Account</span> below with the email registered by School Administration, or check exam results publicly without signing in.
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

        {auth.currentUser && auth.currentUser.emailVerified && !user && (
          <div className="bg-amber-950/30 border border-amber-500/40 text-amber-200 p-4 rounded-2xl text-xs space-y-3">
            <div className="font-bold text-amber-300">
              Signed in as <span className="font-mono">{auth.currentUser.email}</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Authentication succeeded, waiting for Firebase Realtime Database connection to open your dashboard.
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
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry Dashboard Login
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl inline-flex items-center gap-1.5 cursor-pointer border border-white/10"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign Out
              </button>
            </div>
          </div>
        )}

        {(errorMsg || accessError) && (
          <div className="bg-rose-950/20 border border-rose-900/50 text-rose-300 p-3 rounded-2xl text-xs flex items-start gap-2 backdrop-blur-md">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg || accessError}</span>
          </div>
        )}

        {infoMsg && (
          <div className="bg-emerald-950/20 border border-emerald-800/50 text-emerald-300 p-3 rounded-2xl text-xs flex items-start gap-2 backdrop-blur-md">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        {authMode === 'register' ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Full Name</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Muhammad Ali"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#080D24] border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                />
                <UserPlus className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Registered Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@domain.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#080D24] border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Create Password (min 6 chars)</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#080D24] border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Confirm Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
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
              {loading ? 'Creating Account...' : 'Create Account & Send Verification'} <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </form>
        ) : authMode === 'reset' ? (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Account Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@domain.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#080D24] border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full shadow-lg shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <KeyRound className="w-4 h-4" />
              {loading ? 'Sending Reset Link...' : 'Send Password Reset Email'}
            </button>
          </form>
        ) : loginTab === 'staff' ? (
          <form onSubmit={handleStaffSignIn} className="space-y-4">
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
              <label className="block text-xs font-bold text-slate-300 mb-1">Student Email or Student ID *</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={studentIdentifier}
                  onChange={(e) => setStudentIdentifier(e.target.value)}
                  placeholder="e.g. ahmad@gmail.com or 950123"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#080D24] border border-white/10 rounded-2xl text-xs text-white placeholder-slate-500 font-mono focus:bg-[#0B1028] focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all"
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

        {/* Secondary Auth Actions */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          {authMode === 'signin' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  resetMessages();
                }}
                className="text-amber-400 hover:text-amber-300 font-bold transition-colors cursor-pointer"
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('reset');
                  resetMessages();
                }}
                className="text-slate-400 hover:text-white font-semibold transition-colors cursor-pointer"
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
              className="text-amber-400 hover:text-amber-300 font-bold transition-colors cursor-pointer mx-auto"
            >
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
