export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  assignedClasses?: string[]; // e.g. ["6-A", "7-B"]
  assignedSubjects?: string[]; // e.g. ["Mathematics", "English"]
  phone?: string;
  designation?: string;
}

export type AcademicProgressStatus = 'Outstanding' | 'Excellent' | 'Good' | 'Needs Improvement' | 'At Risk';

export interface Student {
  id: string; // Internal database ID
  studentId: string; // Unique Student ID e.g. STU-2026-6A-001
  name: string;
  photoUrl: string;
  guardianName: string;
  classId: string; // e.g. "6"
  section: string; // e.g. "A"
  classSection: string; // Combined e.g. "6-A"
  rollNumber: string;
  dateOfBirth: string; // YYYY-MM-DD
  admissionDate: string;
  academicSession: string; // e.g. "2025-2026"
  subjects: string[];
  academicProgress: AcademicProgressStatus;
  progressNotes?: string;
  status: 'active' | 'deactivated';
  address?: string;
  phoneNumber?: string;
  verifiedPin?: string; // Optional security PIN or verification field
  password?: string; // Custom login password for student
}

export interface StudentAttendance {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: 'Present' | 'Absent' | 'Late' | 'Leave';
  markedBy: string;
}

export interface Teacher {
  id: string; // User ID / Firebase UID
  name: string;
  email: string;
  assignedClasses: string[]; // e.g. ["6-A", "9-B"]
  assignedSubjects: string[]; // e.g. ["Mathematics", "Physics"]
  phone?: string;
  qualification?: string;
  joinDate?: string;
  password?: string; // Custom login password for teacher
}

export interface ClassSection {
  id: string; // e.g. "6-A"
  className: string; // "Class 6"
  section: string; // "A"
  classTeacherId?: string;
  classTeacherName?: string;
  totalStudents: number;
  subjects: string[];
}

export interface SubjectScore {
  subjectName: string;
  obtainedMarks: number;
  totalMarks: number;
  grade: string;
  remarks?: string;
}

export interface ExamResult {
  id: string;
  studentId: string; // e.g. STU-2026-6A-001
  studentName: string;
  classSection: string; // e.g. "6-A"
  examName: string; // e.g. "First Term", "Second Term"
  academicSession: string;
  scores: SubjectScore[];
  totalObtained: number;
  totalMax: number;
  percentage: number;
  grade: string;
  position?: string; // e.g. "1st", "2nd"
  status: 'Pass' | 'Fail';
  enteredByTeacherId: string;
  enteredByTeacherName: string;
  remarks?: string;
  createdAt: string;
}

export interface TeacherRemark {
  id: string;
  studentId: string;
  studentName: string;
  classSection: string;
  teacherId: string;
  teacherName: string;
  subject: string;
  remark: string;
  createdAt: string;
}

export interface StudentProgressEntry {
  id: string;
  studentId: string;
  studentName: string;
  classSection: string;
  teacherId: string;
  teacherName: string;
  subject: string;
  progressStatus: AcademicProgressStatus;
  note: string;
  date: string;
}

export interface TimetableEntry {
  id: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  startTime: string; // e.g. "08:00"
  endTime: string; // e.g. "08:45"
  classSection: string; // "6-A"
  subject: string;
  teacherId: string;
  teacherName: string;
  room: string;
}

export interface Announcement {
  id: string;
  title: string;
  description: string;
  image?: string;
  published: boolean;
  createdAt: string;
  category: 'Event' | 'Exam' | 'Holiday' | 'General' | 'Achievement';
  author: string;
}

export interface AuditLog {
  id: string;
  user: string;
  userRole: UserRole;
  action: string;
  target: string;
  details?: string;
  timestamp: string;
}

export interface SecurityTestScenario {
  id: string;
  title: string;
  description: string;
  attemptAction: () => Promise<{ success: boolean; message: string }>;
  expectedResult: 'ACCESS DENIED' | 'ACCESS ALLOWED';
}
