import React from 'react';
import { GraduationCap, MapPin, Phone, Mail, Shield, CheckCircle2 } from 'lucide-react';

export const Footer: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  return (
    <footer className="bg-slate-950 text-slate-400 text-sm border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 py-12 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* School Info */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
              FG
            </div>
            <span className="font-bold text-white text-base">FG PUBLIC (BOYS) SCHOOL</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed">
            Khyber Road Peshawar Cantt, Pakistan. Dedicated to academic excellence, leadership development, and character building under the Federal Directorate of Education.
          </p>
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            <span>Official Portal • 10 Class Sections (6-A to 10-B)</span>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="font-semibold text-white text-xs uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">
            Portals & Results
          </h3>
          <ul className="space-y-2 text-xs">
            <li>
              <button onClick={() => onNavigate('check-result')} className="hover:text-amber-400 transition-colors">
                🔍 Check Student Result
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('study-notes')} className="text-emerald-400 hover:text-emerald-300 transition-colors text-left">
                📚 Study Notes &amp; Key Books
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('news')} className="hover:text-white transition-colors">
                📢 Announcements & Date Sheets
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('login')} className="hover:text-white transition-colors">
                🔒 Teacher / Admin Portal Login
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('security-tests')} className="hover:text-emerald-400 transition-colors">
                🛡️ System Access Security Verification
              </button>
            </li>
          </ul>
        </div>

        {/* School Sections */}
        <div>
          <h3 className="font-semibold text-white text-xs uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">
            Classes & Sections
          </h3>
          <p className="text-xs text-slate-400 mb-2">Each class section features an independent performance dashboard:</p>
          <div className="grid grid-cols-2 gap-1 font-mono text-[11px] text-blue-300">
            <div>Class 6-A & 6-B</div>
            <div>Class 7-A & 7-B</div>
            <div>Class 8-A & 8-B</div>
            <div>Class 9-A & 9-B</div>
            <div>Class 10-A & 10-B</div>
          </div>
        </div>

        {/* Contact Info */}
        <div className="space-y-3 text-xs">
          <h3 className="font-semibold text-white text-xs uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">
            School Address & Contact
          </h3>
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <span>Khyber Road, Opposite Army Stadium, Peshawar Cantt, Khyber Pakhtunkhwa</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-blue-400 shrink-0" />
            <span>+92 (091) 921-2472 / 921-2235</span>
          </div>
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-400 shrink-0" />
            <span>info@fgps-peshawar.edu.pk</span>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 border-t border-slate-800/80 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p>© 2026 FG PUBLIC (BOYS) SCHOOL KHYBER ROAD PESHAWAR CANTT. All rights reserved.</p>
          <p className="text-[11px] text-slate-400">Strict Role-Based Access Control • Server-Side Security Rules</p>
        </div>
      </div>
    </footer>
  );
};
