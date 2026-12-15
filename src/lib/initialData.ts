import {
  Student,
  Teacher,
  ClassSection,
  ExamResult,
  TeacherRemark,
  StudentProgressEntry,
  TimetableEntry,
  Announcement,
  AuditLog,
  FeeStructure,
} from '../types';

export const SUBJECTS_6_TO_8: string[] = [
  'Urdu',
  'English',
  'Mathematics',
  'General Science',
  'Computer Science',
  'Social Studies',
  'Islamiyat',
];

export const SUBJECTS_9_TO_10_ALL: string[] = [
  'Urdu',
  'English',
  'Mathematics',
  'Chemistry',
  'Physics',
  'Computer Science',
  'Biology',
  'Pakistan Studies',
  'Islamiyat',
];

export function isSeniorClassSection(classSection: string): boolean {
  const grade = String(classSection || '').split('-')[0].trim();
  return grade === '9' || grade === '10';
}

export function getDefaultSubjectsForClass(
  classSection: string,
  electiveGroup: 'Computer Science' | 'Biology' = 'Computer Science'
): string[] {
  if (isSeniorClassSection(classSection)) {
    return [
      'Urdu',
      'English',
      'Mathematics',
      'Chemistry',
      'Physics',
      electiveGroup,
      'Pakistan Studies',
      'Islamiyat',
    ];
  }
  return [...SUBJECTS_6_TO_8];
}

export const ALL_CLASS_SECTIONS: ClassSection[] = [
  { id: '6-A', className: 'Class 6', section: 'A', classTeacherName: 'Sir Muhammad Ali', totalStudents: 32, subjects: SUBJECTS_6_TO_8 },
  { id: '6-B', className: 'Class 6', section: 'B', classTeacherName: 'Sir Tariq Mahmood', totalStudents: 30, subjects: SUBJECTS_6_TO_8 },
  { id: '7-A', className: 'Class 7', section: 'A', classTeacherName: 'Sir Rashid Khan', totalStudents: 34, subjects: SUBJECTS_6_TO_8 },
  { id: '7-B', className: 'Class 7', section: 'B', classTeacherName: 'Sir Hassan Raza', totalStudents: 31, subjects: SUBJECTS_6_TO_8 },
  { id: '8-A', className: 'Class 8', section: 'A', classTeacherName: 'Sir Bilal Ahmed', totalStudents: 35, subjects: SUBJECTS_6_TO_8 },
  { id: '8-B', className: 'Class 8', section: 'B', classTeacherName: 'Sir Zubair Shah', totalStudents: 33, subjects: SUBJECTS_6_TO_8 },
  { id: '9-A', className: 'Class 9', section: 'A', classTeacherName: 'Sir Shahzad Khattak', totalStudents: 38, subjects: SUBJECTS_9_TO_10_ALL },
  { id: '9-B', className: 'Class 9', section: 'B', classTeacherName: 'Sir Usman Ghani', totalStudents: 36, subjects: SUBJECTS_9_TO_10_ALL },
  { id: '9-C', className: 'Class 9', section: 'C', classTeacherName: 'Sir Imran Tariq', totalStudents: 35, subjects: SUBJECTS_9_TO_10_ALL },
  { id: '10-A', className: 'Class 10', section: 'A', classTeacherName: 'Sir Farooq Ahmed', totalStudents: 40, subjects: SUBJECTS_9_TO_10_ALL },
  { id: '10-B', className: 'Class 10', section: 'B', classTeacherName: 'Sir Kamran Malik', totalStudents: 37, subjects: SUBJECTS_9_TO_10_ALL },
];

export const DEFAULT_FEE_STRUCTURES: FeeStructure[] = [
  {
    id: 'wing-middle',
    label: 'Middle Wing (Classes 6 – 8)',
    wing: 'middle',
    dueDayOfMonth: 10,
    lateFinePerChallan: 200,
    heads: [
      { title: 'Monthly Tuition Fee', amount: 1800 },
      { title: 'Computer Lab & IT Fund', amount: 300 },
      { title: 'Examination & Stationery Fund', amount: 250 },
      { title: 'Sports & Student Welfare Fund', amount: 150 },
    ],
  },
  {
    id: 'wing-senior',
    label: 'Senior Science Wing (Classes 9 – 10)',
    wing: 'senior',
    dueDayOfMonth: 10,
    lateFinePerChallan: 250,
    heads: [
      { title: 'Monthly Tuition Fee', amount: 2200 },
      { title: 'Science & Computer Practical Lab Fee', amount: 450 },
      { title: 'FBISE Exam Prep & Stationery Fund', amount: 350 },
      { title: 'Sports, Library & Welfare Fund', amount: 200 },
    ],
  },
];

export const INITIAL_TEACHERS: Teacher[] = [];

export const INITIAL_STUDENTS: Student[] = [];

export const INITIAL_RESULTS: ExamResult[] = [];

export const INITIAL_REMARKS: TeacherRemark[] = [];

export const INITIAL_PROGRESS: StudentProgressEntry[] = [];

export const INITIAL_TIMETABLE: TimetableEntry[] = [];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'news-001',
    title: 'Annual Sports & Athletic Meet 2026',
    description: 'FG Public (Boys) School Peshawar Cantt will hold its annual sports week starting next Monday. All class sections (6-A to 10-B) are invited to register for cricket, football, and track events.',
    image: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop&q=80',
    published: true,
    createdAt: '2026-08-05',
    category: 'Event',
    author: 'Principal Office'
  },
  {
    id: 'news-002',
    title: 'Final Term Examination Schedule Announcement',
    description: 'The date sheet for Final Term Examinations for session 2025-2026 has been finalized. Mid-term result sheets are now available via the Check Result portal using Student ID.',
    image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800&auto=format&fit=crop&q=80',
    published: true,
    createdAt: '2026-08-01',
    category: 'Exam',
    author: 'Controller of Examinations'
  },
  {
    id: 'news-003',
    title: 'FG Public School Tops Federal Board Merit List',
    description: 'Hearty congratulations to Class 10-A students for securing top merit positions in Federal Board Matriculation Examinations. Special shields awarded by Peshawar Garrison Commander.',
    image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=800&auto=format&fit=crop&q=80',
    published: true,
    createdAt: '2026-07-25',
    category: 'Achievement',
    author: 'Admin'
  }
];

export const INITIAL_AUDIT_LOGS: AuditLog[] = [];

