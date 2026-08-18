import React from 'react';
import { Award, BookOpen, Shield, Users, CheckCircle2 } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-500/10 px-3.5 py-1.5 rounded-full border border-blue-500/20 backdrop-blur-md inline-block">
          Federal Directorate of Education
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          FG PUBLIC (BOYS) SCHOOL KHYBER ROAD PESHAWAR CANTT.
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Established to deliver supreme quality secondary education to young boys in Peshawar Cantonment and surrounding regions, balancing academic brilliance with patriot spirit and discipline.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white/70 backdrop-blur-xl border border-white/60 p-6 rounded-3xl space-y-2 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1">
          <Award className="w-8 h-8 text-amber-500" />
          <h3 className="font-bold text-slate-900 text-base">Academic Distinction</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Consistent top ranks in Federal Board of Intermediate and Secondary Education (FBISE) matriculation exams.
          </p>
        </div>

        <div className="bg-white/70 backdrop-blur-xl border border-white/60 p-6 rounded-3xl space-y-2 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1">
          <Shield className="w-8 h-8 text-blue-600" />
          <h3 className="font-bold text-slate-900 text-base">Military Discipline</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Character development, punctuality, physical training, and leadership grooming in Garrison environment.
          </p>
        </div>

        <div className="bg-white/70 backdrop-blur-xl border border-white/60 p-6 rounded-3xl space-y-2 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1">
          <Users className="w-8 h-8 text-emerald-600" />
          <h3 className="font-bold text-slate-900 text-base">Digital Management</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Modern automated portal managing 10 class section dashboards, student IDs, teacher remarking, and security.
          </p>
        </div>
      </div>

      <div className="bg-slate-900 text-white rounded-3xl p-8 space-y-6 shadow-2xl border border-slate-800 relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)' }}>
        <div className="absolute right-0 top-0 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl -z-0"></div>
        <h2 className="text-xl font-extrabold text-white border-b border-white/10 pb-3 flex items-center gap-2 relative z-10">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
          Principal's Message
        </h2>
        <blockquote className="text-sm text-slate-100 italic leading-relaxed relative z-10 pl-4 border-l-2 border-amber-500/50">
          "At FG Public (Boys) School Peshawar Cantt, we believe that education is not merely the acquisition of textbook knowledge, but the transformation of character. Our dedicated staff works tirelessly to nurture young minds in Science, Mathematics, Literature, and Ethics, ensuring that every student who passes through our gates becomes an asset to the Nation."
        </blockquote>
        <div className="text-xs text-amber-400 font-bold tracking-wide relative z-10">
          — Principal, FG Public (Boys) School Peshawar Cantt
        </div>
      </div>
    </div>
  );
};
