import React, { useState } from 'react';
import {
  BookOpen, Download, Search, ExternalLink, CheckCircle2,
  FileText, ArrowUpRight, Award, AlertCircle, Bookmark, ArrowLeft
} from 'lucide-react';

interface StudyResource {
  id: string;
  title: string;
  category: 'Class 9' | 'Class 10' | 'Class 11' | 'Class 12' | 'Class 6-8';
  subject: 'Mathematics' | 'Physics' | 'Chemistry' | 'English' | 'Biology' | 'Computer Science' | 'General Science' | 'Pak Studies';
  description: string;
  fileSize: string;
  downloadUrl: string;
  isPopular?: boolean;
}

const RESOURCES_DATA: StudyResource[] = [
  // Class 9
  {
    id: 'res-9-math',
    title: 'Class 9 Mathematics Solved Exercises & Key Book',
    category: 'Class 9',
    subject: 'Mathematics',
    description: 'Complete step-by-step solutions for chapters 1 to 17 including algebraic formulas, matrices, theorem proofs, and geometric constructions. Matches FBISE & KPK board curricula.',
    fileSize: '14.2 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/',
    isPopular: true
  },
  {
    id: 'res-9-phy',
    title: 'Class 9 Physics Comprehensive Theory & Solved Numericals',
    category: 'Class 9',
    subject: 'Physics',
    description: 'Detailed conceptual questions, solved numerical problems, lab experiment notes, and short formulas for Kinematics, Dynamics, and Thermal Properties.',
    fileSize: '11.5 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/',
    isPopular: true
  },
  {
    id: 'res-9-chem',
    title: 'Class 9 Chemistry Practice Sheets & Solved Notes',
    category: 'Class 9',
    subject: 'Chemistry',
    description: 'Atomic structure diagrams, chemical equation balancing guides, and complete solved textbook exercises for organic/inorganic chemistry topics.',
    fileSize: '9.8 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/'
  },
  {
    id: 'res-9-eng',
    title: 'Class 9 English Grammar, Summaries & Solved Exercises',
    category: 'Class 9',
    subject: 'English',
    description: 'Summaries of all textbook poems, paragraph translations, syntax rules, essays, active/passive voice tables, and letter writing guides.',
    fileSize: '5.4 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/'
  },

  // Class 10
  {
    id: 'res-10-math',
    title: 'Class 10 Mathematics Complete Solved Textbook Notes',
    category: 'Class 10',
    subject: 'Mathematics',
    description: 'Full key book answers for quadratic equations, variations, sets, statistics, trigonometry, and circle theorems with detailed diagrams.',
    fileSize: '16.1 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/',
    isPopular: true
  },
  {
    id: 'res-10-phy',
    title: 'Class 10 Physics Solved Past Papers & Formulas',
    category: 'Class 10',
    subject: 'Physics',
    description: 'Fully answered review questions and step-by-step solutions for electrical, sound, light wave, and atomic physics numericals.',
    fileSize: '12.4 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/'
  },
  {
    id: 'res-10-chem',
    title: 'Class 10 Chemistry Complete Chapter-wise Key Book',
    category: 'Class 10',
    subject: 'Chemistry',
    description: 'Chemical equilibrium, acids & bases, organic compounds, environmental chemistry, and chemical industries textbook questions thoroughly solved.',
    fileSize: '10.5 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/',
    isPopular: true
  },
  {
    id: 'res-10-cs',
    title: 'Class 10 Computer Science Solved C-Language Programs',
    category: 'Class 10',
    subject: 'Computer Science',
    description: 'Programming guide with complete solved code snippets for loops, arrays, functions, conditional statements, and flowchart logic questions.',
    fileSize: '8.3 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/'
  },

  // Class 11 & 12 (Intermediate)
  {
    id: 'res-11-math',
    title: 'Class 11 (FSc Pre-Engineering) Algebra & Trigonometry Notes',
    category: 'Class 11',
    subject: 'Mathematics',
    description: 'Solved textbook exercises for complex numbers, matrices, sequences, permutations, mathematical induction, and advanced trigonometric identity proofs.',
    fileSize: '18.7 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/'
  },
  {
    id: 'res-11-phy',
    title: 'Class 11 Physics Detailed Theory & Mechanics Notes',
    category: 'Class 11',
    subject: 'Physics',
    description: 'Derivations for projectile motion, work-energy theorem, rotational dynamics, waves, and thermodynamics conceptual questions.',
    fileSize: '15.3 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/'
  },
  {
    id: 'res-12-math',
    title: 'Class 12 Calculus & Analytical Geometry Solved Key Book',
    category: 'Class 12',
    subject: 'Mathematics',
    description: 'Comprehensive guide covering limits, functions, differentiation, integration techniques, vector spaces, and conic sections equations.',
    fileSize: '21.4 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/',
    isPopular: true
  },
  {
    id: 'res-12-chem',
    title: 'Class 12 Chemistry Periodic Classification & Organic Chemistry',
    category: 'Class 12',
    subject: 'Chemistry',
    description: 'Detailed notes on s, p, d, f block elements, transition metals, hydrocarbons mechanisms, biomolecules, and chemical industry flowcharts.',
    fileSize: '14.8 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/'
  },

  // Middle School 6-8
  {
    id: 'res-8-math',
    title: 'Class 8 Mathematics KPK Textbook Solved Guide',
    category: 'Class 6-8',
    subject: 'Mathematics',
    description: 'Simple, easy-to-follow chapter explanations covering real numbers, percentage interest, area & volume, factorization, and circle definitions.',
    fileSize: '9.2 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/'
  },
  {
    id: 'res-8-sci',
    title: 'Class 8 General Science Textbook Solved Exercises',
    category: 'Class 6-8',
    subject: 'General Science',
    description: 'Solved textbook review exercises, diagram labeling guides for human organ systems, ecology, and basic chemical reactions.',
    fileSize: '7.6 MB',
    downloadUrl: 'https://www.downloadclassnotes.com/notes-key-books/'
  }
];

interface StudyNotesPageProps {
  onBack?: () => void;
}

export const StudyNotesPage: React.FC<StudyNotesPageProps> = ({ onBack }) => {
  const [activeFilter, setActiveFilter] = useState<'all' | 'Class 9' | 'Class 10' | 'Class 11' | 'Class 12' | 'Class 6-8'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('All Subjects');

  const subjects = ['All Subjects', 'Mathematics', 'Physics', 'Chemistry', 'English', 'Biology', 'Computer Science', 'General Science', 'Pak Studies'];

  const filteredResources = RESOURCES_DATA.filter((res) => {
    const matchesFilter = activeFilter === 'all' || res.category === activeFilter;
    const matchesSubject = selectedSubject === 'All Subjects' || res.subject === selectedSubject;
    const matchesSearch = res.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          res.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSubject && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6 animate-fade-in">
      {onBack && (
        <div className="flex items-center">
          <button
            type="button"
            onClick={onBack}
            className="group px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-lg border border-slate-200 hover:border-[rgba(10,92,54,0.42)] flex items-center gap-2 transition-all cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-4 h-4 text-[#0A5C36] group-hover:-translate-x-0.5 transition-transform" />
            Back to School Home Portal
          </button>
        </div>
      )}

      {/* Emerald Academic Banner */}
      <div className="bg-[#0A5C36] text-white rounded-2xl p-8 sm:p-12 shadow-lg relative overflow-hidden border border-[#147A4B]">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
            Digital Study Vault &amp; Key Books
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            Comprehensive Class Notes &amp; Key Books Library
          </h1>

          <p className="text-emerald-50 text-sm sm:text-base leading-relaxed">
            Direct, authorized links to textbook solutions, chapter guides, and key booklets indexing the curriculum database from Download Class Notes for exam preparation.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a
              href="https://www.downloadclassnotes.com/notes-key-books/"
              target="_blank"
              rel="noreferrer"
              className="px-6 py-3 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-extrabold text-sm rounded-lg shadow-sm flex items-center gap-2 transition-all"
            >
              <BookOpen className="w-4 h-4 stroke-[2.5]" />
              Browse downloadclassnotes.com
              <ArrowUpRight className="w-4 h-4" />
            </a>
            <div className="flex items-center gap-2 text-xs text-emerald-100">
              <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />
              <span>Free PDF Downloads • FBISE &amp; KPK Board Syllabi</span>
            </div>
          </div>
        </div>
      </div>

      {/* Resource Disclaimer Notice */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 text-slate-800 text-xs sm:text-sm flex flex-col sm:flex-row items-start gap-4 shadow-xs">
        <div className="w-10 h-10 rounded-lg bg-[rgba(10,92,54,0.10)] flex items-center justify-center shrink-0">
          <AlertCircle className="w-5 h-5 text-[#0A5C36]" />
        </div>
        <div className="space-y-1">
          <h4 className="font-extrabold text-slate-900 uppercase tracking-wider text-xs">Official Resource Notice</h4>
          <p className="leading-relaxed text-slate-600">
            Parents and students seeking authentic textbook key books and solved past papers can use the curated repository at{' '}
            <a href="https://www.downloadclassnotes.com/notes-key-books/" target="_blank" rel="noreferrer" className="text-[#0A5C36] font-bold hover:underline">
              Download Class Notes (www.downloadclassnotes.com)
            </a>
            . Selecting any Get PDF action below forwards you directly to the study materials directory.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="space-y-6 lg:col-span-1">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <h3 className="font-extrabold text-xs uppercase tracking-wider text-slate-500">Search Resources</h3>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search key books, solved sheets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-[#0A5C36]"
              />
            </div>

            <div className="space-y-2 pt-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Subject Categories</label>
              <div className="space-y-1">
                {subjects.map((sub) => (
                  <button
                    type="button"
                    key={sub}
                    onClick={() => setSelectedSubject(sub)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                      selectedSubject === sub
                        ? 'bg-[rgba(10,92,54,0.10)] text-[#0A5C36]'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>{sub}</span>
                    <Bookmark className={`w-3 h-3 ${selectedSubject === sub ? 'text-[#0A5C36] fill-[#0A5C36]' : 'text-slate-300'}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#0B2E22] text-white rounded-xl p-5 shadow-sm border border-[#164A37] space-y-3">
            <div className="flex items-center gap-2 text-[#D4AF37] text-xs font-bold uppercase tracking-wider">
              <Award className="w-4 h-4" />
              Board Preparation Tips
            </div>
            <div className="text-xs text-emerald-100 space-y-2.5 leading-relaxed">
              <p>1. <strong>Solve Past Papers:</strong> Cross-reference textbook questions with past KPK and Federal Board examinations.</p>
              <p>2. <strong>Understand Theorems:</strong> In Class 9 &amp; 10 Mathematics, theorem proofs carry significant weightage.</p>
              <p>3. <strong>Practise Numericals:</strong> Physics numerical questions follow standard formula patterns—keep formula sheets handy.</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Classes' },
              { id: 'Class 9', label: 'Class 9' },
              { id: 'Class 10', label: 'Class 10' },
              { id: 'Class 11', label: 'Class 11 (FSc Part-1)' },
              { id: 'Class 12', label: 'Class 12 (FSc Part-2)' },
              { id: 'Class 6-8', label: 'Middle School (6-8)' }
            ].map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveFilter(tab.id as any)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeFilter === tab.id
                    ? 'bg-[#0A5C36] text-white shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredResources.length > 0 ? (
              filteredResources.map((res) => (
                <div
                  key={res.id}
                  className={`bg-white border rounded-xl p-5 shadow-xs transition-all hover:shadow-md hover:border-[rgba(10,92,54,0.42)] flex flex-col justify-between space-y-4 ${
                    res.isPopular ? 'border-[rgba(212,175,55,0.75)]' : 'border-slate-200'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-extrabold uppercase tracking-wider">
                      <span className="text-[#0A5C36]">{res.category}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-slate-600">{res.subject}</span>
                    </div>
                    {res.isPopular && (
                      <span className="text-[10px] font-extrabold text-[#9B7B16] uppercase tracking-wider">
                        Popular
                      </span>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">
                      {res.title}
                    </h3>
                    <p className="text-slate-600 text-xs leading-relaxed">
                      {res.description}
                    </p>
                  </div>

                  <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-mono font-semibold">
                      Size: {res.fileSize}
                    </span>
                    <a
                      href={res.downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 bg-[#0A5C36] hover:bg-[#074227] text-white font-bold text-[11px] rounded-lg flex items-center gap-1.5 transition-all shadow-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Get PDF
                      <ExternalLink className="w-3 h-3 text-emerald-200" />
                    </a>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-2 py-12 text-center bg-white border border-dashed border-slate-300 rounded-xl space-y-3">
                <FileText className="w-12 h-12 text-slate-300 mx-auto" />
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">No notes found matching filters</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                    Try adjusting your search terms or select All Classes to see more textbook solutions.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="bg-[#0A5C36] text-white rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md border border-[#147A4B]">
            <div className="space-y-1.5 text-center sm:text-left">
              <h3 className="font-display text-lg font-extrabold tracking-tight flex items-center gap-2 justify-center sm:justify-start">
                <Bookmark className="w-5 h-5 text-[#D4AF37]" />
                Need More Textbook Solutions?
              </h3>
              <p className="text-xs text-emerald-50 max-w-xl leading-relaxed">
                Search the full Download Class Notes database directly for additional matriculation keys, past papers, and solved manuals.
              </p>
            </div>
            <a
              href="https://www.downloadclassnotes.com/notes-key-books/"
              target="_blank"
              rel="noreferrer"
              className="px-6 py-3 bg-[#D4AF37] hover:bg-[#C29B27] text-[#072B1B] font-extrabold text-xs rounded-lg shadow-sm flex items-center gap-2 transition-all shrink-0"
            >
              Search All Key Books
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
