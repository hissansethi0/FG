import React from 'react';
import { Award, Shield, Users } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-widest text-[#0A5C36] block">
          FGEI (C/G) Directorate
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          FG PUBLIC HIGH SCHOOL (BOYS) KHYBER ROAD PESHAWAR CANTT.
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Established to deliver world-class secondary education to young boys in Peshawar Cantonment and surrounding regions, balancing academic brilliance with discipline and character development.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 p-6 rounded-xl space-y-2.5 shadow-xs hover:shadow-md transition-all">
          <div className="w-10 h-10 rounded-lg bg-[rgba(212,175,55,0.16)] text-[#9B7B16] flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Academic Distinction</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Consistent top ranks in Federal Board of Intermediate and Secondary Education (FBISE) matriculation examinations.
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-6 rounded-xl space-y-2.5 shadow-xs hover:shadow-md transition-all">
          <div className="w-10 h-10 rounded-lg bg-[rgba(10,92,54,0.10)] text-[#0A5C36] flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Garrison Discipline</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Character development, punctuality, physical training, and leadership grooming in an organized garrison campus environment.
          </p>
        </div>

        <div className="bg-white border border-slate-200 p-6 rounded-xl space-y-2.5 shadow-xs hover:shadow-md transition-all">
          <div className="w-10 h-10 rounded-lg bg-[rgba(10,92,54,0.10)] text-[#0A5C36] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">Digital Governance</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Modern automated portal managing 10 class section dashboards, verified student transcripts, faculty remarks, and campus security.
          </p>
        </div>
      </div>

      <div className="bg-[#0A5C36] text-white rounded-2xl p-8 space-y-5 shadow-lg border border-[#147A4B]">
        <h2 className="font-display text-xl font-extrabold text-white border-b border-[rgba(255,255,255,0.18)] pb-3">
          Principal&apos;s Message
        </h2>
        <blockquote className="text-sm text-emerald-50 italic leading-relaxed pl-4 border-l-2 border-[#D4AF37]">
          &ldquo;At FG Public High School (Boys) Peshawar Cantt, we believe that education is not merely the acquisition of textbook knowledge, but the transformation of character. Our dedicated faculty works tirelessly to nurture young minds in Science, Mathematics, Literature, and Ethics, ensuring every student becomes an asset to the Nation.&rdquo;
        </blockquote>
        <div className="text-xs text-[#D4AF37] font-bold tracking-wide">
          — Principal, FG Public High School (Boys) Peshawar Cantt
        </div>
      </div>
    </div>
  );
};
