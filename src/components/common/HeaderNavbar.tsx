import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  GraduationCap, Shield, UserCheck, LogOut, LogIn, Menu, X, Search,
  Award, FileText, Calendar, Bell, ChevronDown, CheckCircle2, AlertTriangle,
  Sun, Moon
} from 'lucide-react';

interface HeaderNavbarProps {
  activeTab: string;
  setActiveTab?: (tab: string) => void;
  onNavigate?: (tab: string, param?: string) => void;
}

export const HeaderNavbar: React.FC<HeaderNavbarProps> = ({ activeTab, setActiveTab, onNavigate }) => {
  const { user, needsEmailVerification, pendingEmail, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = (tab: string, param?: string) => {
    if (onNavigate) {
      onNavigate(tab, param);
    } else if (setActiveTab) {
      setActiveTab(tab);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-slate-950/95 text-white border-slate-800 backdrop-blur-md shadow-md border-b">
      {/* Top Banner with School Name - Highly Responsive */}
      <div className="px-4 py-1.5 text-[10px] sm:text-xs border-b bg-slate-900/90 border-slate-800/80 text-slate-300">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-2 font-medium tracking-wide text-center md:text-left">
            <span className="bg-amber-500 text-slate-950 font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] uppercase tracking-wider shrink-0">Official</span>
            <span className="text-white font-semibold text-[10px] sm:text-xs tracking-wide">
              FG PUBLIC (BOYS) SCHOOL KHYBER ROAD PESHAWAR CANTT.
            </span>
          </div>
          <div className="flex flex-wrap justify-center items-center gap-x-4 gap-y-1 text-slate-400 text-[10px] sm:text-xs">
            <span>UAN: +92 (091) 921-2472</span>
            <span className="hidden sm:inline">•</span>
            <span>Federal Directorate of Education</span>
          </div>
        </div>
      </div>

      {/* Main Nav Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & School Title */}
          <div className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none" onClick={() => navigate('home')}>
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-amber-500 flex items-center justify-center text-slate-950 font-black text-base sm:text-lg shadow-lg ring-2 ring-amber-400 shrink-0">
              FG
            </div>
            <div>
              <h1 className="font-extrabold text-sm sm:text-base leading-tight tracking-tight flex items-center gap-1.5 text-white">
                <span className="truncate max-w-[150px] sm:max-w-none tracking-wide text-white">FG PUBLIC SCHOOL</span>
                <span className="text-[9px] sm:text-xs font-bold px-1.5 py-0.5 rounded-full border bg-amber-500/10 text-amber-300 border-amber-500/30 shrink-0">BOYS</span>
              </h1>
              <p className="text-[9px] sm:text-[11px] font-medium text-slate-300 tracking-wider">Khyber Road Peshawar Cantt</p>
            </div>
          </div>          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1.5">
            <button
              onClick={() => navigate('home')}
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-all ${
                activeTab === 'home'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-bold shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900/80'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => navigate('check-result')}
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-all flex items-center gap-1.5 ${
                activeTab === 'check-result'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-extrabold shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                  : 'text-slate-200 hover:text-white hover:bg-slate-900/80'
              }`}
            >
              <Search className="w-4 h-4 text-slate-950 dark:text-amber-400 stroke-[2.5]" />
              Check Result
            </button>
 
            <button
              onClick={() => navigate('study-notes')}
              className={`px-3.5 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-1 ${
                activeTab === 'study-notes'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                  : 'text-amber-300 hover:text-amber-200 hover:bg-amber-950/30 bg-amber-950/10 border border-amber-900/30'
              }`}
              title="Class notes and textbook keys library"
            >
              <span>Study Notes &amp; Keys 📚</span>
            </button>
 
            <button
              onClick={() => navigate('news')}
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-all ${
                activeTab === 'news'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-bold shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900/80'
              }`}
            >
              News & Notices
            </button>
 
            <button
              onClick={() => navigate('about')}
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-all ${
                activeTab === 'about'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-bold shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900/80'
              }`}
            >
              About School
            </button>
 
            <button
              onClick={() => navigate('contact')}
              className={`px-3.5 py-2 rounded-full text-sm font-semibold transition-all ${
                activeTab === 'contact'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-bold shadow-[0_0_12px_rgba(245,158,11,0.2)]'
                  : 'text-slate-300 hover:text-white hover:bg-slate-900/80'
              }`}
            >
              Contact
            </button>
 
            {/* Prominent Login Button inside Nav Links */}
            {!user && !needsEmailVerification && (
              <button
                onClick={() => navigate('login')}
                className={`ml-2 px-4 py-2 rounded-full text-sm font-bold border transition-all flex items-center gap-1.5 ${
                  activeTab === 'login'
                    ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-amber-500 text-slate-950 border-amber-400 hover:bg-amber-400 shadow-xs'
                }`}
              >
                <LogIn className="w-4 h-4" />
                Staff Portal Login 🔐
              </button>
            )}

            {!user && needsEmailVerification && (
              <button
                onClick={() => navigate('verify-email')}
                className={`ml-2 px-4 py-2 rounded-full text-sm font-bold border transition-all flex items-center gap-1.5 ${
                  activeTab === 'verify-email'
                    ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                }`}
              >
                <Shield className="w-4 h-4" />
                Verify Email
              </button>
            )}

            {/* Portal Tab if Logged In */}
            {user && (
              <button
                onClick={() => navigate(
                  user.role === 'ADMIN' ? 'admin-dashboard' :
                  user.role === 'TEACHER' ? 'teacher-dashboard' :
                  user.role === 'STUDENT' ? 'student-dashboard' :
                  'pending-verification'
                )}
                className={`ml-2 px-4 py-2 rounded-full text-sm font-bold transition-all border flex items-center gap-1.5 ${
                  activeTab.startsWith('admin') || activeTab.startsWith('teacher') || activeTab === 'student-dashboard' || activeTab === 'pending-verification'
                    ? 'bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 border-amber-500 shadow-md shadow-amber-500/20'
                    : 'bg-slate-900 text-slate-200 border-slate-800 hover:bg-slate-800'
                }`}
              >
                <Shield className="w-4 h-4 text-amber-500" />
                {user.role === 'ADMIN' ? 'Admin Portal' : 
                 user.role === 'TEACHER' ? 'Teacher Portal' : 
                 user.role === 'STUDENT' ? 'Student Portal' :
                 'Pending Account'}
              </button>
            )}
          </nav>

          {/* User Auth Controls */}
          <div className="hidden lg:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <div className="text-xs font-bold text-white">{user.name}</div>
                  <div className="text-[10px] text-amber-400 font-semibold">{user.role}</div>
                </div>
                <button
                  onClick={() => { logout(); navigate('home'); }}
                  className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 rounded-full transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : needsEmailVerification ? (
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <div className="text-xs font-bold text-white truncate max-w-[140px]">{pendingEmail || 'Pending User'}</div>
                  <div className="text-[10px] text-amber-400 font-semibold">VERIFY EMAIL</div>
                </div>
                <button
                  onClick={() => { logout(); navigate('home'); }}
                  className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 rounded-full transition-colors"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => navigate('login')}
                className="bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 text-slate-950 text-xs font-bold px-4 py-2 rounded-full transition-all flex items-center gap-1.5 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
              >
                <LogIn className="w-4 h-4" />
                Staff Login
              </button>
            )}
          </div>

          {/* Mobile Menu Button - Highly Responsive */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md focus:outline-none text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b px-4 pt-2 pb-4 space-y-2 shadow-lg bg-slate-950 border-slate-800">
          <button
            onClick={() => { navigate('home'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm transition-colors text-slate-200 hover:bg-slate-900"
          >
            Home
          </button>
          <button
            onClick={() => { navigate('check-result'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors text-amber-400 hover:bg-slate-900"
          >
            <Search className="w-4 h-4 text-amber-400" /> Check Result
          </button>
          <button
            onClick={() => { navigate('study-notes'); setMobileMenuOpen(false); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors ${
              activeTab === 'study-notes'
                ? 'bg-amber-500 text-slate-950 font-extrabold'
                : 'text-amber-400 font-extrabold bg-amber-950/20 hover:bg-amber-900/30'
            }`}
          >
            📚 Study Notes &amp; Key Books
          </button>
          <button
            onClick={() => { navigate('news'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm transition-colors text-slate-200 hover:bg-slate-900"
          >
            News & Notices
          </button>
          <button
            onClick={() => { navigate('about'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm transition-colors text-slate-200 hover:bg-slate-900"
          >
            About School
          </button>
          <button
            onClick={() => { navigate('contact'); setMobileMenuOpen(false); }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm transition-colors text-slate-200 hover:bg-slate-900"
          >
            Contact
          </button>
 
          {user ? (
            <div className="pt-2 border-t flex flex-col gap-2 px-3 border-slate-800">
              <div className="flex justify-between items-center">
                <div>
                  <div className="text-sm font-bold text-white">{user.name}</div>
                  <div className="text-xs text-amber-400 font-mono">{user.role}</div>
                </div>
                <button
                  onClick={() => { logout(); navigate('home'); setMobileMenuOpen(false); }}
                  className="px-3.5 py-1.5 bg-rose-950/40 hover:bg-rose-900/40 text-rose-300 rounded-full text-xs font-semibold transition-colors"
                >
                  Logout
                </button>
              </div>
              <button
                onClick={() => {
                  navigate(
                    user.role === 'ADMIN' ? 'admin-dashboard' :
                    user.role === 'TEACHER' ? 'teacher-dashboard' :
                    user.role === 'STUDENT' ? 'student-dashboard' :
                    'pending-verification'
                  );
                  setMobileMenuOpen(false);
                }}
                className="w-full text-center py-2 bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 font-bold text-xs rounded-xl"
              >
                Go to Dashboard
              </button>
            </div>
          ) : (
            <div className="px-3">
              <button
                onClick={() => { navigate('login'); setMobileMenuOpen(false); }}
                className="w-full text-center bg-gradient-to-r from-amber-400 to-amber-600 text-slate-950 py-2 rounded-full font-bold text-sm shadow-[0_0_12px_rgba(245,158,11,0.2)]"
              >
                Staff Login
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
