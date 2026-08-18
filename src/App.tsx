import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { HeaderNavbar } from './components/common/HeaderNavbar';
import { Footer } from './components/common/Footer';
import { motion, AnimatePresence } from 'motion/react';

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

// Teacher Components
import { TeacherDashboard } from './components/teacher/TeacherDashboard';

// Student Components
import { StudentDashboard } from './components/student/StudentDashboard';

// Security Test Page
import { SecurityTestPage } from './components/security/SecurityTestPage';

const MainContent: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<string>('home');
  const [selectedSectionParam, setSelectedSectionParam] = useState<string>('6-A');
  const [theme] = useState<'dark'>('dark');

  React.useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  // Auto redirect to appropriate home if logged in, and protect routes if logged out
  React.useEffect(() => {
    if (user) {
      if (activeTab === 'login') {
        if (user.role === 'ADMIN') {
          setActiveTab('admin-dashboard');
        } else if (user.role === 'TEACHER') {
          setActiveTab('teacher-dashboard');
        } else if (user.role === 'STUDENT') {
          setActiveTab('student-dashboard');
        }
      }
    } else {
      const isProtectedRoute = 
        activeTab.startsWith('admin-') || 
        activeTab === 'admin-dashboard' || 
        activeTab === 'teacher-dashboard' ||
        activeTab === 'student-dashboard';
        
      if (isProtectedRoute) {
        setActiveTab('home');
      }
    }
  }, [user, activeTab]);

  const handleNavigateTab = (tab: string, param?: string) => {
    if (param) {
      setSelectedSectionParam(param);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-slate-950 text-slate-100 selection:bg-blue-600 selection:text-white">
      <HeaderNavbar activeTab={activeTab} onNavigate={handleNavigateTab} theme="dark" />

      <main className="flex-grow overflow-hidden">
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
    <AuthProvider>
      <MainContent />
    </AuthProvider>
  );
}

export default App;
