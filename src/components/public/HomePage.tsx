import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { store } from '../../lib/store';
import { useAuth } from '../../context/AuthContext';
import { Announcement, CampusPhotoItem, ClassSection, SiteMediaSettings } from '../../types';
import campusHeroImg from '../../assets/images/campus_hero_peshawar_1797259816226.jpg';
import {
  Search, BookOpen, ShieldCheck, ArrowRight,
  GraduationCap, Presentation, ChevronRight, Calendar, CheckCircle2, MapPin, X
} from 'lucide-react';

interface HomePageProps {
  onNavigate: (tab: string, param?: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [classes, setClasses] = useState<ClassSection[]>([]);
  const [siteMedia, setSiteMedia] = useState<SiteMediaSettings>(() => store.getSiteMedia());
  const [mediaLoaded, setMediaLoaded] = useState<boolean>(() => store.isSiteMediaLoaded());
  const [lightboxPhoto, setLightboxPhoto] = useState<CampusPhotoItem | null>(null);
  const [quickStudentId, setQuickStudentId] = useState('');

  useEffect(() => {
    const sync = () => {
      setAnnouncements(store.getAnnouncements(true).slice(0, 3));
      setClasses(store.getClassSections());
      setSiteMedia(store.getSiteMedia());
      setMediaLoaded(store.isSiteMediaLoaded());
    };
    sync();
    return store.subscribe(sync);
  }, []);

  const heroImage = siteMedia.heroBannerUrl || (mediaLoaded ? campusHeroImg : '');
  const campusTourImage =
    siteMedia.campusTourUrl || siteMedia.heroBannerUrl || (mediaLoaded ? campusHeroImg : '');
  const galleryPhotos = siteMedia.gallery || [];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleEnterPortal = (target: 'student' | 'teacher' | 'admin') => {
    if (user) {
      if (target === 'admin' && user.role === 'ADMIN') {
        onNavigate('admin-dashboard');
        return;
      }
      if (target === 'teacher' && user.role === 'TEACHER') {
        onNavigate('teacher-dashboard');
        return;
      }
      if (target === 'student' && user.role === 'STUDENT') {
        onNavigate('student-dashboard');
        return;
      }
    }
    onNavigate('login', target === 'student' ? 'student' : 'staff');
  };

  const handleQuickResultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = quickStudentId.trim();
    if (cleanId) {
      const url = new URL(window.location.href);
      url.searchParams.set('id', cleanId);
      window.history.replaceState({}, '', url.toString());
    }
    onNavigate('check-result');
  };

  return (
    <div className="space-y-12 sm:space-y-16 lg:space-y-20 pb-16 sm:pb-20 bg-[#F6F8F7]">
      {/* Hero Banner with Overlapping Portal Edge */}
      <section className="relative bg-[#0A5C36] text-white overflow-hidden pt-16 pb-28 sm:pt-20 sm:pb-32 lg:pt-24 lg:pb-36 min-h-[460px] sm:min-h-[540px] flex items-center">
        {/* Campus Photograph Background */}
        {heroImage && siteMedia.heroBannerFit === 'contain' && (
          <img
            src={heroImage}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover blur-md scale-105 opacity-40"
            referrerPolicy="no-referrer"
          />
        )}
        {heroImage && (
          <img
            src={heroImage}
            alt="FG Public High School (Boys) Khyber Road Peshawar Cantt campus"
            className={`absolute inset-0 w-full h-full ${
              siteMedia.heroBannerFit === 'contain'
                ? 'object-contain object-right sm:object-center'
                : 'object-cover object-center'
            }`}
            referrerPolicy="no-referrer"
          />
        )}
        {/* Deep Emerald Scrim for Crisp Headline Contrast */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(7, 66, 39, 0.96) 0%, rgba(10, 92, 54, 0.84) 44%, rgba(10, 92, 54, 0.34) 78%, rgba(7, 43, 27, 0.22) 100%)'
          }}
        />

        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="max-w-2xl space-y-5"
          >
            <div className="w-14 h-1 bg-[#D4AF37] rounded-full" />

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[50px] font-extrabold tracking-tight leading-[1.15] text-white drop-shadow-sm">
              Nurturing Leaders of Tomorrow, Rooted in Excellence
            </h1>

            <p className="text-base sm:text-lg text-emerald-50 leading-relaxed font-normal max-w-xl">
              Established to provide world-class education under FGEI (C/G)
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => scrollToSection('academics-section')}
                className="min-h-[44px] px-6 py-3 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-bold text-sm rounded-lg shadow-lg transition-all cursor-pointer inline-flex items-center gap-2"
              >
                <span>Explore Academics</span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => scrollToSection('campus-tour-section')}
                className="min-h-[44px] px-6 py-3 bg-[rgba(255,255,255,0.10)] hover:bg-[rgba(255,255,255,0.20)] text-white font-semibold text-sm rounded-lg border border-[rgba(255,255,255,0.82)] backdrop-blur-xs transition-all cursor-pointer"
              >
                Campus Tour
              </motion.button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Role-Based Portals Section — 3 Elevated Overlapping Cards */}
      <section
        id="portals-section"
        className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-24 lg:-mt-32 relative z-20 scroll-mt-24"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {/* 1. STUDENTS PORTAL (White Card with Emerald Accents) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05 }}
            whileTap={{ scale: 0.99 }}
            className="bg-white border border-slate-200 text-slate-900 rounded-xl p-7 shadow-xl  flex flex-col items-center text-center justify-between gap-5 hover:-translate-y-1 transition-transform duration-200"
          >
            <div className="space-y-3 flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl bg-[rgba(10,92,54,0.10)] text-[#0A5C36] flex items-center justify-center">
                <GraduationCap className="w-6 h-6 stroke-[2]" />
              </div>
              <h2 className="font-display font-extrabold text-base tracking-wide text-[#0A5C36] uppercase">
                STUDENTS PORTAL
              </h2>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed max-w-[26ch]">
                Schedules, Exams, Results, Digital Library &amp; Learning Resources
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleEnterPortal('student')}
              className="px-6 py-2.5 bg-[#0A5C36] hover:bg-[#074227] active:scale-[0.98] text-white font-bold text-xs rounded-lg shadow-sm transition-all cursor-pointer"
            >
              Enter Portal
            </button>
          </motion.div>

          {/* 2. TEACHERS PORTAL (Emerald Green Card) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.12 }}
            whileTap={{ scale: 0.99 }}
            className="bg-[#0A5C36] border border-[#147A4B] text-white rounded-xl p-7 shadow-xl  flex flex-col items-center text-center justify-between gap-5 hover:-translate-y-1 transition-transform duration-200"
          >
            <div className="space-y-3 flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl bg-[rgba(255,255,255,0.15)] text-[#D4AF37] flex items-center justify-center">
                <Presentation className="w-6 h-6 stroke-[2]" />
              </div>
              <h2 className="font-display font-extrabold text-base tracking-wide text-white uppercase">
                TEACHERS PORTAL
              </h2>
              <p className="text-xs sm:text-[13px] text-emerald-50 leading-relaxed max-w-[26ch]">
                Attendance Grading, Syllabus Planner &amp; Academic Portal
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleEnterPortal('teacher')}
              className="px-6 py-2.5 bg-[#D4AF37] hover:bg-[#C29B27] active:scale-[0.98] text-[#072B1B] font-extrabold text-xs rounded-lg shadow-sm transition-all cursor-pointer"
            >
              Enter Portal
            </button>
          </motion.div>

          {/* 3. ADMINS PORTAL (Dark Slate-Green Card) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.19 }}
            whileTap={{ scale: 0.99 }}
            className="bg-[#0B2E22] border border-[#174A38] text-white rounded-xl p-7 shadow-xl  flex flex-col items-center text-center justify-between gap-5 hover:-translate-y-1 transition-transform duration-200"
          >
            <div className="space-y-3 flex flex-col items-center">
              <div className="w-12 h-12 rounded-xl bg-[rgba(255,255,255,0.10)] text-[#D4AF37] flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 stroke-[2]" />
              </div>
              <h2 className="font-display font-extrabold text-base tracking-wide text-white uppercase">
                ADMINS PORTAL
              </h2>
              <p className="text-xs sm:text-[13px] text-emerald-100 leading-relaxed max-w-[26ch]">
                Management, Admissions, Records &amp; Campus Governance
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleEnterPortal('admin')}
              className="px-6 py-2.5 bg-[#D4AF37] hover:bg-[#C29B27] active:scale-[0.98] text-[#072B1B] font-extrabold text-xs rounded-lg shadow-sm transition-all cursor-pointer"
            >
              Enter Portal
            </button>
          </motion.div>
        </div>
      </section>

      {/* Academics Hub: Instant Result Verification & Digital Library */}
      <section id="academics-section" className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Quick Student Result Lookup */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm flex flex-col justify-between gap-6">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#0A5C36]">
                Public Academic Verification
              </div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 tracking-tight">
                Instant Online Student Result Lookup
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Parents and students can verify official FBISE-aligned term mark sheets and printable transcripts using any unique Student ID (such as <span className="font-mono font-bold text-[#0A5C36]">950123</span>).
              </p>
            </div>

            <form onSubmit={handleQuickResultSubmit} className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={quickStudentId}
                  onChange={(e) => setQuickStudentId(e.target.value)}
                  placeholder="Enter Student ID (e.g. 950123)"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-lg text-xs sm:text-sm font-mono font-semibold text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#0A5C36] focus:ring-2 focus:ring-[rgba(10,92,54,0.16)]"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs sm:text-sm rounded-lg shadow-xs transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shrink-0"
              >
                <span>Check Result</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Study Notes & Key Books Vault */}
          <div className="lg:col-span-5 bg-[#0A5C36] text-white rounded-xl p-6 sm:p-8 shadow-sm flex flex-col justify-between gap-6 border border-[#147A4B]">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#D4AF37]">
                Digital Learning Resources
              </div>
              <h2 className="font-display text-2xl font-extrabold text-white tracking-tight">
                Class Notes &amp; Key Books Library
              </h2>
              <p className="text-xs sm:text-sm text-emerald-50 leading-relaxed">
                Access curated FBISE &amp; KPK textbook solutions, solved physics numericals, mathematics exercises, and exam prep guides for Classes 6 through 12.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[rgba(255,255,255,0.18)]">
              <span className="text-xs text-emerald-100 font-medium">
                Classes 6–12 • Free Study PDFs
              </span>
              <button
                type="button"
                onClick={() => onNavigate('study-notes')}
                className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-extrabold text-xs rounded-lg shadow-sm transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-4 h-4" />
                <span>Browse Study Notes</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 11 Class Sections Showcase */}
      <section id="sections-showcase" className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 mb-7">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#0A5C36]">
              Academic Structure
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              {classes.length || 11} Class Section Dashboards (6-A to 10-B)
            </h2>
            <p className="text-slate-600 text-xs sm:text-sm mt-1">
              Every class section maintains a dedicated academic roster, result matrix, and timetable schedule.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleEnterPortal('admin')}
            className="text-xs font-bold text-[#0A5C36] hover:text-[#074227] flex items-center gap-1 bg-white px-4 py-2.5 min-h-[40px] rounded-lg border border-slate-200 shadow-xs cursor-pointer transition-colors shrink-0"
          >
            <span>Access Section Dashboards</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4">
          {classes.map((sec) => (
            <button
              type="button"
              key={sec.id}
              onClick={() =>
                user?.role === 'ADMIN'
                  ? onNavigate('admin-section-dashboard', sec.id)
                  : handleEnterPortal('teacher')
              }
              className="text-left bg-white border border-slate-200 hover:border-[#0A5C36] rounded-xl p-4 transition-all hover:shadow-md hover:-translate-y-0.5 cursor-pointer group"
            >
              <div className="w-9 h-9 rounded-lg bg-[rgba(10,92,54,0.10)] text-[#0A5C36] font-mono font-bold text-xs flex items-center justify-center mb-3 group-hover:bg-[#0A5C36] group-hover:text-white transition-colors">
                {sec.id}
              </div>
              <h3 className="font-bold text-slate-900 text-sm group-hover:text-[#0A5C36]">
                {sec.className} — {sec.section}
              </h3>
              <p className="text-[11px] text-slate-500 mt-1 truncate">
                {sec.classTeacherName || 'Faculty Assigned'}
              </p>
              <span className="inline-block mt-3 text-[11px] font-bold text-[#0A5C36] group-hover:underline">
                View Dashboard →
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Admissions & Campus Tour Section */}
      <section
        id="admissions-section"
        className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 scroll-mt-24"
      >
        <div
          id="campus-tour-section"
          className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12 scroll-mt-24"
        >
          <div className="lg:col-span-5 relative min-h-[260px] bg-[#0B2E22] overflow-hidden">
            {campusTourImage && siteMedia.campusTourFit === 'contain' && (
              <img
                src={campusTourImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-md scale-105 opacity-45"
                referrerPolicy="no-referrer"
              />
            )}
            {campusTourImage && (
              <img
                src={campusTourImage}
                alt="FG Public High School Peshawar Cantt Campus Grounds"
                className={`relative w-full h-full ${
                  siteMedia.campusTourFit === 'contain' ? 'object-contain' : 'object-cover'
                }`}
                referrerPolicy="no-referrer"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[rgba(7,43,27,0.82)] via-transparent to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 text-white flex items-center gap-2 text-xs font-semibold">
              <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>Khyber Road, Opposite Army Stadium, Peshawar Cantt</span>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center space-y-5">
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#0A5C36]">
                Admissions &amp; Campus Heritage
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                A Legacy of Discipline &amp; Academic Distinction Under FGEI (C/G)
              </h2>
              <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                Situated on historic Khyber Road in Peshawar Cantonment, FG Public High School (Boys) delivers rigorous FBISE secondary education alongside modern science and computer laboratories, organized sports grounds, and role-based digital governance.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold text-slate-700">
              <div className="flex items-center gap-2 bg-[#F6F8F7] px-3.5 py-2.5 rounded-lg border border-slate-200">
                <CheckCircle2 className="w-4 h-4 text-[#0A5C36] shrink-0" />
                <span>FBISE Affiliated</span>
              </div>
              <div className="flex items-center gap-2 bg-[#F6F8F7] px-3.5 py-2.5 rounded-lg border border-slate-200">
                <CheckCircle2 className="w-4 h-4 text-[#0A5C36] shrink-0" />
                <span>Modern Science Labs</span>
              </div>
              <div className="flex items-center gap-2 bg-[#F6F8F7] px-3.5 py-2.5 rounded-lg border border-slate-200">
                <CheckCircle2 className="w-4 h-4 text-[#0A5C36] shrink-0" />
                <span>Strict RBAC Portals</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('apply-admission')}
                className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-extrabold text-xs rounded-lg shadow-sm transition-colors cursor-pointer inline-flex items-center gap-1.5 min-h-[40px]"
              >
                <span>Apply for Admission</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="px-5 py-2.5 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-xs rounded-lg transition-colors cursor-pointer min-h-[40px]"
              >
                About Our School
              </button>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="px-5 py-2.5 bg-white hover:bg-slate-50 text-[#0A5C36] font-bold text-xs rounded-lg border border-[rgba(10,92,54,0.32)] transition-colors cursor-pointer min-h-[40px]"
              >
                Admissions &amp; Office Inquiry
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Principal's Message & Portrait (Shown Dynamically When Uploaded by Admin) */}
      {(siteMedia.principalPhotoUrl || siteMedia.principalMessage) && (
        <section className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
          <div className="bg-[#0A5C36] text-white rounded-2xl overflow-hidden shadow-lg border border-[#147A4B] grid grid-cols-1 lg:grid-cols-12">
            {siteMedia.principalPhotoUrl && (
              <div className="lg:col-span-5 bg-[#072B1B] min-h-[260px] sm:min-h-[320px] flex items-center justify-center overflow-hidden relative">
                {siteMedia.principalPhotoFit === 'contain' && (
                  <img
                    src={siteMedia.principalPhotoUrl}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-md scale-105 opacity-40"
                    referrerPolicy="no-referrer"
                  />
                )}
                <img
                  src={siteMedia.principalPhotoUrl}
                  alt={siteMedia.principalName ? `${siteMedia.principalName} — Principal` : 'Principal Portrait'}
                  className={`relative w-full h-full ${
                    siteMedia.principalPhotoFit === 'contain'
                      ? 'object-contain'
                      : 'object-cover object-top'
                  }`}
                  referrerPolicy="no-referrer"
                />
              </div>
            )}
            <div
              className={`${
                siteMedia.principalPhotoUrl ? 'lg:col-span-7' : 'lg:col-span-12'
              } p-6 sm:p-10 flex flex-col justify-center space-y-4`}
            >
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#D4AF37]">
                Leadership Message
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                From the Principal&apos;s Desk
              </h2>
              <blockquote className="text-sm sm:text-[15px] text-emerald-50 italic leading-relaxed pl-4 border-l-2 border-[#D4AF37]">
                &ldquo;
                {siteMedia.principalMessage ||
                  'At FG Public High School (Boys) Peshawar Cantt, we believe education is not merely the acquisition of textbook knowledge, but the transformation of character, discipline, and leadership.'}
                &rdquo;
              </blockquote>
              <div className="pt-1">
                <div className="text-sm font-extrabold text-[#D4AF37]">
                  {siteMedia.principalName || 'Principal'}
                </div>
                <div className="text-xs text-emerald-100">
                  {siteMedia.principalTitle || 'Principal'} • FG Public High School (Boys) Peshawar Cantt.
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Dynamic Campus Photo Gallery (Shown When Admin Uploads Photos) */}
      {galleryPhotos.length > 0 && (
        <section className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 mb-6">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#0A5C36]">
                Campus Gallery
              </div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                Life at FG Public High School
              </h2>
            </div>
            <span className="text-xs font-bold text-slate-500">
              {galleryPhotos.length} {galleryPhotos.length === 1 ? 'Photo' : 'Photos'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {galleryPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className="text-left bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer group"
              >
                <div
                  className={`aspect-video overflow-hidden ${
                    photo.fitMode === 'contain' ? 'bg-[#072B1B]' : 'bg-slate-100'
                  }`}
                >
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    className={`w-full h-full group-hover:scale-[1.03] transition-transform duration-300 ${
                      photo.fitMode === 'contain' ? 'object-contain' : 'object-cover'
                    }`}
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#0A5C36]">
                    {photo.category}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm line-clamp-1">{photo.title}</h3>
                  {photo.caption && (
                    <p className="text-xs text-slate-600 line-clamp-2">{photo.caption}</p>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Latest Announcements */}
      <section className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 mb-7">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#0A5C36]">
              Campus Life &amp; Notice Board
            </div>
            <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-1">
              Latest School Announcements
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('news')}
            className="text-xs font-bold text-[#0A5C36] hover:underline cursor-pointer"
          >
            View All News →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {announcements.map((news) => (
            <div
              key={news.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col justify-between"
            >
              <div>
                {news.image ? (
                  <img
                    src={news.image}
                    alt={news.title}
                    className="w-full h-44 object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-full h-44 bg-[rgba(10,92,54,0.10)] flex items-center justify-center text-[#0A5C36] font-display font-bold text-xs">
                    FGEI (C/G) Notice
                  </div>
                )}
                <div className="p-5 space-y-2.5">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-[#0A5C36]">
                      {news.category}
                    </span>
                    <span className="text-slate-500 font-mono flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-[#0A5C36]" /> {news.createdAt}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm leading-snug line-clamp-2">
                    {news.title}
                  </h3>
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {news.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {lightboxPhoto && (
        <div
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-[rgba(2,6,23,0.82)] backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-[rgba(2,6,23,0.68)] hover:bg-[rgba(2,6,23,0.9)] text-white flex items-center justify-center cursor-pointer"
              aria-label="Close photo preview"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxPhoto.imageUrl}
              alt={lightboxPhoto.title}
              className="w-full max-h-[75vh] object-contain bg-slate-950"
              referrerPolicy="no-referrer"
            />
            <div className="p-4 sm:p-5 space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0A5C36]">
                {lightboxPhoto.category}
              </div>
              <h3 className="font-bold text-slate-900 text-base">{lightboxPhoto.title}</h3>
              {lightboxPhoto.caption && (
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {lightboxPhoto.caption}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
