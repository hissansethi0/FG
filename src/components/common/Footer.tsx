import React from 'react';
import { MapPin, Phone, Mail, CheckCircle2 } from 'lucide-react';
import { FgeiCrestBadge } from './FgeiCrestBadge';

export const Footer: React.FC<{ onNavigate: (tab: string, param?: string) => void }> = ({ onNavigate }) => {
  return (
    <footer className="bg-[#072B1B] text-emerald-100 text-sm border-t-4 border-[#D4AF37]">
      <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 py-10 sm:py-12 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* School Info */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <FgeiCrestBadge className="w-10 h-10 shrink-0" />
            <div>
              <span className="font-display font-extrabold text-white text-sm block leading-tight">
                FG PUBLIC HIGH SCHOOL (BOYS)
              </span>
              <span className="text-[11px] text-[#D4AF37] font-semibold">
                Khyber Road Peshawar Cantt.
              </span>
            </div>
          </div>
          <p className="text-xs text-emerald-100 leading-relaxed">
            Dedicated to academic excellence, leadership development, and disciplined character building under the Federal Government Educational Institutions (C/G) Directorate.
          </p>
          <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Official Portal • 11 Class Sections (6-A to 10-B)</span>
          </div>
        </div>

        {/* Portals & Academics */}
        <div>
          <h3 className="font-display font-bold text-white text-xs uppercase tracking-wider mb-4 border-b border-emerald-800 pb-2">
            Portals &amp; Academics
          </h3>
          <ul className="space-y-2.5 text-xs">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('apply-admission')}
                className="text-[#D4AF37] font-semibold hover:underline transition-colors cursor-pointer text-left"
              >
                Apply Online for Admission
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('check-result')}
                className="text-emerald-100 hover:text-[#D4AF37] transition-colors cursor-pointer text-left"
              >
                Check Student Result
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('study-notes')}
                className="text-emerald-200 hover:text-[#D4AF37] transition-colors cursor-pointer text-left"
              >
                Study Notes &amp; Key Books
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('news')}
                className="text-emerald-100 hover:text-[#D4AF37] transition-colors cursor-pointer text-left"
              >
                Announcements &amp; Campus Life
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="text-emerald-100 hover:text-[#D4AF37] transition-colors cursor-pointer text-left"
              >
                Role-Based Portal Sign-In
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('security-tests')}
                className="text-emerald-100 hover:text-[#D4AF37] transition-colors cursor-pointer text-left"
              >
                Access Security Verification
              </button>
            </li>
          </ul>
        </div>

        {/* School Sections */}
        <div>
          <h3 className="font-display font-bold text-white text-xs uppercase tracking-wider mb-4 border-b border-emerald-800 pb-2">
            Classes &amp; Sections
          </h3>
          <p className="text-xs text-emerald-100 mb-2.5">
            Each class section maintains an independent performance and schedule dashboard:
          </p>
          <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-[#D4AF37]">
            <div>Class 6-A &amp; 6-B</div>
            <div>Class 7-A &amp; 7-B</div>
            <div>Class 8-A &amp; 8-B</div>
            <div>Class 9-A, 9-B &amp; 9-C</div>
            <div>Class 10-A &amp; 10-B</div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="space-y-3 text-xs">
          <h3 className="font-display font-bold text-white text-xs uppercase tracking-wider mb-4 border-b border-emerald-800 pb-2">
            Campus Address &amp; Contact
          </h3>
          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
            <span>Khyber Road, Opposite Army Stadium, Peshawar Cantt, Khyber Pakhtunkhwa</span>
          </div>
          <div className="flex items-center gap-2.5 tabular-nums">
            <Phone className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>+92 (091) 921-2472 / 921-2235</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span>info@fgps-peshawar.edu.pk</span>
          </div>
        </div>
      </div>

      <div className="bg-[#051F13] border-t border-emerald-900 py-4 text-center text-xs text-emerald-200">
        <div className="max-w-7xl 2xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p>© 2026 FG PUBLIC HIGH SCHOOL (BOYS) KHYBER ROAD PESHAWAR CANTT. All rights reserved by Hissan Sethi</p>
          <p className="text-[11px] text-emerald-200">FGEI (C/G) Directorate • Role-Based Academic Governance</p> 
        </div>
      </div>
    </footer>
  );
};
