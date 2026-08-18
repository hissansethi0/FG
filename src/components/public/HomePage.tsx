import React, { useState, useEffect } from 'react';
import { store } from '../../lib/store';
import { Announcement, ClassSection } from '../../types';
import { useAuth } from '../../context/AuthContext';
import {
  Search, Award, BookOpen, Users, ShieldCheck, ArrowRight,
  Bell, CheckCircle2, ChevronRight, School, Sparkles, MapPin, Calendar,
  Shield, UserCheck, Lock
} from 'lucide-react';

interface HomePageProps {
  onNavigate: (tab: string, param?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { loginAsDemoAdmin, loginAsDemoTeacher, loginWithEmail } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [classes, setClasses] = useState<ClassSection[]>([]);

  useEffect(() => {
    setAnnouncements(store.getAnnouncements(true).slice(0, 3));
    setClasses(store.getClassSections());
    return store.subscribe(() => {
      setAnnouncements(store.getAnnouncements(true).slice(0, 3));
      setClasses(store.getClassSections());
    });
  }, []);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-[#050817] via-[#080D24] to-[#0B1028] text-white overflow-hidden pt-12 pb-20 px-4 sm:px-6 lg:px-8 border-b border-white/10 shadow-xl">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#FFD21F_1px,transparent_1px)] [background-size:16px_16px]"></div>
        
        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/20 text-amber-300 text-xs font-semibold uppercase tracking-wider backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              Federal Directorate of Education Peshawar
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight text-white">
              Empowering Better Education Through <span className="bg-clip-text text-transparent bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400">Smart School Management</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed font-normal max-w-2xl">
              Welcome to the official management portal of <strong className="text-white">FG PUBLIC (BOYS) SCHOOL KHYBER ROAD PESHAWAR CANTT</strong>. Fostering academic rigor, military discipline, and digital transparency.
            </p>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => onNavigate('check-result')}
                className="px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm rounded-full shadow-lg shadow-amber-500/20 hover:shadow-amber-500/35 transition-all flex items-center gap-2"
              >
                <Search className="w-4 h-4 text-slate-950 stroke-[3]" />
                Check Student Result
              </button>

              <button
                onClick={() => onNavigate('news')}
                className="px-6 py-3.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm rounded-full border border-white/20 backdrop-blur-md transition-all flex items-center gap-2"
              >
                <Bell className="w-4 h-4 text-amber-400" />
                School News & Notices
              </button>

              <button
                onClick={() => onNavigate('login')}
                className="px-6 py-3.5 bg-amber-950/20 hover:bg-amber-950/40 text-amber-300 font-semibold text-sm rounded-full border border-amber-500/30 backdrop-blur-md transition-all flex items-center gap-2"
              >
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                Staff / Student Portal
              </button>
            </div>

            {/* Badges */}
            <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-4 text-xs text-slate-300">
              <div>
                <span className="block font-bold text-white text-base">10 Sections</span>
                Class 6-A to 10-B
              </div>
              <div>
                <span className="block font-bold text-white text-base">100% Secure</span>
                Server-side RBAC rules
              </div>
              <div>
                <span className="block font-bold text-white text-base">Instant Results</span>
                Student ID Verification
              </div>
            </div>
          </div>

          {/* Hero Card Visual */}
          <div className="lg:col-span-5 bg-[#0A0F24] border border-white/12 rounded-2xl p-6 shadow-2xl backdrop-blur-2xl relative">
            <div className="absolute -top-3 -right-3 bg-amber-500 text-slate-950 text-[10px] font-black uppercase px-3 py-1 rounded-full shadow-md">
              Federal Board Affiliated
            </div>

            <div className="flex items-center gap-4 pb-4 border-b border-white/10">
              <div className="w-14 h-14 rounded-2xl bg-amber-500 flex items-center justify-center text-slate-950 font-black text-2xl shadow-lg ring-2 ring-amber-400 shrink-0">
                FG
              </div>
              <div>
                <h2 className="font-bold text-white text-sm">FG PUBLIC (BOYS) SCHOOL</h2>
                <p className="text-xs text-slate-400">Khyber Road Peshawar Cantt</p>
                <span className="text-[10px] text-amber-400 font-mono mt-0.5 block">Status: Active Academic Session 2025-2026</span>
              </div>
            </div>

            <div className="py-4 space-y-3">
              <div className="bg-white/5 p-3.5 rounded-xl border border-white/10 backdrop-blur-md flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-300">Unique Result Lookup</div>
                  <div className="text-sm font-bold text-white">Enter Student ID e.g. 950123</div>
                </div>
                <button
                  onClick={() => onNavigate('check-result')}
                  className="p-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-full transition-all text-xs font-bold px-4 shadow-[0_0_10px_rgba(245,158,11,0.15)]"
                >
                  Verify
                </button>
              </div>

              <div className="bg-white/5 p-3.5 rounded-xl border border-white/10 backdrop-blur-md">
                <div className="text-xs text-slate-300 mb-1">Class Section Dashboards</div>
                <div className="text-xs text-amber-400 font-mono font-medium">
                  6-A • 6-B • 7-A • 7-B • 8-A • 8-B • 9-A • 9-B • 10-A • 10-B
                </div>
              </div>
            </div>

            <div className="bg-amber-950/10 border border-amber-900/30 rounded-xl p-3 text-xs text-amber-300 flex items-center gap-2 backdrop-blur-md">
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Strict teacher isolation: Teachers only access assigned sections.</span>
            </div>
          </div>
        </div>
      </section>

      {/* 🔐 Direct Portal Entry Point for Admins and Teachers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#0A0F24] border border-white/12 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
          <div className="border-b border-white/10 pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">Administrative Access Hub</span>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-1">
              🔐 Teachers &amp; Administrators Control Panels
            </h2>
            <p className="text-slate-300 text-xs mt-1 leading-relaxed">
              FG Public School Peshawar enforces strict Role-Based Access Control (RBAC). Below are the dedicated evaluator portals. **Administrators have exclusive authority to add student profiles, upload photos, and assign faculty.**
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Admin Card */}
            <div className="bg-[#080D24] text-white rounded-2xl p-5 shadow-lg border border-white/10 flex flex-col justify-between space-y-4 hover:border-amber-500/30 transition-all">
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center">
                    <Shield className="w-5 h-5" />
                  </div>
                  <span className="text-[9px] font-bold bg-amber-500 text-slate-950 px-2.5 py-0.5 rounded-full uppercase">
                    Admin Portal
                  </span>
                </div>
                <h3 className="font-extrabold text-white text-base">Principal / Admin</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Principal administrative terminal linked to <span className="font-mono text-amber-400 font-bold">hissansethi0@gmail.com</span>. Access student enrollments, teacher files, results matrix, and security audit logs.
                </p>
              </div>
              <button
                onClick={() => onNavigate('login')}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full transition-all flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20"
              >
                Access Admin Portal <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>

            {/* Teacher Ali Card */}
            <div className="bg-[#080D24] text-white rounded-2xl p-5 shadow-lg border border-white/10 flex flex-col justify-between space-y-4 hover:border-amber-500/30 transition-all">
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center">
                    <UserCheck className="w-5 h-5 text-amber-400" />
                  </div>
                  <span className="text-[9px] font-bold bg-amber-950/40 text-amber-300 px-2.5 py-0.5 rounded-full uppercase border border-amber-900/40">
                    Faculty Access
                  </span>
                </div>
                <h3 className="font-extrabold text-white text-base">Sir Muhammad Ali (Math)</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Enforces strict data isolation. This teacher account can only manage exams, enter results, and submit remarks for Class **6-A, 6-B, and 7-A**.
                </p>
              </div>
              <button
                onClick={() => onNavigate('login')}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full transition-all flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20"
              >
                Access Math Faculty <ArrowRight className="w-4 h-4 text-slate-950 stroke-[2.5]" />
              </button>
            </div>

            {/* Teacher Shahzad Card */}
            <div className="bg-[#080D24] text-white rounded-2xl p-5 shadow-lg border border-white/10 flex flex-col justify-between space-y-4 hover:border-amber-500/30 transition-all">
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center">
                    <UserCheck className="w-5 h-5 text-amber-400" />
                  </div>
                  <span className="text-[9px] font-bold bg-amber-950/40 text-amber-300 px-2.5 py-0.5 rounded-full uppercase border border-amber-900/40">
                    Faculty Access
                  </span>
                </div>
                <h3 className="font-extrabold text-white text-base">Sir Shahzad Khattak (Science)</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Restricted view: Can only add timetable details and input science/general subjects remarks and term marks for Classes **9-A, 9-B, and 10-A**.
                </p>
              </div>
              <button
                onClick={() => onNavigate('login')}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-full transition-all flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20"
              >
                Access Science Faculty <ArrowRight className="w-4 h-4 text-slate-950 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 10 Class Sections Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-8">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400">Academic Structure</div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              10 Class Section Dashboards (6-A to 10-B)
            </h2>
            <p className="text-slate-300 text-sm mt-1">
              Every section maintains a dedicated academic, result, and timetable dashboard.
            </p>
          </div>
          <button
            onClick={() => onNavigate('login')}
            className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1 bg-[#0A0F24] px-4 py-2 rounded-full border border-white/10 shadow-sm"
          >
            Access Section Dashboards <ChevronRight className="w-4 h-4 text-amber-400" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {classes.map((sec) => (
            <div
              key={sec.id}
              onClick={() => onNavigate('login')}
              className="bg-[#0A0F24] border border-white/10 hover:border-amber-500/45 rounded-2xl p-4 transition-all hover:shadow-lg hover:-translate-y-0.5 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-300 font-bold text-xs flex items-center justify-center mb-3 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors shadow-sm">
                {sec.id}
              </div>
              <h3 className="font-bold text-white text-sm group-hover:text-amber-400">
                {sec.className} - Section {sec.section}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1 truncate">{sec.classTeacherName || 'Unassigned'}</p>
              <span className="inline-block mt-3 text-[10px] font-semibold text-amber-400 group-hover:underline">
                View Dashboard →
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* About School Summary */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 bg-[#0A0F24] p-8 sm:p-12 rounded-3xl border border-white/10 shadow-lg text-center flex flex-col items-center">
        <div className="space-y-4 max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-400">History &amp; Excellence</span>
          <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
            A Legacy of Discipline &amp; Academic Superiority
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed font-normal">
            Situated on Khyber Road, Peshawar Cantt, FG Public (Boys) School operates under the Federal Directorate of Education, Islamabad. We nurture young men into ethical leaders, innovative thinkers, and patriotic citizens through rigorous academics, modern sports facilities, and comprehensive character building.
          </p>
          <div className="flex flex-wrap justify-center gap-4 text-xs font-medium text-slate-300 pt-2">
            <span className="flex items-center gap-1.5 bg-[#080D24] px-3 py-1.5 rounded-full border border-white/10">
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              FBISE Affiliated
            </span>
            <span className="flex items-center gap-1.5 bg-[#080D24] px-3 py-1.5 rounded-full border border-white/10">
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              Modern Science Labs
            </span>
            <span className="flex items-center gap-1.5 bg-[#080D24] px-3 py-1.5 rounded-full border border-white/10">
              <CheckCircle2 className="w-4 h-4 text-amber-400" />
              Automated Portals
            </span>
          </div>
          <div className="pt-4">
            <button
              onClick={() => onNavigate('about')}
              className="text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 px-6 py-3 rounded-full transition-all shadow-md shadow-amber-500/20"
            >
              Read Full School History
            </button>
          </div>
        </div>
      </section>

      {/* Study Notes & Key Books Library Promotion Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-[#050817] via-[#080D24] to-[#0A0F24] rounded-3xl p-6 sm:p-10 shadow-xl border border-white/10 relative overflow-hidden text-white">
          <div className="absolute top-0 right-0 w-72 h-72 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="space-y-3 text-center lg:text-left max-w-3xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 backdrop-blur-md text-amber-300 text-[10px] font-black uppercase tracking-wider rounded-full border border-amber-500/20">
                <Sparkles className="w-3 h-3 text-amber-300" /> New: Exam Prep Vault
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight text-white">
                Class Notes &amp; Solved Key Books Library
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
                Struggling with Federal Board theorems or science numericals? FG Public School has partnered with the premium portal <strong>Download Class Notes</strong> to offer student textbook solutions, solved past papers, and comprehensive key books for classes 6 to 12.
              </p>
            </div>
            
            <button
              onClick={() => onNavigate('study-notes')}
              className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-full transition-all hover:scale-105 shadow-lg shadow-amber-500/20 shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-slate-950" />
              Browse Study Notes Library
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </section>

      {/* Latest Announcements */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400">Notice Board</div>
            <h2 className="text-2xl font-black text-white">Latest School Announcements</h2>
          </div>
          <button
            onClick={() => onNavigate('news')}
            className="text-xs font-bold text-amber-400 hover:underline"
          >
            View All News →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {announcements.map((news) => (
            <div key={news.id} className="bg-[#0A0F24] border border-white/10 rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all">
              {news.image && (
                <img src={news.image} alt={news.title} className="w-full h-40 object-cover" referrerPolicy="no-referrer" />
              )}
              <div className="p-5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold uppercase px-2.5 py-1 bg-amber-500/10 text-amber-300 rounded-full border border-amber-500/20">
                    {news.category}
                  </span>
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-amber-400" /> {news.createdAt}
                  </span>
                </div>
                <h3 className="font-bold text-white text-sm leading-snug line-clamp-2">{news.title}</h3>
                <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">{news.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
