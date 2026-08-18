import React, { useState } from 'react';
import {
  BookOpen, Download, Search, ExternalLink, HelpCircle, GraduationCap, CheckCircle2,
  FileText, ArrowUpRight, Award, AlertCircle, Bookmark, Star, Sparkles, ArrowLeft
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
      {/* Back Button and Title */}
      {onBack && (
        <div className="flex items-center">
          <button
            onClick={onBack}
            className="group px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 font-extrabold text-xs rounded-full border border-slate-200 hover:border-slate-300 flex items-center gap-2 transition-all cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
            Back to School Home Portal
          </button>
        </div>
      )}

      {/* Premium Hero Banner */}
      <div className="bg-linear-to-br from-slate-900 via-blue-950 to-indigo-950 text-white rounded-3xl p-8 sm:p-12 shadow-2xl relative overflow-hidden border border-white/10">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
        
        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-amber-400 text-xs font-bold uppercase tracking-wider border border-white/10">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Digital Study Vault & Key Books
          </div>
          
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Comprehensive Class Notes <span className="text-amber-400">&amp; Key Books</span> Library
          </h1>
          
          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            Empowering students of FG Public School with direct, authorized links to highly requested textbooks solutions, chapter guides, and key booklets. Our recommended note repository indexes the complete database from **Download Class Notes** to assist with exam preparation.
          </p>

          <div className="flex flex-wrap gap-4 pt-2">
            <a 
              href="https://www.downloadclassnotes.com/notes-key-books/" 
              target="_blank" 
              rel="noreferrer" 
              className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm rounded-full shadow-lg shadow-amber-500/20 flex items-center gap-2 transition-all hover:-translate-y-0.5"
            >
              <BookOpen className="w-4 h-4 stroke-[2.5]" />
              Browse downloadclassnotes.com
              <ArrowUpRight className="w-4 h-4" />
            </a>
            <div className="flex items-center gap-2 text-xs text-slate-300 bg-white/5 px-4 py-2 rounded-full border border-white/5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Free PDF Downloads • FBISE &amp; KPK Board Syllabi</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Platform Disclaimer Alert */}
      <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-5 text-slate-800 text-xs sm:text-sm flex flex-col sm:flex-row items-start gap-4 shadow-xs">
        <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
          <AlertCircle className="w-5 h-5 text-amber-600" />
        </div>
        <div className="space-y-1.5">
          <h4 className="font-extrabold text-slate-900 uppercase tracking-wider text-xs">Official Resource Notice</h4>
          <p className="leading-relaxed text-slate-600">
            Many parents and students frequently ask where to download authentic textbook key books and solved past papers. We highly endorse and point all students to the comprehensive database at <a href="https://www.downloadclassnotes.com/notes-key-books/" target="_blank" rel="noreferrer" className="text-blue-700 font-bold hover:underline">Download Class Notes (www.downloadclassnotes.com)</a>. Clicking any "Download" button below will securely forward you to their portal containing full-text key books and solved files.
          </p>
        </div>
      </div>

      {/* Grid Layout: Controls & Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Side: Interactive Search Filters */}
        <div className="space-y-6 lg:col-span-1">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider text-slate-400">Search Resources</h3>
            
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Search key books, solved sheets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:border-blue-500"
              />
            </div>

            {/* Subject Filters */}
            <div className="space-y-2 pt-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase">Subject Categories</label>
              <div className="space-y-1">
                {subjects.map((sub) => (
                  <button
                    key={sub}
                    onClick={() => setSelectedSubject(sub)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-between ${
                      selectedSubject === sub
                        ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>{sub}</span>
                    <Bookmark className={`w-3 h-3 ${selectedSubject === sub ? 'text-blue-600 fill-blue-600' : 'text-slate-300'}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quick study tips card */}
          <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-lg border border-slate-800 space-y-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-600/15 rounded-full blur-2xl pointer-events-none"></div>
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Award className="w-4 h-4 text-amber-400" />
              Board Preparation Tips
            </div>
            <div className="text-xs text-slate-300 space-y-2.5 leading-relaxed">
              <p>1. <strong>Solve Past Papers:</strong> Cross-reference textbook questions with past KPK and Federal Board examinations.</p>
              <p>2. <strong>Understand Theorems:</strong> In Class 9 & 10 Mathematics, theorem proofs carry significant weightage. Review textbook diagrams repeatedly.</p>
              <p>3. <strong>Practise Numericals:</strong> Physics numerical questions often follow standard formula patterns. Keep formula sheets handy.</p>
            </div>
          </div>
        </div>

        {/* Right Side: Notes Repository Directory */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Class Filter Tabs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Classes' },
              { id: 'Class 9', label: 'Class 9' },
              { id: 'Class 10', label: 'Class 10' },
              { id: 'Class 11', label: 'Class 11 (FSc Part-1)' },
              { id: 'Class 12', label: 'Class 12 (FSc Part-2)' },
              { id: 'Class 6-8', label: 'Middle School (6-8)' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveFilter(tab.id as any)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeFilter === tab.id
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-150'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Directory Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredResources.length > 0 ? (
              filteredResources.map((res) => (
                <div 
                  key={res.id} 
                  className={`bg-white border rounded-2xl p-5 shadow-xs transition-all hover:shadow-md hover:border-slate-300 flex flex-col justify-between space-y-4 relative ${
                    res.isPopular ? 'border-amber-400/80 bg-linear-to-b from-amber-50/10 to-white' : 'border-slate-200'
                  }`}
                >
                  {/* Badge & Popular Banner */}
                  <div className="flex justify-between items-start">
                    <div className="flex flex-wrap gap-1">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-900 text-white">
                        {res.category}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-800">
                        {res.subject}
                      </span>
                    </div>
                    {res.isPopular && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-amber-800 bg-amber-100 border border-amber-300 flex items-center gap-1 animate-pulse">
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" /> Popular Choice
                      </span>
                    )}
                  </div>

                  {/* Text Content */}
                  <div className="space-y-1.5">
                    <h3 className="font-extrabold text-slate-900 text-sm leading-snug">
                      {res.title}
                    </h3>
                    <p className="text-slate-500 text-xs leading-relaxed">
                      {res.description}
                    </p>
                  </div>

                  {/* Metadata and Download Links */}
                  <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-mono font-semibold">
                      Size: {res.fileSize}
                    </span>
                    <a
                      href={res.downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-[11px] rounded-xl flex items-center gap-1.5 transition-all shadow-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Get PDF
                      <ExternalLink className="w-3 h-3 text-slate-400" />
                    </a>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-2 py-12 text-center bg-slate-50 border border-dashed border-slate-200 rounded-3xl space-y-3">
                <FileText className="w-12 h-12 text-slate-300 mx-auto" />
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">No notes found matching filters</h4>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
                    Try relaxing your search terms or select another board category like "All Classes" to see more textbook solutions.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Key Books & Solved Notes External Portal Section */}
          <div className="bg-linear-to-r from-blue-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl border border-white/10">
            <div className="space-y-2 text-center sm:text-left">
              <h3 className="text-lg font-black tracking-tight flex items-center gap-2 justify-center sm:justify-start">
                <Bookmark className="w-5 h-5 text-amber-400 fill-amber-400" />
                Didn't find your specific textbook notes?
              </h3>
              <p className="text-xs text-slate-300 max-w-xl leading-relaxed">
                Download Class Notes features a comprehensive portal with hundreds of solved manuals, matriculation keys, past papers, and college books. Search their database directly to obtain the PDF file.
              </p>
            </div>
            <a
              href="https://www.downloadclassnotes.com/notes-key-books/"
              target="_blank"
              rel="noreferrer"
              className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-full shadow-lg shadow-amber-500/25 flex items-center gap-2 transition-all hover:scale-105"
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
