import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { FgeiCrestBadge } from './FgeiCrestBadge';
import {
  LogOut, Menu, X, Shield, Phone, Megaphone, ChevronDown
} from 'lucide-react';

interface HeaderNavbarProps {
  activeTab: string;
  setActiveTab?: (tab: string) => void;
  onNavigate?: (tab: string, param?: string) => void;
}

export const HeaderNavbar: React.FC<HeaderNavbarProps> = ({ activeTab, setActiveTab, onNavigate }) => {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = (tab: string, param?: string) => {
    if (onNavigate) {
      onNavigate(tab, param);
    } else if (setActiveTab) {
      setActiveTab(tab);
    }
    setMobileMenuOpen(false);
  };

  const navLinkClass = (isActive: boolean) =>
    `px-3 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer border-b-2 ${
      isActive
        ? 'text-[#0A5C36] border-[#D4AF37] font-bold'
        : 'text-slate-700 border-transparent hover:text-[#0A5C36] hover:border-[rgba(10,92,54,0.42)]'
    }`;

  return (
    <header className="sticky top-0 z-50 bg-white backdrop-blur-md border-b border-slate-200 shadow-xs">
      {/* Top Emerald Announcement Strip */}
      <div className="bg-[#0A5C36] text-white px-4 py-1.5 text-[11px] sm:text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-1.5">
          <div className="flex items-center gap-2 font-medium tracking-wide text-center sm:text-left">
            <Megaphone className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span className="text-emerald-50">
              Federal Government Educational Institutions (C/G) Directorate • Official Academic Portal
            </span>
          </div>
          <div className="flex items-center gap-2 text-emerald-50 font-semibold tabular-nums shrink-0">
            <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>+92 (091) 921-2472</span>
          </div>
        </div>
      </div>

      {/* Main Sticky White Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-[72px] gap-4">
          {/* Circular FGEI Crest + Bold Emerald School Title */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex items-center gap-3 text-left cursor-pointer select-none group focus:outline-none min-w-0"
          >
            <FgeiCrestBadge className="w-10 h-10 sm:w-12 sm:h-12 shrink-0 drop-shadow-xs transition-transform group-hover:scale-[1.03]" />
            <div className="min-w-0">
              <div className="font-display font-extrabold text-sm sm:text-base lg:text-[17px] leading-tight tracking-tight text-[#0A5C36] truncate">
                FG PUBLIC HIGH SCHOOL (BOYS)
              </div>
              <p className="text-[11px] sm:text-xs font-medium text-slate-600 tracking-wide truncate">
                Khyber Road Peshawar Cantt.
              </p>
            </div>
          </button>

          {/* Horizontal Navigation Menu (No Login Button or Form) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            <button
              type="button"
              onClick={() => navigate('home')}
              className={navLinkClass(activeTab === 'home')}
            >
              Home
            </button>

            <button
              type="button"
              onClick={() => navigate('about')}
              className={navLinkClass(activeTab === 'about')}
            >
              About Us
            </button>

            {/* Academics with clean hover submenu for Results & Study Notes */}
            <div className="relative group">
              <button
                type="button"
                onClick={() => navigate('home', 'scroll:academics-section')}
                className={`${navLinkClass(activeTab === 'check-result' || activeTab === 'study-notes' || activeTab === 'verify-challan')} inline-flex items-center gap-1`}
              >
                <span>Academics</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute left-0 top-full pt-1.5 w-56 z-50">
                <div className="bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => navigate('check-result')}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[rgba(10,92,54,0.08)] hover:text-[#0A5C36] transition-colors cursor-pointer"
                  >
                    Check Student Result
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('verify-challan')}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[rgba(10,92,54,0.08)] hover:text-[#0A5C36] transition-colors cursor-pointer"
                  >
                    Verify Fee Challan / Paid Slip
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('study-notes')}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[rgba(10,92,54,0.08)] hover:text-[#0A5C36] transition-colors cursor-pointer"
                  >
                    Study Notes &amp; Key Books
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('home', 'scroll:sections-showcase')}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[rgba(10,92,54,0.08)] hover:text-[#0A5C36] transition-colors cursor-pointer"
                  >
                    11 Class Sections (6-A to 10-B)
                  </button>
                </div>
              </div>
            </div>

            <div className="relative group">
              <button
                type="button"
                onClick={() => navigate('apply-admission')}
                className={`${navLinkClass(activeTab === 'apply-admission')} inline-flex items-center gap-1`}
              >
                <span>Admissions</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              <div className="invisible opacity-0 group-hover:visible group-hover:opacity-100 transition-all duration-150 absolute left-0 top-full pt-1.5 w-60 z-50">
                <div className="bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => navigate('apply-admission')}
                    className="w-full text-left px-4 py-2.5 text-xs font-bold text-[#0A5C36] hover:bg-[rgba(10,92,54,0.08)] transition-colors cursor-pointer"
                  >
                    Apply for Admission (Online)
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('home', 'scroll:admissions-section')}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[rgba(10,92,54,0.08)] hover:text-[#0A5C36] transition-colors cursor-pointer"
                  >
                    Admissions &amp; Campus Overview
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('news')}
              className={navLinkClass(activeTab === 'news')}
            >
              Campus Life
            </button>

            <button
              type="button"
              onClick={() => navigate('home', 'scroll:portals-section')}
              className={navLinkClass(activeTab === 'login')}
            >
              Portals
            </button>

            <button
              type="button"
              onClick={() => navigate('contact')}
              className={navLinkClass(activeTab === 'contact')}
            >
              Contact Us
            </button>

            {/* Compact authenticated session link only when signed in */}
            {user && (
              <div className="flex items-center gap-1.5 pl-3 ml-2 border-l border-slate-200">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      user.role === 'ADMIN'
                        ? 'admin-dashboard'
                        : user.role === 'TEACHER'
                        ? 'teacher-dashboard'
                        : user.role === 'STUDENT'
                        ? 'student-dashboard'
                        : 'pending-verification'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0A5C36] hover:bg-[#074227] text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>
                    {user.role === 'ADMIN'
                      ? 'Admin Panel'
                      : user.role === 'TEACHER'
                      ? 'Teacher Panel'
                      : user.role === 'STUDENT'
                      ? 'Student Panel'
                      : 'Account'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void logout();
                    navigate('home');
                  }}
                  className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </nav>

          {/* Mobile Hamburger Trigger */}
          <div className="lg:hidden flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-slate-700 hover:text-[#0A5C36] hover:bg-slate-100 focus:outline-none cursor-pointer"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 pt-3 pb-5 space-y-1.5 shadow-lg">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-800 hover:bg-emerald-50 hover:text-[#0A5C36] cursor-pointer"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => navigate('about')}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-800 hover:bg-emerald-50 hover:text-[#0A5C36] cursor-pointer"
          >
            About Us
          </button>
          <button
            type="button"
            onClick={() => navigate('check-result')}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-[#0A5C36] hover:bg-emerald-50 cursor-pointer"
          >
            Academics — Check Student Result
          </button>
          <button
            type="button"
            onClick={() => navigate('verify-challan')}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-800 hover:bg-emerald-50 hover:text-[#0A5C36] cursor-pointer"
          >
            Academics — Verify Fee Challan / Paid Slip
          </button>
          <button
            type="button"
            onClick={() => navigate('study-notes')}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-800 hover:bg-emerald-50 hover:text-[#0A5C36] cursor-pointer"
          >
            Academics — Study Notes &amp; Key Books
          </button>
          <button
            type="button"
            onClick={() => navigate('apply-admission')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold text-[#0A5C36] bg-emerald-50 hover:bg-emerald-50 cursor-pointer"
          >
            Admissions — Apply Online (New Students)
          </button>
          <button
            type="button"
            onClick={() => navigate('home', 'scroll:admissions-section')}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-800 hover:bg-emerald-50 hover:text-[#0A5C36] cursor-pointer"
          >
            Admissions &amp; Campus Heritage
          </button>
          <button
            type="button"
            onClick={() => navigate('news')}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-800 hover:bg-emerald-50 hover:text-[#0A5C36] cursor-pointer"
          >
            Campus Life
          </button>
          <button
            type="button"
            onClick={() => navigate('home', 'scroll:portals-section')}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-800 hover:bg-emerald-50 hover:text-[#0A5C36] cursor-pointer"
          >
            Portals
          </button>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold text-slate-800 hover:bg-emerald-50 hover:text-[#0A5C36] cursor-pointer"
          >
            Contact Us
          </button>

          {user && (
            <div className="pt-3 mt-2 border-t border-slate-200 flex flex-col gap-2 px-1">
              <div className="flex justify-between items-center px-2">
                <div>
                  <div className="text-sm font-bold text-slate-900">{user.name}</div>
                  <div className="text-xs text-[#0A5C36] font-mono font-semibold">{user.role}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void logout();
                    navigate('home');
                  }}
                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  navigate(
                    user.role === 'ADMIN'
                      ? 'admin-dashboard'
                      : user.role === 'TEACHER'
                      ? 'teacher-dashboard'
                      : user.role === 'STUDENT'
                      ? 'student-dashboard'
                      : 'pending-verification'
                  )
                }
                className="w-full text-center py-2.5 bg-[#0A5C36] text-white font-bold text-xs rounded-lg cursor-pointer"
              >
                Open Dashboard
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
