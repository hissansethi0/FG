import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { HeaderNavbar } from './components/common/HeaderNavbar';
import { Footer } from './components/common/Footer';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { ShieldAlert, LogOut, Search, RefreshCw } from 'lucide-react';

// Public Pages
import { HomePage } from './components/public/HomePage';
import { CheckResultPage } from './components/public/CheckResultPage';
import { NewsPage } from './components/public/NewsPage';
import { AboutPage } from './components/public/AboutPage';
import { ContactPage } from './components/public/ContactPage';
import { LoginPage } from './components/public/LoginPage';
import { StudyNotesPage } from './components/public/StudyNotesPage';
import { AdmissionApplyPage } from './components/public/AdmissionApplyPage';
import { CheckChallanPage } from './components/public/CheckChallanPage';
import {
  parseChallanFromQrSearch,
  extractChallanCodeFromSearch,
} from './components/common/OriginalFeeChallan';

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
import { AdmissionsManagement } from './components/admin/AdmissionsManagement';
import { TeacherAttendanceManagement } from './components/admin/TeacherAttendanceManagement';
import { TeacherArrangementsManagement } from './components/admin/TeacherArrangementsManagement';
import { FeeManagement } from './components/admin/FeeManagement';
import { SchoolPhotosManagement } from './components/admin/SchoolPhotosManagement';

// Teacher Components
import { TeacherDashboard } from './components/teacher/TeacherDashboard';

// Student Components
import { StudentDashboard } from './components/student/StudentDashboard';

// Security Test Page
import { SecurityTestPage } from './components/security/SecurityTestPage';

const MainContent: React.FC = () => {
  const {
    user,
    retrySyncProfile,
    accessError,
    setAccessError,
    logout,
  } = useAuth();
  const initialQrState = React.useMemo(() => {
    if (typeof window === 'undefined') return { code: '', fallback: null };
    const search = window.location.search;
    const code = extractChallanCodeFromSearch(search);
    const fallback = code ? parseChallanFromQrSearch(search) : null;
    return { code, fallback };
  }, []);

  const [activeTab, setActiveTab] = useState<string>(initialQrState.code ? 'verify-challan' : 'home');
  const [selectedSectionParam, setSelectedSectionParam] = useState<string>('6-A');
  const [verifyChallanParam, setVerifyChallanParam] = useState<string>(initialQrState.code);
  const [verifyFallbackChallan, setVerifyFallbackChallan] = useState(initialQrState.fallback);
  const [portalIntent, setPortalIntent] = useState<'staff' | 'student'>('staff');

  React.useEffect(() => {
    document.documentElement.classList.remove('dark');
    if (typeof window !== 'undefined' && initialQrState.code && window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [initialQrState.code]);

  React.useEffect(() => {
    if (user) {
      if (activeTab === 'login') {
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
        activeTab === 'pending-verification';

      if (isProtectedRoute) {
        setActiveTab('home');
      }
    }
  }, [user, activeTab]);

  const handleNavigateTab = (tab: string, param?: string) => {
    if (param && param.startsWith('scroll:')) {
      const targetId = param.replace('scroll:', '');
      setActiveTab(tab);
      setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
      return;
    }

    if (tab === 'login' && (param === 'student' || param === 'staff')) {
      setPortalIntent(param);
    } else if (param && !param.startsWith('scroll:')) {
      setSelectedSectionParam(param);
    }

    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-[#F6F8F7] text-slate-900 selection:bg-[#0A5C36] selection:text-white">
      <HeaderNavbar activeTab={activeTab} onNavigate={handleNavigateTab} />

      <main className="flex-grow overflow-x-clip">
        {accessError && (
          <div className="max-w-3xl mx-auto px-4 pt-6">
            <div className="bg-rose-50 border border-rose-200 text-rose-900 rounded-xl p-4 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-bold text-rose-900">Database Connection Notice</div>
                  <p className="leading-relaxed text-rose-700">{accessError}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void retrySyncProfile()}
                  className="px-3.5 py-1.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold rounded-lg cursor-pointer inline-flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Retry
                </button>
                <button
                  type="button"
                  onClick={() => setAccessError(null)}
                  className="px-3 py-1.5 bg-white border border-rose-200 hover:bg-rose-100 text-rose-800 font-bold rounded-lg cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}
        <AnimatePresence mode="wait" initial={false}>
          {activeTab === 'home' && (
            <motion.div
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <HomePage onNavigate={handleNavigateTab} />
            </motion.div>
          )}

          {activeTab === 'check-result' && (
            <motion.div
              key="check-result"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <CheckResultPage />
            </motion.div>
          )}

          {activeTab === 'verify-challan' && (
            <motion.div
              key="verify-challan"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <CheckChallanPage
                initialChallanNumber={verifyChallanParam}
                fallbackChallan={verifyFallbackChallan}
                onBack={() => {
                  setVerifyChallanParam('');
                  setVerifyFallbackChallan(null);
                  if (typeof window !== 'undefined' && window.location.search) {
                    const cleanUrl = window.location.pathname;
                    window.history.replaceState({}, '', cleanUrl);
                  }
                  handleNavigateTab('home');
                }}
                onNavigateLogin={() => handleNavigateTab('login')}
              />
            </motion.div>
          )}

          {activeTab === 'news' && (
            <motion.div
              key="news"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <NewsPage />
            </motion.div>
          )}

          {activeTab === 'about' && (
            <motion.div
              key="about"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <AboutPage />
            </motion.div>
          )}

          {activeTab === 'contact' && (
            <motion.div
              key="contact"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <ContactPage />
            </motion.div>
          )}

          {activeTab === 'study-notes' && (
            <motion.div
              key="study-notes"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <StudyNotesPage onBack={() => handleNavigateTab('home')} />
            </motion.div>
          )}

          {activeTab === 'apply-admission' && (
            <motion.div
              key="apply-admission"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <AdmissionApplyPage onBack={() => handleNavigateTab('home')} onNavigate={handleNavigateTab} />
            </motion.div>
          )}

          {activeTab === 'login' && (
            <motion.div
              key="login"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <LoginPage onSuccessNavigate={handleNavigateTab} initialTab={portalIntent} />
            </motion.div>
          )}

          {activeTab === 'pending-verification' && user && (
            <motion.div
              key="pending-verification"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-lg mx-auto px-4 py-14"
            >
              <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center space-y-5 shadow-lg">
                <div className="w-14 h-14 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-extrabold text-slate-900">Account Pending School Verification</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    You are signed in as <span className="font-mono text-[#0A5C36] font-bold">{user.email}</span>, which is not yet linked to a Faculty Teacher or Student profile in the school registry.
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Please ask the School Administrator (<span className="font-mono text-[#0A5C36] font-semibold">hissansethi0@gmail.com</span>) to assign your portal role, then sign in again.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleNavigateTab('check-result')}
                    className="px-4 py-2.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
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
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer border border-slate-200"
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
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <SecurityTestPage />
            </motion.div>
          )}

          {/* ADMIN VIEWS */}
          {activeTab === 'admin-dashboard' && (
            <motion.div
              key="admin-dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <AdminDashboard onNavigateTab={handleNavigateTab} />
            </motion.div>
          )}

          {activeTab === 'admin-section-dashboard' && (
            <motion.div
              key="admin-section-dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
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
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <StudentManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-teachers' && (
            <motion.div
              key="admin-teachers"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <TeacherManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-classes' && (
            <motion.div
              key="admin-classes"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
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
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <TimetableManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-results' && (
            <motion.div
              key="admin-results"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <ResultManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-news' && (
            <motion.div
              key="admin-news"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <NewsManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-audit-logs' && (
            <motion.div
              key="admin-audit-logs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <AuditLogPage onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-users' && (
            <motion.div
              key="admin-users"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <UserAccessManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-admissions' && (
            <motion.div
              key="admin-admissions"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <AdmissionsManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-teacher-attendance' && (
            <motion.div
              key="admin-teacher-attendance"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <TeacherAttendanceManagement
                onBack={() => handleNavigateTab('admin-dashboard')}
                onOpenArrangements={() => handleNavigateTab('admin-teacher-arrangements')}
              />
            </motion.div>
          )}

          {activeTab === 'admin-teacher-arrangements' && (
            <motion.div
              key="admin-teacher-arrangements"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <TeacherArrangementsManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-fees' && (
            <motion.div
              key="admin-fees"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <FeeManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {activeTab === 'admin-photos' && (
            <motion.div
              key="admin-photos"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <SchoolPhotosManagement onBack={() => handleNavigateTab('admin-dashboard')} />
            </motion.div>
          )}

          {/* TEACHER VIEWS */}
          {activeTab === 'teacher-dashboard' && (
            <motion.div
              key="teacher-dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
            >
              <TeacherDashboard />
            </motion.div>
          )}

          {/* STUDENT VIEWS */}
          {activeTab === 'student-dashboard' && (
            <motion.div
              key="student-dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8"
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
        <MotionConfig reducedMotion="user">
          <MainContent />
        </MotionConfig>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
