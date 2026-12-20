export type UserRole = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PENDING';

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  assignedClasses?: string[]; // e.g. ["6-A", "7-B"]
  assignedSubjects?: string[]; // e.g. ["Mathematics", "English"]
  phone?: string;
  designation?: string;
  studentId?: string;
  teacherId?: string;
  classSection?: string;
}

export type AcademicProgressStatus =
  | 'Outstanding'
  | 'Excellent'
  | 'Good'
  | 'Needs Improvement'
  | 'At Risk';

export interface Student {
  id: string; // Firestore document ID (matches studentId)
  studentId: string; // Unique Student ID e.g. 950123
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
  verifiedPin?: string;
  email?: string; // Optional login email for student dashboard access
  admissionNumber?: string; // G.R. / Admission Register No.
  admissionType?: 'new_admission' | 'old_record';
  admittedClass?: string; // Original class at time of admission e.g. "Class 6"
  previousSchool?: string;
  bFormNumber?: string; // Student B-Form / CNIC
  electiveGroup?: 'Computer Science' | 'Biology'; // For Classes 9-10
  admissionRemarks?: string;
}

export interface StudentAttendance {
  id: string;
  studentId: string;
  classSection?: string;
  date: string; // YYYY-MM-DD
  status: 'Present' | 'Absent' | 'Late' | 'Leave';
  markedBy: string;
  markedByUid?: string;
}

export interface Teacher {
  id: string; // Firestore document ID
  name: string;
  email: string;
  assignedClasses: string[]; // e.g. ["6-A", "9-B"]
  assignedSubjects: string[]; // e.g. ["Mathematics", "Physics"]
  phone?: string;
  qualification?: string;
  joinDate?: string;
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
  studentId: string;
  studentName: string;
  classSection: string;
  examName: string; // e.g. "First Term", "Second Term"
  academicSession: string;
  scores: SubjectScore[];
  totalObtained: number;
  totalMax: number;
  percentage: number;
  grade: string;
  position?: string;
  status: 'Pass' | 'Fail';
  enteredByTeacherId: string;
  enteredByTeacherName: string;
  remarks?: string;
  createdAt: string;
  displayDate?: string;
}

export interface PublicResultCard {
  studentId: string;
  studentName: string;
  guardianName: string;
  classSection: string;
  rollNumber: string;
  academicSession: string;
  photoUrl?: string;
  progressNotes?: string;
  dobHash?: string;
  pinHash?: string;
  exams: Array<{
    id: string;
    examName: string;
    academicSession: string;
    scores: SubjectScore[];
    totalObtained: number;
    totalMax: number;
    percentage: number;
    grade: string;
    position?: string;
    status: 'Pass' | 'Fail';
    remarks?: string;
    displayDate?: string;
  }>;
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
  displayDate?: string;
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
  startTime: string;
  endTime: string;
  classSection: string;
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
  displayDate?: string;
  category: 'Event' | 'Exam' | 'Holiday' | 'General' | 'Achievement';
  author: string;
}

export interface AuditLog {
  id: string;
  user: string;
  userRole: UserRole;
  userId?: string;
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

export type AdmissionApplicationStatus =
  | 'Pending Review'
  | 'Test Scheduled'
  | 'Approved'
  | 'Rejected';

export interface AdmissionApplication {
  id: string;
  applicationNumber: string;
  studentName: string;
  guardianName: string;
  dateOfBirth: string;
  bFormNumber?: string;
  applyingClass: string;
  preferredSection?: string;
  electiveGroup?: 'Computer Science' | 'Biology';
  subjects: string[];
  guardianPhone: string;
  guardianEmail?: string;
  address: string;
  previousSchool?: string;
  lastClassPassed?: string;
  photoUrl?: string;
  remarks?: string;
  status: AdmissionApplicationStatus;
  adminNote?: string;
  submittedAt: string;
  admittedStudentId?: string;
}

export interface PublicAdmissionStatus {
  applicationNumber: string;
  applicantName: string;
  applyingClass: string;
  electiveGroup?: string;
  status: AdmissionApplicationStatus;
  submittedAt: string;
  adminNote?: string;
  admittedStudentId?: string;
}

export type TeacherAttendanceStatus =
  | 'Present'
  | 'Absent'
  | 'Late'
  | 'On Leave'
  | 'Half Day';

export interface TeacherAttendance {
  id: string;
  teacherId: string;
  teacherName: string;
  date: string; // YYYY-MM-DD
  status: TeacherAttendanceStatus;
  checkInTime?: string;
  note?: string;
  markedBy: string;
  markedByUid?: string;
}

export interface TeacherArrangement {
  id: string;
  date: string; // YYYY-MM-DD
  day: string;
  periodLabel: string;
  startTime: string;
  endTime: string;
  classSection: string;
  subject: string;
  room?: string;
  absentTeacherId: string;
  absentTeacherName: string;
  substituteTeacherId: string;
  substituteTeacherName: string;
  instructions?: string;
  status: 'Assigned' | 'Completed' | 'Cancelled';
  createdBy: string;
  createdAt: string;
}

export interface FeeHeadItem {
  title: string;
  amount: number;
}

export interface FeeStructure {
  id: string; // e.g. "wing-middle" | "wing-senior" | section ID
  label: string;
  wing: 'middle' | 'senior' | 'custom';
  heads: FeeHeadItem[];
  dueDayOfMonth: number;
  lateFinePerChallan: number;
  updatedAt?: string;
}

export type FeeChallanStatus =
  | 'Unpaid'
  | 'Partial'
  | 'Paid'
  | 'Overdue'
  | 'Waived';

export type FeePaymentMethod =
  | 'Cash'
  | 'Bank Challan'
  | 'Online Transfer'
  | 'JazzCash / EasyPaisa';

export interface FeeChallan {
  id: string;
  challanNumber: string;
  studentId: string;
  studentName: string;
  guardianName: string;
  classSection: string;
  rollNumber: string;
  academicSession: string;
  billingMonth: string; // YYYY-MM
  billingLabel: string; // e.g. "August 2026"
  feeHeads: FeeHeadItem[];
  grossAmount: number;
  concessionPercent: number;
  discountAmount: number;
  lateFine: number;
  netPayable: number;
  paidAmount: number;
  balanceDue: number;
  dueDate: string; // YYYY-MM-DD
  status: FeeChallanStatus;
  lastPaymentDate?: string;
  lastReceiptNumber?: string;
  lastPaymentMethod?: FeePaymentMethod;
  lastPaymentReference?: string;
  remarks?: string;
  generatedBy: string;
  generatedAt: string;
}

export interface FeePayment {
  id: string;
  receiptNumber: string;
  challanId: string;
  challanNumber: string;
  studentId: string;
  studentName: string;
  classSection: string;
  billingMonth: string;
  billingLabel: string;
  amountPaid: number;
  paymentMethod: FeePaymentMethod;
  paymentDate: string; // YYYY-MM-DD
  referenceNumber?: string;
  remarks?: string;
  collectedBy: string;
  createdAt: string;
}

export type CampusPhotoCategory =
  | 'Campus'
  | 'Classrooms'
  | 'Labs'
  | 'Sports'
  | 'Events'
  | 'Other';

export type PhotoFitMode = 'cover' | 'contain';

export interface CampusPhotoItem {
  id: string;
  title: string;
  category: CampusPhotoCategory;
  imageUrl: string;
  caption?: string;
  fitMode?: PhotoFitMode;
  uploadedAt: string;
}

export interface SiteMediaSettings {
  logoUrl?: string;
  heroBannerUrl?: string;
  heroBannerFit?: PhotoFitMode;
  campusTourUrl?: string;
  campusTourFit?: PhotoFitMode;
  principalPhotoUrl?: string;
  principalPhotoFit?: PhotoFitMode;
  principalName?: string;
  principalTitle?: string;
  principalMessage?: string;
  gallery: CampusPhotoItem[];
  updatedAt?: string;
  updatedBy?: string;
}


