import {
  Student, Teacher, ClassSection, ExamResult, TeacherRemark,
  StudentProgressEntry, TimetableEntry, Announcement, AuditLog, UserProfile,
  StudentAttendance
} from '../types';
import {
  ALL_CLASS_SECTIONS, INITIAL_TEACHERS, INITIAL_STUDENTS,
  INITIAL_RESULTS, INITIAL_REMARKS, INITIAL_PROGRESS,
  INITIAL_TIMETABLE, INITIAL_ANNOUNCEMENTS, INITIAL_AUDIT_LOGS
} from './initialData';
import {
  canTeacherAccessStudent, canTeacherAccessClassSection,
  enforceAdmin, enforceTeacherStudentAccess, enforceTeacherClassAccess,
  enforceRemarkEdit, AccessDeniedError, enforceDiaryAccess
} from './security';
import { ref, set, onValue } from 'firebase/database';
import { rtdb } from './firebase';

const STORAGE_KEYS = {
  STUDENTS: 'fgps_students_v2',
  TEACHERS: 'fgps_teachers_v2',
  CLASSES: 'fgps_classes_v1',
  RESULTS: 'fgps_results_v3',
  REMARKS: 'fgps_remarks_v2',
  PROGRESS: 'fgps_progress_v2',
  TIMETABLE: 'fgps_timetable_v2',
  NEWS: 'fgps_news_v1',
  AUDIT_LOGS: 'fgps_audit_logs_v2',
  ATTENDANCE: 'fgps_attendance_v2'
};

function loadStorage<T>(key: string, defaultVal: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error(`Error loading storage key ${key}:`, err);
  }
  return defaultVal;
}

function saveStorage<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
    
    // Asynchronously sync with Firebase Realtime Database
    const dbRef = ref(rtdb, `school_data/${key}`);
    set(dbRef, val).catch((err) => {
      console.error(`Error writing key ${key} to Firebase Realtime Database:`, err);
    });
  } catch (err) {
    console.error(`Error saving storage key ${key}:`, err);
  }
}

class SchoolDataStore {
  private students: Student[];
  private teachers: Teacher[];
  private classes: ClassSection[];
  private results: ExamResult[];
  private remarks: TeacherRemark[];
  private progress: StudentProgressEntry[];
  private timetable: TimetableEntry[];
  private news: Announcement[];
  private auditLogs: AuditLog[];
  private attendance: StudentAttendance[];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.students = loadStorage(STORAGE_KEYS.STUDENTS, INITIAL_STUDENTS);
    this.teachers = loadStorage(STORAGE_KEYS.TEACHERS, INITIAL_TEACHERS);
    this.classes = loadStorage(STORAGE_KEYS.CLASSES, ALL_CLASS_SECTIONS);
    this.results = loadStorage(STORAGE_KEYS.RESULTS, INITIAL_RESULTS);
    this.remarks = loadStorage(STORAGE_KEYS.REMARKS, INITIAL_REMARKS);
    this.progress = loadStorage(STORAGE_KEYS.PROGRESS, INITIAL_PROGRESS);
    this.timetable = loadStorage(STORAGE_KEYS.TIMETABLE, INITIAL_TIMETABLE);
    this.news = loadStorage(STORAGE_KEYS.NEWS, INITIAL_ANNOUNCEMENTS);
    this.auditLogs = loadStorage(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
    this.attendance = loadStorage(STORAGE_KEYS.ATTENDANCE, []);
    
    // Auto seed attendance logs if empty to provide a beautiful out-of-the-box history
    if (this.attendance.length === 0 && this.students.length > 0) {
      this.attendance = this.generateSeedAttendance(this.students);
      saveStorage(STORAGE_KEYS.ATTENDANCE, this.attendance);
    }

    // Set up real-time sync with Firebase Realtime Database
    this.setupFirebaseSync();
  }

  private setupFirebaseSync() {
    Object.entries(STORAGE_KEYS).forEach(([fieldKey, storageKey]) => {
      const dbRef = ref(rtdb, `school_data/${storageKey}`);
      onValue(dbRef, (snapshot) => {
        if (snapshot.exists()) {
          const cloudData = snapshot.val();
          if (cloudData) {
            // Map the storage key back to the class property
            switch (storageKey) {
              case STORAGE_KEYS.STUDENTS:
                this.students = cloudData;
                break;
              case STORAGE_KEYS.TEACHERS:
                this.teachers = cloudData;
                break;
              case STORAGE_KEYS.CLASSES:
                this.classes = cloudData;
                break;
              case STORAGE_KEYS.RESULTS:
                this.results = cloudData;
                break;
              case STORAGE_KEYS.REMARKS:
                this.remarks = cloudData;
                break;
              case STORAGE_KEYS.PROGRESS:
                this.progress = cloudData;
                break;
              case STORAGE_KEYS.TIMETABLE:
                this.timetable = cloudData;
                break;
              case STORAGE_KEYS.NEWS:
                this.news = cloudData;
                break;
              case STORAGE_KEYS.AUDIT_LOGS:
                this.auditLogs = cloudData;
                break;
              case STORAGE_KEYS.ATTENDANCE:
                this.attendance = cloudData;
                break;
            }
            
            // Sync to local storage as high-performance client cache
            localStorage.setItem(storageKey, JSON.stringify(cloudData));
            this.notify();
          }
        } else {
          // If the document doesn't exist on Realtime Database yet, push our current local state up
          let localData: any = null;
          switch (storageKey) {
            case STORAGE_KEYS.STUDENTS: localData = this.students; break;
            case STORAGE_KEYS.TEACHERS: localData = this.teachers; break;
            case STORAGE_KEYS.CLASSES: localData = this.classes; break;
            case STORAGE_KEYS.RESULTS: localData = this.results; break;
            case STORAGE_KEYS.REMARKS: localData = this.remarks; break;
            case STORAGE_KEYS.PROGRESS: localData = this.progress; break;
            case STORAGE_KEYS.TIMETABLE: localData = this.timetable; break;
            case STORAGE_KEYS.NEWS: localData = this.news; break;
            case STORAGE_KEYS.AUDIT_LOGS: localData = this.auditLogs; break;
            case STORAGE_KEYS.ATTENDANCE: localData = this.attendance; break;
          }
          if (localData !== null && localData.length > 0) {
            set(dbRef, localData).catch((err) => {
              console.error(`Error uploading local data for ${storageKey}:`, err);
            });
          }
        }
      }, (error) => {
        console.error(`Firebase Realtime Database sync error for key ${storageKey}:`, error);
      });
    });
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  private logAction(user: UserProfile | null, action: string, target: string, details?: string) {
    const log: AuditLog = {
      id: 'log-' + Date.now(),
      user: user ? `${user.name} (${user.role})` : 'System',
      userRole: user ? user.role : 'ADMIN',
      action,
      target,
      details,
      timestamp: new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' })
    };
    this.auditLogs = [log, ...this.auditLogs];
    saveStorage(STORAGE_KEYS.AUDIT_LOGS, this.auditLogs);
    this.notify();
  }

  // --- STUDENT METHODS ---
  public getStudents(currentUser: UserProfile | null): Student[] {
    if (!currentUser) return [];
    if (currentUser.role === 'ADMIN') {
      return this.students;
    }
    if (currentUser.role === 'TEACHER') {
      const allowedSections = currentUser.assignedClasses || [];
      return this.students.filter((st) => allowedSections.includes(st.classSection));
    }
    return [];
  }

  public getStudentsForDiary(currentUser: UserProfile | null, classSection?: string): Student[] {
    if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'TEACHER')) {
      throw new AccessDeniedError("ACCESS DENIED: Only Administrator or Teacher can view diary records.");
    }
    if (classSection) {
      return this.students.filter((st) => st.classSection === classSection);
    }
    return this.students;
  }

  public getStudentByUniqueId(studentId: string): Student | undefined {
    return this.students.find(
      (st) => st.id === studentId || st.studentId.trim().toUpperCase() === studentId.trim().toUpperCase()
    );
  }

  public generateUniqueStudentId(classSection: string): string {
    let attempts = 0;
    while (attempts < 1000) {
      const num = Math.floor(100000 + Math.random() * 900000);
      const idStr = String(num);
      if (!this.students.some((st) => st.studentId === idStr)) {
        return idStr;
      }
      attempts++;
    }
    const count = this.students.length + 1;
    return String(950000 + count);
  }

  public addStudent(currentUser: UserProfile | null, studentData: Omit<Student, 'id' | 'studentId'> & { customStudentId?: string }): Student {
    enforceAdmin(currentUser, 'create a new student profile');

    const generatedId = studentData.customStudentId || this.generateUniqueStudentId(studentData.classSection);
    
    // Check duplication
    if (this.students.some((st) => st.studentId === generatedId)) {
      throw new Error(`Student ID ${generatedId} already exists. Student IDs must be unique.`);
    }

    const newStudent: Student = {
      ...studentData,
      id: 'stu-' + Date.now(),
      studentId: generatedId,
      status: studentData.status || 'active'
    };

    this.students = [newStudent, ...this.students];
    saveStorage(STORAGE_KEYS.STUDENTS, this.students);
    this.logAction(currentUser, 'CREATE_STUDENT', `${newStudent.studentId} (${newStudent.name})`, `Added to Class ${newStudent.classSection}`);
    this.notify();
    return newStudent;
  }

  public updateStudent(currentUser: UserProfile | null, studentId: string, updates: Partial<Student>): Student {
    const existingIndex = this.students.findIndex((st) => st.id === studentId || st.studentId === studentId);
    if (existingIndex === -1) throw new Error("Student not found");

    const existingStudent = this.students[existingIndex];

    // Restrict update permissions: Teacher can only update if assigned to that student
    enforceTeacherStudentAccess(currentUser, existingStudent);

    // If teacher is updating, forbid editing non-authorized fields like Student ID, Class, Section
    if (currentUser?.role === 'TEACHER') {
      delete updates.studentId;
      delete updates.classId;
      delete updates.section;
      delete updates.classSection;
    }

    const updatedStudent: Student = { ...existingStudent, ...updates };
    this.students[existingIndex] = updatedStudent;
    saveStorage(STORAGE_KEYS.STUDENTS, this.students);
    this.logAction(currentUser, 'UPDATE_STUDENT', `${updatedStudent.studentId} (${updatedStudent.name})`, `Updated profile fields`);
    this.notify();
    return updatedStudent;
  }

  public deleteStudent(currentUser: UserProfile | null, studentId: string): void {
    enforceAdmin(currentUser, 'delete a student record');
    const target = this.students.find((st) => st.id === studentId || st.studentId === studentId);
    if (!target) return;

    this.students = this.students.filter((st) => st.id !== studentId && st.studentId !== studentId);
    saveStorage(STORAGE_KEYS.STUDENTS, this.students);
    this.logAction(currentUser, 'DELETE_STUDENT', `${target.studentId} (${target.name})`, 'Removed profile from school database');
    this.notify();
  }

  // --- TEACHER METHODS ---
  public getTeachers(currentUser: UserProfile | null): Teacher[] {
    if (!currentUser) {
      throw new AccessDeniedError("ACCESS DENIED: Authentication required.");
    }
    if (currentUser.role !== 'ADMIN' && currentUser.role !== 'TEACHER') {
      throw new AccessDeniedError("ACCESS DENIED: Only Administrator or Teacher can view teacher records.");
    }
    return this.teachers;
  }

  public addTeacher(currentUser: UserProfile | null, teacherData: Omit<Teacher, 'id'>): Teacher {
    enforceAdmin(currentUser, 'register a new teacher');
    const newTeacher: Teacher = {
      ...teacherData,
      id: 'tch-' + Date.now()
    };
    this.teachers = [...this.teachers, newTeacher];
    saveStorage(STORAGE_KEYS.TEACHERS, this.teachers);
    this.logAction(currentUser, 'CREATE_TEACHER', `${newTeacher.name} (${newTeacher.email})`, `Assigned classes: ${newTeacher.assignedClasses.join(', ')}`);
    this.notify();
    return newTeacher;
  }

  public updateTeacherAssignments(
    currentUser: UserProfile | null,
    teacherId: string,
    assignedClasses: string[],
    assignedSubjects: string[],
    phone?: string,
    qualification?: string,
    password?: string
  ): Teacher {
    enforceAdmin(currentUser, 'change teacher class or subject assignments');
    const idx = this.teachers.findIndex((t) => t.id === teacherId);
    if (idx === -1) throw new Error("Teacher not found");

    this.teachers[idx] = {
      ...this.teachers[idx],
      assignedClasses,
      assignedSubjects,
      phone: phone !== undefined ? phone : this.teachers[idx].phone,
      qualification: qualification !== undefined ? qualification : this.teachers[idx].qualification,
      password: password !== undefined ? password : this.teachers[idx].password
    };
    saveStorage(STORAGE_KEYS.TEACHERS, this.teachers);
    this.logAction(currentUser, 'UPDATE_TEACHER_ASSIGNMENTS', `${this.teachers[idx].name}`, `Updated Assignments & Credentials`);
    this.notify();
    return this.teachers[idx];
  }

  public deleteTeacher(currentUser: UserProfile | null, teacherId: string): void {
    enforceAdmin(currentUser, 'delete a teacher record');
    const target = this.teachers.find((t) => t.id === teacherId);
    if (!target) return;

    this.teachers = this.teachers.filter((t) => t.id !== teacherId);
    saveStorage(STORAGE_KEYS.TEACHERS, this.teachers);
    this.logAction(currentUser, 'DELETE_TEACHER', `${target.name} (${target.email})`, 'Removed teacher profile from school database');
    this.notify();
  }

  // --- CLASS SECTION METHODS ---
  public getClassSections(): ClassSection[] {
    return this.classes;
  }

  public getClassSectionById(classSectionId: string): ClassSection | undefined {
    return this.classes.find((cs) => cs.id === classSectionId);
  }

  public updateClassTeacherName(currentUser: UserProfile | null, classSectionId: string, teacherName: string): void {
    enforceAdmin(currentUser, 'change class teacher assignment');
    const idx = this.classes.findIndex((cs) => cs.id === classSectionId);
    if (idx !== -1) {
      this.classes[idx].classTeacherName = teacherName;
      saveStorage(STORAGE_KEYS.CLASSES, this.classes);
      this.logAction(currentUser, 'UPDATE_CLASS_TEACHER', classSectionId, `Assigned Class Teacher: ${teacherName}`);
    }
  }

  // --- EXAM RESULTS METHODS ---
  public getResultsForStudent(studentId: string): ExamResult[] {
    return this.results.filter((res) => res.studentId.trim().toUpperCase() === studentId.trim().toUpperCase());
  }

  public getResultsForClass(currentUser: UserProfile | null, classSection: string): ExamResult[] {
    enforceTeacherClassAccess(currentUser, classSection);
    return this.results.filter((res) => res.classSection === classSection);
  }

  public addOrUpdateResult(currentUser: UserProfile | null, resultData: Omit<ExamResult, 'id' | 'createdAt'>): ExamResult {
    // Check permission for student and class
    enforceTeacherClassAccess(currentUser, resultData.classSection);

    const existingIdx = this.results.findIndex(
      (r) => r.studentId === resultData.studentId && r.examName === resultData.examName
    );

    const newResult: ExamResult = {
      ...resultData,
      id: existingIdx !== -1 ? this.results[existingIdx].id : 'res-' + Date.now(),
      createdAt: new Date().toISOString().split('T')[0]
    };

    if (existingIdx !== -1) {
      this.results[existingIdx] = newResult;
      this.logAction(currentUser, 'UPDATE_RESULT', `${newResult.studentId} (${newResult.examName})`, `Updated marks. Percentage: ${newResult.percentage}%`);
    } else {
      this.results = [newResult, ...this.results];
      this.logAction(currentUser, 'ENTER_RESULT', `${newResult.studentId} (${newResult.examName})`, `Entered marks. Percentage: ${newResult.percentage}%`);
    }

    saveStorage(STORAGE_KEYS.RESULTS, this.results);
    this.notify();
    return newResult;
  }

  // --- TEACHER REMARKS METHODS ---
  public getRemarksForStudent(studentId: string): TeacherRemark[] {
    return this.remarks.filter((rm) => rm.studentId.trim().toUpperCase() === studentId.trim().toUpperCase());
  }

  public addRemark(currentUser: UserProfile | null, student: Student, subject: string, remarkText: string): TeacherRemark {
    enforceDiaryAccess(currentUser, student);

    const newRemark: TeacherRemark = {
      id: 'rmk-' + Date.now(),
      studentId: student.studentId,
      studentName: student.name,
      classSection: student.classSection,
      teacherId: currentUser ? currentUser.uid : 'sys',
      teacherName: currentUser ? currentUser.name : 'School Admin',
      subject,
      remark: remarkText,
      createdAt: new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' })
    };

    this.remarks = [newRemark, ...this.remarks];
    saveStorage(STORAGE_KEYS.REMARKS, this.remarks);
    this.logAction(currentUser, 'ADD_REMARK', `${student.studentId} (${student.name})`, `Subject: ${subject}`);
    this.notify();
    return newRemark;
  }

  public deleteRemark(currentUser: UserProfile | null, remarkId: string): void {
    const remark = this.remarks.find((rm) => rm.id === remarkId);
    if (!remark) return;

    enforceRemarkEdit(currentUser, remark);

    this.remarks = this.remarks.filter((rm) => rm.id !== remarkId);
    saveStorage(STORAGE_KEYS.REMARKS, this.remarks);
    this.logAction(currentUser, 'DELETE_REMARK', `${remark.studentId}`, `Removed remark`);
    this.notify();
  }

  // --- STUDENT PROGRESS METHODS ---
  public getProgressForStudent(studentId: string): StudentProgressEntry[] {
    return this.progress.filter((pr) => pr.studentId.trim().toUpperCase() === studentId.trim().toUpperCase());
  }

  public addProgress(currentUser: UserProfile | null, student: Student, subject: string, status: any, note: string): StudentProgressEntry {
    enforceDiaryAccess(currentUser, student);

    const newPrg: StudentProgressEntry = {
      id: 'prg-' + Date.now(),
      studentId: student.studentId,
      studentName: student.name,
      classSection: student.classSection,
      teacherId: currentUser ? currentUser.uid : 'sys',
      teacherName: currentUser ? currentUser.name : 'Teacher',
      subject,
      progressStatus: status,
      note,
      date: new Date().toISOString().split('T')[0]
    };

    this.progress = [newPrg, ...this.progress];
    saveStorage(STORAGE_KEYS.PROGRESS, this.progress);

    // Also update student's general academic progress field
    const stIdx = this.students.findIndex((s) => s.studentId === student.studentId);
    if (stIdx !== -1) {
      this.students[stIdx].academicProgress = status;
      this.students[stIdx].progressNotes = note;
      saveStorage(STORAGE_KEYS.STUDENTS, this.students);
    }

    this.logAction(currentUser, 'UPDATE_PROGRESS', `${student.studentId} (${student.name})`, `Status: ${status}`);
    this.notify();
    return newPrg;
  }

  // --- TIMETABLE METHODS ---
  public getTimetableForClass(classSection: string): TimetableEntry[] {
    return this.timetable.filter((tt) => tt.classSection === classSection);
  }

  public getTimetableForTeacher(teacherId: string): TimetableEntry[] {
    return this.timetable.filter((tt) => tt.teacherId === teacherId);
  }

  public getAllTimetables(): TimetableEntry[] {
    return this.timetable;
  }

  public addTimetableEntry(currentUser: UserProfile | null, entry: Omit<TimetableEntry, 'id'>): TimetableEntry {
    enforceAdmin(currentUser, 'modify the school schedule timetable');
    const newEntry: TimetableEntry = {
      ...entry,
      id: 'tt-' + Date.now()
    };
    this.timetable = [...this.timetable, newEntry];
    saveStorage(STORAGE_KEYS.TIMETABLE, this.timetable);
    this.logAction(currentUser, 'ADD_TIMETABLE_ENTRY', `Class ${entry.classSection}`, `${entry.day} ${entry.startTime} ${entry.subject}`);
    this.notify();
    return newEntry;
  }

  // --- NEWS & ANNOUNCEMENTS METHODS ---
  public getAnnouncements(publicOnly = true): Announcement[] {
    if (publicOnly) {
      return this.news.filter((n) => n.published);
    }
    return this.news;
  }

  public addAnnouncement(currentUser: UserProfile | null, announcement: Omit<Announcement, 'id' | 'createdAt'>): Announcement {
    enforceAdmin(currentUser, 'publish school news and announcements');
    const newNews: Announcement = {
      ...announcement,
      id: 'news-' + Date.now(),
      createdAt: new Date().toISOString().split('T')[0]
    };
    this.news = [newNews, ...this.news];
    saveStorage(STORAGE_KEYS.NEWS, this.news);
    this.logAction(currentUser, 'ADD_ANNOUNCEMENT', newNews.title, `Published: ${newNews.published}`);
    this.notify();
    return newNews;
  }

  public deleteAnnouncement(currentUser: UserProfile | null, newsId: string): void {
    enforceAdmin(currentUser, 'delete school announcements');
    this.news = this.news.filter((n) => n.id !== newsId);
    saveStorage(STORAGE_KEYS.NEWS, this.news);
    this.logAction(currentUser, 'DELETE_ANNOUNCEMENT', newsId, 'Deleted announcement');
    this.notify();
  }

  public togglePublishAnnouncement(currentUser: UserProfile | null, newsId: string): void {
    enforceAdmin(currentUser, 'change news publication status');
    const idx = this.news.findIndex((n) => n.id === newsId);
    if (idx !== -1) {
      this.news[idx].published = !this.news[idx].published;
      saveStorage(STORAGE_KEYS.NEWS, this.news);
      this.logAction(currentUser, 'TOGGLE_NEWS', this.news[idx].title, `Status: ${this.news[idx].published ? 'Published' : 'Draft'}`);
      this.notify();
    }
  }

  // --- ATTENDANCE METHODS ---
  public getAttendanceForStudent(studentId: string): StudentAttendance[] {
    return this.attendance.filter(
      (att) => att.studentId.trim().toUpperCase() === studentId.trim().toUpperCase()
    );
  }

  public getAttendanceForClassAndDate(classSection: string, date: string): StudentAttendance[] {
    // Get students in this class section
    const studentIds = this.students
      .filter((st) => st.classSection === classSection)
      .map((st) => st.studentId);
    
    return this.attendance.filter((att) => att.date === date && studentIds.includes(att.studentId));
  }

  public markStudentAttendance(
    currentUser: UserProfile | null,
    studentId: string,
    date: string,
    status: 'Present' | 'Absent' | 'Late' | 'Leave',
    markedBy: string
  ): StudentAttendance {
    // Only teachers or admins can mark attendance
    if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'TEACHER')) {
      throw new Error("Only teachers or admins are permitted to mark attendance.");
    }

    const student = this.getStudentByUniqueId(studentId);
    if (!student) throw new Error(`Student ${studentId} not found`);

    if (currentUser.role === 'TEACHER') {
      enforceTeacherStudentAccess(currentUser, student);
    }

    const existingIndex = this.attendance.findIndex(
      (att) => att.studentId.toUpperCase() === studentId.toUpperCase() && att.date === date
    );

    const newEntry: StudentAttendance = {
      id: existingIndex !== -1 ? this.attendance[existingIndex].id : `att-${studentId}-${date}`,
      studentId: student.studentId,
      date,
      status,
      markedBy
    };

    if (existingIndex !== -1) {
      this.attendance[existingIndex] = newEntry;
    } else {
      this.attendance = [newEntry, ...this.attendance];
    }

    saveStorage(STORAGE_KEYS.ATTENDANCE, this.attendance);
    this.logAction(currentUser, 'MARK_ATTENDANCE', `${studentId}`, `Status: ${status} for date ${date}`);
    this.notify();
    return newEntry;
  }

  private generateSeedAttendance(students: Student[]): StudentAttendance[] {
    const list: StudentAttendance[] = [];
    const statuses: ('Present' | 'Absent' | 'Late' | 'Leave')[] = [
      'Present', 'Present', 'Present', 'Present', 'Present',
      'Present', 'Present', 'Present', 'Present', 'Present',
      'Late', 'Leave', 'Absent'
    ];
    
    // Seed attendance for the last 30 days (excluding Sundays)
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dayOfWeek = d.getDay(); // 0 is Sunday
      if (dayOfWeek === 0) continue; // Skip Sundays

      const dateStr = d.toISOString().split('T')[0];
      students.forEach((st) => {
        const rand = Math.floor(Math.random() * statuses.length);
        const status = statuses[rand];
        list.push({
          id: `att-${st.studentId}-${dateStr}`,
          studentId: st.studentId,
          date: dateStr,
          status,
          markedBy: 'Sir Muhammad Ali'
        });
      });
    }
    return list;
  }

  // --- AUDIT LOGS METHODS ---
  public getAuditLogs(currentUser: UserProfile | null): AuditLog[] {
    enforceAdmin(currentUser, 'access administrative audit logs');
    return this.auditLogs;
  }

  // --- ADMINISTRATIVE UTILITIES ---
  public clearAllData(currentUser: UserProfile | null): void {
    enforceAdmin(currentUser, 'reset the school database');
    this.students = [];
    this.teachers = [];
    this.results = [];
    this.remarks = [];
    this.progress = [];
    this.timetable = [];
    this.attendance = [];

    saveStorage(STORAGE_KEYS.STUDENTS, this.students);
    saveStorage(STORAGE_KEYS.TEACHERS, this.teachers);
    saveStorage(STORAGE_KEYS.RESULTS, this.results);
    saveStorage(STORAGE_KEYS.REMARKS, this.remarks);
    saveStorage(STORAGE_KEYS.PROGRESS, this.progress);
    saveStorage(STORAGE_KEYS.TIMETABLE, this.timetable);
    saveStorage(STORAGE_KEYS.ATTENDANCE, this.attendance);

    this.logAction(currentUser, 'RESET_DATABASE', 'SCHOOL_REGISTRY', 'Cleared all student, teacher, exam, and attendance records');
    this.notify();
  }

  public loadDemoData(currentUser: UserProfile | null): void {
    enforceAdmin(currentUser, 'seed the school database');
    
    // Seed Sample Teachers
    this.teachers = [
      {
        id: 'tch-001',
        name: 'Sir Muhammad Ali',
        email: 'ali.math@fgps.edu.pk',
        assignedClasses: ['6-A', '6-B', '7-A'],
        assignedSubjects: ['Mathematics', 'English'],
        phone: '+92 300 1234567',
        qualification: 'M.Sc Mathematics (Peshawar University)',
        joinDate: '2018-09-01'
      },
      {
        id: 'tch-002',
        name: 'Sir Shahzad Khattak',
        email: 'shahzad.science@fgps.edu.pk',
        assignedClasses: ['9-A', '9-B', '10-A'],
        assignedSubjects: ['Physics', 'Chemistry', 'Biology', 'Computer Science'],
        phone: '+92 321 7654321',
        qualification: 'M.Phil Physics',
        joinDate: '2016-03-15'
      }
    ];

    // Seed Sample Students
    this.students = [
      {
        id: 'stu-6a-001',
        studentId: '950123',
        name: 'Ahmad Khan',
        guardianName: 'Tariq Khan',
        classId: '6',
        section: 'A',
        classSection: '6-A',
        rollNumber: '01',
        dateOfBirth: '2014-05-12',
        admissionDate: '2020-04-01',
        academicSession: '2025-2026',
        photoUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
        subjects: ['Mathematics', 'English', 'Urdu', 'General Science', 'Computer Studies', 'Islamic Studies'],
        academicProgress: 'Outstanding',
        status: 'active',
        verifiedPin: '1234',
        password: 'student123',
        address: 'Saddar, Peshawar Cantt',
        phoneNumber: '+92 333 9876543'
      },
      {
        id: 'stu-6a-002',
        studentId: '950124',
        name: 'Bilal Ahmed',
        guardianName: 'Kamran Ahmed',
        classId: '6',
        section: 'A',
        classSection: '6-A',
        rollNumber: '02',
        dateOfBirth: '2014-08-22',
        admissionDate: '2020-04-01',
        academicSession: '2025-2026',
        photoUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
        subjects: ['Mathematics', 'English', 'Urdu', 'General Science', 'Computer Studies', 'Islamic Studies'],
        academicProgress: 'Good',
        status: 'active',
        verifiedPin: '1234',
        password: 'student123',
        address: 'Khyber Road, Peshawar Cantt',
        phoneNumber: '+92 345 1122334'
      },
      {
        id: 'stu-9a-001',
        studentId: '950125',
        name: 'Zubair Khattak',
        guardianName: 'Shaukat Khattak',
        classId: '9',
        section: 'A',
        classSection: '9-A',
        rollNumber: '01',
        dateOfBirth: '2011-11-04',
        admissionDate: '2021-04-01',
        academicSession: '2025-2026',
        photoUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80',
        subjects: ['Mathematics', 'English', 'Urdu', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Islamic Studies'],
        academicProgress: 'Excellent',
        status: 'active',
        verifiedPin: '1234',
        password: 'student123',
        address: 'Defense Colony, Peshawar',
        phoneNumber: '+92 312 9988776'
      }
    ];

    // Seed Sample Results
    this.results = [
      {
        id: 'res-001',
        studentId: '950123',
        studentName: 'Ahmad Khan',
        classSection: '6-A',
        examName: 'First Term',
        academicSession: '2025-2026',
        scores: [
          { subjectName: 'Mathematics', obtainedMarks: 95, totalMarks: 100, grade: 'A+', remarks: 'Outstanding performance!' },
          { subjectName: 'English', obtainedMarks: 88, totalMarks: 100, grade: 'A', remarks: 'Very active in class' },
          { subjectName: 'Urdu', obtainedMarks: 82, totalMarks: 100, grade: 'A', remarks: 'Good written skills' },
          { subjectName: 'General Science', obtainedMarks: 91, totalMarks: 100, grade: 'A+', remarks: 'Excellent science concept' },
          { subjectName: 'Computer Studies', obtainedMarks: 96, totalMarks: 100, grade: 'A+', remarks: 'Excellent coding skills' },
          { subjectName: 'Islamic Studies', obtainedMarks: 90, totalMarks: 100, grade: 'A+', remarks: 'Keep it up' }
        ],
        totalObtained: 542,
        totalMax: 600,
        percentage: 90.3,
        grade: 'A+',
        position: '1st',
        status: 'Pass',
        enteredByTeacherId: 'tch-001',
        enteredByTeacherName: 'Sir Muhammad Ali',
        remarks: 'Ahmad has displayed immense dedication this term. First in class!',
        createdAt: '2026-06-15'
      },
      {
        id: 'res-002',
        studentId: '950124',
        studentName: 'Bilal Ahmed',
        classSection: '6-A',
        examName: 'First Term',
        academicSession: '2025-2026',
        scores: [
          { subjectName: 'Mathematics', obtainedMarks: 74, totalMarks: 100, grade: 'B', remarks: 'Needs more practice' },
          { subjectName: 'English', obtainedMarks: 80, totalMarks: 100, grade: 'A', remarks: 'Good progress' },
          { subjectName: 'Urdu', obtainedMarks: 78, totalMarks: 100, grade: 'B+', remarks: 'Participates well' },
          { subjectName: 'General Science', obtainedMarks: 82, totalMarks: 100, grade: 'A', remarks: 'Good science understanding' },
          { subjectName: 'Computer Studies', obtainedMarks: 85, totalMarks: 100, grade: 'A', remarks: 'Very attentive' },
          { subjectName: 'Islamic Studies', obtainedMarks: 88, totalMarks: 100, grade: 'A', remarks: 'Good performance' }
        ],
        totalObtained: 487,
        totalMax: 600,
        percentage: 81.2,
        grade: 'A',
        position: '4th',
        status: 'Pass',
        enteredByTeacherId: 'tch-001',
        enteredByTeacherName: 'Sir Muhammad Ali',
        remarks: 'A solid performance. With a bit more effort in mathematics, Bilal can score even higher.',
        createdAt: '2026-06-15'
      },
      {
        id: 'res-003',
        studentId: '950125',
        studentName: 'Zubair Khattak',
        classSection: '9-A',
        examName: 'First Term',
        academicSession: '2025-2026',
        scores: [
          { subjectName: 'Mathematics', obtainedMarks: 88, totalMarks: 100, grade: 'A', remarks: 'Strong algebra skills' },
          { subjectName: 'English', obtainedMarks: 84, totalMarks: 100, grade: 'A', remarks: 'Excellent essays' },
          { subjectName: 'Urdu', obtainedMarks: 75, totalMarks: 100, grade: 'B+', remarks: 'Work on Urdu grammar' },
          { subjectName: 'Physics', obtainedMarks: 92, totalMarks: 100, grade: 'A+', remarks: 'Brilliant conceptual grasp' },
          { subjectName: 'Chemistry', obtainedMarks: 86, totalMarks: 100, grade: 'A', remarks: 'Great practical reports' },
          { subjectName: 'Biology', obtainedMarks: 80, totalMarks: 100, grade: 'A', remarks: 'Good drawings and memory' },
          { subjectName: 'Computer Science', obtainedMarks: 95, totalMarks: 100, grade: 'A+', remarks: 'Excellent logical skills' },
          { subjectName: 'Islamic Studies', obtainedMarks: 85, totalMarks: 100, grade: 'A', remarks: 'Very well done' }
        ],
        totalObtained: 690,
        totalMax: 800,
        percentage: 86.2,
        grade: 'A',
        position: '2nd',
        status: 'Pass',
        enteredByTeacherId: 'tch-002',
        enteredByTeacherName: 'Sir Shahzad Khattak',
        remarks: 'Zubair has been highly focused on science subjects. Exceptional term!',
        createdAt: '2026-06-15'
      }
    ];

    // Seed Sample Remarks
    this.remarks = [
      {
        id: 'rmk-001',
        studentId: '950123',
        studentName: 'Ahmad Khan',
        classSection: '6-A',
        teacherId: 'tch-001',
        teacherName: 'Sir Muhammad Ali',
        subject: 'Mathematics',
        remark: 'Ahmad is extremely quick at resolving fractions. Excellent focus!',
        createdAt: '2026-07-28'
      },
      {
        id: 'rmk-002',
        studentId: '950125',
        studentName: 'Zubair Khattak',
        classSection: '9-A',
        teacherId: 'tch-002',
        teacherName: 'Sir Shahzad Khattak',
        subject: 'Physics',
        remark: 'Zubair did exceptionally well in the Kinematics lab. Highly creative mind.',
        createdAt: '2026-08-01'
      }
    ];

    this.progress = [
      {
        id: 'prg-001',
        studentId: '950123',
        studentName: 'Ahmad Khan',
        classSection: '6-A',
        teacherId: 'tch-001',
        teacherName: 'Sir Muhammad Ali',
        subject: 'Mathematics',
        progressStatus: 'Outstanding',
        note: 'Perfect scores in weekly tests and very helpful peer support.',
        date: '2026-08-02'
      }
    ];

    this.timetable = [
      { id: 'tt-1', day: 'Monday', startTime: '08:00', endTime: '08:45', classSection: '6-A', subject: 'Mathematics', teacherId: 'tch-001', teacherName: 'Sir Muhammad Ali', room: 'Room 101' },
      { id: 'tt-2', day: 'Monday', startTime: '08:45', endTime: '09:30', classSection: '6-A', subject: 'English', teacherId: 'tch-001', teacherName: 'Sir Muhammad Ali', room: 'Room 101' },
      { id: 'tt-3', day: 'Monday', startTime: '09:30', endTime: '10:15', classSection: '6-A', subject: 'Urdu', teacherId: 'tch-003', teacherName: 'Sir Tariq Mahmood', room: 'Room 101' },
      { id: 'tt-4', day: 'Monday', startTime: '10:45', endTime: '11:30', classSection: '6-A', subject: 'General Science', teacherId: 'tch-004', teacherName: 'Sir Rashid Khan', room: 'Room 101' },
      { id: 'tt-5', day: 'Monday', startTime: '11:30', endTime: '12:15', classSection: '6-A', subject: 'Computer Studies', teacherId: 'tch-005', teacherName: 'Sir Bilal Ahmed', room: 'Room 101' },
      
      { id: 'tt-6', day: 'Tuesday', startTime: '08:00', endTime: '08:45', classSection: '6-A', subject: 'Mathematics', teacherId: 'tch-001', teacherName: 'Sir Muhammad Ali', room: 'Room 101' },
      { id: 'tt-7', day: 'Tuesday', startTime: '08:45', endTime: '09:30', classSection: '6-A', subject: 'General Science', teacherId: 'tch-004', teacherName: 'Sir Rashid Khan', room: 'Room 101' },
      { id: 'tt-8', day: 'Tuesday', startTime: '09:30', endTime: '10:15', classSection: '6-A', subject: 'Islamic Studies', teacherId: 'tch-003', teacherName: 'Sir Tariq Mahmood', room: 'Room 101' },
      
      { id: 'tt-9', day: 'Wednesday', startTime: '08:00', endTime: '08:45', classSection: '6-A', subject: 'English', teacherId: 'tch-001', teacherName: 'Sir Muhammad Ali', room: 'Room 101' },
      { id: 'tt-10', day: 'Wednesday', startTime: '08:45', endTime: '09:30', classSection: '6-A', subject: 'Mathematics', teacherId: 'tch-001', teacherName: 'Sir Muhammad Ali', room: 'Room 101' },
      
      // 9-A
      { id: 'tt-11', day: 'Monday', startTime: '08:00', endTime: '08:45', classSection: '9-A', subject: 'Physics', teacherId: 'tch-002', teacherName: 'Sir Shahzad Khattak', room: 'Lab 1' },
      { id: 'tt-12', day: 'Monday', startTime: '08:45', endTime: '09:30', classSection: '9-A', subject: 'Chemistry', teacherId: 'tch-002', teacherName: 'Sir Shahzad Khattak', room: 'Lab 2' },
      { id: 'tt-13', day: 'Monday', startTime: '09:30', endTime: '10:15', classSection: '9-A', subject: 'Mathematics', teacherId: 'tch-002', teacherName: 'Sir Shahzad Khattak', room: 'Room 202' }
    ];

    this.attendance = this.generateSeedAttendance(this.students);

    saveStorage(STORAGE_KEYS.STUDENTS, this.students);
    saveStorage(STORAGE_KEYS.TEACHERS, this.teachers);
    saveStorage(STORAGE_KEYS.RESULTS, this.results);
    saveStorage(STORAGE_KEYS.REMARKS, this.remarks);
    saveStorage(STORAGE_KEYS.PROGRESS, this.progress);
    saveStorage(STORAGE_KEYS.TIMETABLE, this.timetable);
    saveStorage(STORAGE_KEYS.ATTENDANCE, this.attendance);

    this.logAction(currentUser, 'SEED_DATABASE', 'SCHOOL_REGISTRY', 'Loaded all sample academic records & test grades');
    this.notify();
  }
}

export const store = new SchoolDataStore();
