import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { HeaderNavbar } from './components/common/HeaderNavbar';
import { Footer } from './components/common/Footer';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldAlert, LogOut, Search, MailCheck, RefreshCw, Send } from 'lucide-react';

// Public Pages
import { HomePage } from './components/public/HomePage';
import { CheckResultPage } from './components/public/CheckResultPage';
import { NewsPage } from './components/public/NewsPage';
import { AboutPage } from './components/public/AboutPage';
import { ContactPage } from './components/public/ContactPage';
import { LoginPage } from './components/public/LoginPage';
import { StudyNotesPage } from './components/public/StudyNotesPage';

// Admin Components
import { AdminDashboard } from './components/admin/AdminDashboard';
import { StudentManagement } from './components/admin/StudentManagement';
import { TeacherManagement } from './components/admin/TeacherManagement';
import { ClassManagement } from './components/admin/ClassManagement';
import { SectionDashboard } from './components/admin/SectionDashboard';
import { TimetableManagement } from './components/admin/TimetableManagement';
import { ResultManagement } from './components/admin/ResultManagement';
import { NewsManagement } from './components/admin/NewsManagement';
import { AuditLogPage } from './components/admin/AuditLogPage';
import { UserAccessManagement } from './components/admin/UserAccessManagement';

// Teacher Components
import { TeacherDashboard } from './components/teacher/TeacherDashboard';

// Student Components
import { StudentDashboard } from './components/student/StudentDashboard';

// Security Test Page
import { SecurityTestPage } from './components/security/SecurityTestPage';

const MainContent: React.FC = () => {
  const {
    user,
    needsEmailVerification,
    pendingEmail,
    resendVerificationEmail,
    refreshVerificationStatus,
    retrySyncProfile,
    accessError,
    setAccessError,
    logout,
  } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('home');
  const [selectedSectionParam, setSelectedSectionParam] = useState<string>('6-A');
  const [verificationNotice, setVerificationNotice] = useState<string | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const [verifyingAction, setVerifyingAction] = useState(false);

  React.useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  React.useEffect(() => {
    if (needsEmailVerification) {
      if (activeTab === 'login' || activeTab.startsWith('admin-') || activeTab === 'teacher-dashboard' || activeTab === 'student-dashboard') {
        setActiveTab('verify-email');
      }
      return;
    }

    if (user) {
      if (activeTab === 'login' || activeTab === 'verify-email') {
        if (user.role === 'ADMIN') {
          setActiveTab('admin-dashboard');
        } else if (user.role === 'TEACHER') {
          setActiveTab('teacher-dashboard');
        } else if (user.role === 'STUDENT') {
          setActiveTab('student-dashboard');
        } else if (user.role === 'PENDING') {
          setActiveTab('pending-verification');
        }
      }
    } else {
      const isProtectedRoute =
        activeTab.startsWith('admin-') ||
        activeTab === 'teacher-dashboard' ||
        activeTab === 'student-dashboard' ||
        activeTab === 'pending-verification' ||
        activeTab === 'verify-email';

      if (isProtectedRoute) {
        setActiveTab('home');
      }
    }
  }, [user, needsEmailVerification, activeTab]);

  const handleNavigateTab = (tab: string, param?: string) => {
    if (param) {
      setSelectedSectionParam(param);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-slate-950 text-slate-100 selection:bg-blue-600 selection:text-white">
      <HeaderNavbar activeTab={activeTab} onNavigate={handleNavigateTab} />

      <main className="flex-grow overflow-hidden">
        {accessError && (
          <div className="max-w-3xl mx-auto px-4 pt-6">
            <div className="bg-rose-950/30 border border-rose-500/40 text-rose-200 rounded-2xl p-4 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-rose-300">Database Connection Notice</div>
                  <p className="leading-relaxed">{accessError}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void retrySyncProfile()}
                  className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl cursor-pointer inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Retry
                </button>
                <button
                  type="button"
                  onClick={() => setAccessError(null)}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <HomePage onNavigate={handleNavigateTab} />
            </motion.div>
          )}

          {activeTab === 'check-result' && (
            <motion.div
              key="check-result"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <CheckResultPage />
            </motion.div>
          )}

          {activeTab === 'news' && (
            <motion.div
              key="news"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <NewsPage />
            </motion.div>
          )}

          {activeTab === 'about' && (
            <motion.div
              key="about"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <AboutPage />
            </motion.div>
          )}

          {activeTab === 'contact' && (
            <motion.div
              key="contact"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <ContactPage />
            </motion.div>
          )}

          {activeTab === 'study-notes' && (
            <motion.div
              key="study-notes"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <StudyNotesPage onBack={() => handleNavigateTab('home')} />
            </motion.div>
          )}

          {activeTab === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <LoginPage onSuccessNavigate={handleNavigateTab} />
            </motion.div>
          )}

          {activeTab === 'verify-email' && needsEmailVerification && (
            <motion.div
              key="verify-email"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-lg mx-auto px-4 py-14"
            >
              <div className="bg-[#0A0F24] border border-amber-500/30 rounded-3xl p-8 text-center space-y-5 shadow-2xl">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
                  <MailCheck className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-black text-white">Verify Your Email Address</h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    A verification link has been sent to{' '}
                    <span className="font-mono text-amber-300 font-bold">{pendingEmail}</span>.
                    Click the verification link in your inbox (or spam folder), then click below to continue.
                  </p>
                </div>

                {verificationNotice && (
                  <div className="bg-emerald-950/20 border border-emerald-800/50 text-emerald-300 p-3 rounded-2xl text-xs">
                    {verificationNotice}
                  </div>
                )}
                {verificationError && (
                  <div className="bg-rose-950/20 border border-rose-900/50 text-rose-300 p-3 rounded-2xl text-xs">
                    {verificationError}
                  </div>
                )}

                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={verifyingAction}
                    onClick={async () => {
                      setVerificationNotice(null);
                      setVerificationError(null);
                      setVerifyingAction(true);
                      try {
                        const verified = await refreshVerificationStatus();
                        if (!verified) {
                          setVerificationError('Your email is not verified yet. Please open the verification link sent to your email and try again.');
                        }
                      } catch (err) {
                        setVerificationError(err instanceof Error ? err.message : 'Verification check failed.');
                      } finally {
                        setVerifyingAction(false);
                      }
                    }}
                    className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-xs rounded-full inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    {verifyingAction ? 'Checking...' : 'I Have Verified — Continue'}
                  </button>
                  <button
                    type="button"
                    disabled={verifyingAction}
                    onClick={async () => {
                      setVerificationNotice(null);
                      setVerificationError(null);
                      setVerifyingAction(true);
                      try {
                        await resendVerificationEmail();
                        setVerificationNotice('Verification email sent! Please check your inbox and spam folder.');
                      } catch (err) {
                        setVerificationError(err instanceof Error ? err.message : 'Could not resend verification email.');
                      } finally {
                        setVerifyingAction(false);
                      }
                    }}
                    className="px-4 py-2.5 bg-[#080D24] hover:bg-slate-800 disabled:opacity-60 text-amber-300 font-bold text-xs rounded-full inline-flex items-center gap-1.5 cursor-pointer border border-amber-500/30"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Resend Email
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVerificationNotice(null);
                      setVerificationError(null);
                      void logout();
                      handleNavigateTab('login');
                    }}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-full inline-flex items-center gap-1.5 cursor-pointer border border-white/10"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'pending-verification' && user && (
            <motion.div
              key="pending-verification"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-lg mx-auto px-4 py-14"
            >
              <div className="bg-[#0A0F24] border border-amber-500/30 rounded-3xl p-8 text-center space-y-5 shadow-2xl">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-black text-white">Account Pending School Verification</h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    You are signed in as <span className="font-mono text-amber-300 font-bold">{user.email}</span>, which is not yet linked to a Faculty Teacher or Student profile in the school registry.
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Please ask the School Administrator (<span className="font-mono text-amber-400">hissansethi0@gmail.com</span>) to add your registered email to your Teacher or Student profile, then sign in again.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleNavigateTab('check-result')}
                    className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                    Public Result Lookup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void logout();
                      handleNavigateTab('home');
                    }}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-full inline-flex items-center gap-1.5 cursor-pointer border border-white/10"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'security-test' && (
            <motion.div
              key="security-test"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <SecurityTestPage />
            </motion.div>
          )}

          {/* ADMIN VIEWS */}
          {activeTab === 'admin-dashboard' && (
            <motion.div
              key="admin-dashboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <AdminDashboard onNavigateTab={handleNavigateTab} />
            </motion.div>
          )}

          {activeTab === 'admin-section-dashboard' && (
            <motion.div
              key="admin-section-dashboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <SectionDashboard
                sectionId={selectedSectionParam}
                onBack={() => handleNavigateTab('admin-dashboard')}
              />
            </motion.div>
          )}

          {activeTab === 'admin-students' && (
            <motion.div
              key="admin-students"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <StudentManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-teachers' && (
            <motion.div
              key="admin-teachers"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <TeacherManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-classes' && (
            <motion.div
              key="admin-classes"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <ClassManagement
                onOpenSection={(secId) => handleNavigateTab('admin-section-dashboard', secId)}
                onBack={() => handleNavigateTab('admin-dashboard')}
              />
            </motion.div>
          )}

          {activeTab === 'admin-timetables' && (
            <motion.div
              key="admin-timetables"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <TimetableManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-results' && (
            <motion.div
              key="admin-results"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <ResultManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-news' && (
            <motion.div
              key="admin-news"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <NewsManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-audit-logs' && (
            <motion.div
              key="admin-audit-logs"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <AuditLogPage onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-users' && (
            <motion.div
              key="admin-users"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <UserAccessManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {/* TEACHER VIEWS */}
          {activeTab === 'teacher-dashboard' && (
            <motion.div
              key="teacher-dashboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <TeacherDashboard />
            </motion.div>
          )}

          {/* STUDENT VIEWS */}
          {activeTab === 'student-dashboard' && (
            <motion.div
              key="student-dashboard"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="max-w-7xl mx-auto px-4 py-8"
            >
              <StudentDashboard />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Footer onNavigate={handleNavigateTab} />
    </div>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MainContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
