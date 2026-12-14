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
  UserProfile,
  StudentAttendance,
  PublicResultCard,
  AcademicProgressStatus,
} from '../types';
import { ALL_CLASS_SECTIONS, INITIAL_ANNOUNCEMENTS } from './initialData';
import {
  canTeacherAccessStudent,
  enforceAdmin,
  enforceTeacherClassAccess,
  enforceRemarkEdit,
  AccessDeniedError,
  enforceDiaryAccess,
} from './security';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from './firebase';

function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  return (cleaned || `${fallbackPrefix}-${Date.now()}`).slice(0, 128);
}

function clampStr(val: string | undefined, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function formatDateValue(val: unknown, fallback?: string): string {
  if (typeof val === 'string' && val.trim()) return val;
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString().split('T')[0];
  }
  return fallback || new Date().toISOString().split('T')[0];
}

function formatDateTimeValue(val: unknown, fallback?: string): string {
  if (typeof val === 'string' && val.trim()) return val;
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toLocaleString('en-US', { timeZone: 'Asia/Karachi' });
  }
  return fallback || new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' });
}

export async function hashVerificationValue(value: string): Promise<string> {
  const clean = value.trim();
  if (!clean) return '';
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(clean);
    const digest = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return clean;
}

class SchoolDataStore {
  private students: Student[] = [];
  private teachers: Teacher[] = [];
  private classes: ClassSection[] = ALL_CLASS_SECTIONS;
  private results: ExamResult[] = [];
  private remarks: TeacherRemark[] = [];
  private progress: StudentProgressEntry[] = [];
  private timetable: TimetableEntry[] = [];
  private news: Announcement[] = INITIAL_ANNOUNCEMENTS;
  private auditLogs: AuditLog[] = [];
  private attendance: StudentAttendance[] = [];

  private listeners: Set<() => void> = new Set();
  private publicUnsubs: Unsubscribe[] = [];
  private roleUnsubs: Unsubscribe[] = [];
  private newsUnsub: Unsubscribe | null = null;
  private activeAuthKey = 'ANON';
  private classesBootstrapped = false;

  constructor() {
    this.setupPublicClassesListener();
    this.setupNewsListener(false);
  }

  private setupPublicClassesListener(): void {
    this.publicUnsubs.forEach((u) => u());
    this.publicUnsubs = [];

    const classesQuery = query(collection(db, 'classes'), limit(20));
    const unsubClasses = onSnapshot(
      classesQuery,
      (snapshot) => {
        if (!snapshot.empty) {
          this.classes = snapshot.docs.map((d) => d.data() as ClassSection);
        } else {
          this.classes = ALL_CLASS_SECTIONS;
        }
        this.notify();
      },
      (error) => {
        console.error('Classes listener error:', error);
      }
    );
    this.publicUnsubs.push(unsubClasses);
  }

  private setupNewsListener(includeDrafts: boolean): void {
    if (this.newsUnsub) {
      this.newsUnsub();
      this.newsUnsub = null;
    }

    const newsQuery = includeDrafts
      ? query(collection(db, 'news'), limit(50))
      : query(collection(db, 'news'), where('published', '==', true), limit(50));

    this.newsUnsub = onSnapshot(
      newsQuery,
      (snapshot) => {
        if (!snapshot.empty) {
          this.news = snapshot.docs.map((d) => {
            const raw = d.data();
            return {
              id: raw.id || d.id,
              title: raw.title,
              description: raw.description,
              image: raw.image,
              published: Boolean(raw.published),
              createdAt: raw.displayDate || formatDateValue(raw.createdAt),
              displayDate: raw.displayDate,
              category: raw.category,
              author: raw.author,
            } as Announcement;
          });
        } else if (!includeDrafts) {
          this.news = INITIAL_ANNOUNCEMENTS;
        } else {
          this.news = [];
        }
        this.notify();
      },
      (error) => {
        if (includeDrafts && !auth.currentUser) return;
        console.error('News listener error:', error);
      }
    );
  }

  public setAuthContext(user: UserProfile | null, authReady: boolean): void {
    const nextKey = authReady && user ? `${user.uid}:${user.role}:${user.studentId || ''}:${user.classSection || ''}` : 'ANON';
    if (nextKey === this.activeAuthKey) return;
    this.activeAuthKey = nextKey;

    this.roleUnsubs.forEach((u) => u());
    this.roleUnsubs = [];

    if (!authReady || !user || user.role === 'PENDING') {
      this.students = [];
      this.teachers = [];
      this.results = [];
      this.remarks = [];
      this.progress = [];
      this.timetable = [];
      this.attendance = [];
      this.auditLogs = [];
      this.setupNewsListener(false);
      this.notify();
      return;
    }

    this.setupNewsListener(user.role === 'ADMIN');

    if (user.role === 'ADMIN') {
      void this.ensureDefaultClasses(user);
      this.attachAdminOrTeacherListeners(user.role === 'ADMIN');
    } else if (user.role === 'TEACHER') {
      this.attachAdminOrTeacherListeners(false);
    } else if (user.role === 'STUDENT') {
      this.attachStudentListeners(user);
    }
  }

  private async ensureDefaultClasses(adminUser: UserProfile): Promise<void> {
    if (this.classesBootstrapped) return;
    this.classesBootstrapped = true;
    try {
      const existing = await getDocs(query(collection(db, 'classes'), limit(1)));
      if (existing.empty) {
        const batch = writeBatch(db);
        ALL_CLASS_SECTIONS.forEach((cls) => {
          batch.set(doc(db, 'classes', cls.id), {
            ...cls,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
        await this.logAction(adminUser, 'INIT_CLASSES', 'CLASSES_6A_TO_10B', 'Initialized 10 default class sections');
      }
    } catch (error) {
      console.warn('Could not initialize default classes:', error);
    }
  }

  private attachAdminOrTeacherListeners(isAdminUser: boolean): void {
    const onErr = (col: string) => (error: unknown) => {
      if (!auth.currentUser) return;
      handleFirestoreError(error, OperationType.LIST, col);
    };

    this.roleUnsubs.push(
      onSnapshot(
        query(collection(db, 'students'), limit(150)),
        (snap) => {
          this.students = snap.docs.map((d) => d.data() as Student);
          this.notify();
        },
        onErr('students')
      ),
      onSnapshot(
        query(collection(db, 'teachers'), limit(50)),
        (snap) => {
          this.teachers = snap.docs.map((d) => d.data() as Teacher);
          this.notify();
        },
        onErr('teachers')
      ),
      onSnapshot(
        query(collection(db, 'results'), limit(200)),
        (snap) => {
          this.results = snap.docs.map((d) => {
            const r = d.data();
            return {
              ...r,
              createdAt: r.displayDate || formatDateValue(r.createdAt),
            } as ExamResult;
          });
          this.notify();
        },
        onErr('results')
      ),
      onSnapshot(
        query(collection(db, 'remarks'), limit(200)),
        (snap) => {
          this.remarks = snap.docs.map((d) => {
            const r = d.data();
            return {
              ...r,
              createdAt: r.displayDate || formatDateTimeValue(r.createdAt),
            } as TeacherRemark;
          });
          this.notify();
        },
        onErr('remarks')
      ),
      onSnapshot(
        query(collection(db, 'progress'), limit(200)),
        (snap) => {
          this.progress = snap.docs.map((d) => d.data() as StudentProgressEntry);
          this.notify();
        },
        onErr('progress')
      ),
      onSnapshot(
        query(collection(db, 'timetables'), limit(200)),
        (snap) => {
          this.timetable = snap.docs.map((d) => d.data() as TimetableEntry);
          this.notify();
        },
        onErr('timetables')
      ),
      onSnapshot(
        query(collection(db, 'attendance'), limit(300)),
        (snap) => {
          this.attendance = snap.docs.map((d) => d.data() as StudentAttendance);
          this.notify();
        },
        onErr('attendance')
      )
    );

    if (isAdminUser) {
      this.roleUnsubs.push(
        onSnapshot(
          query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(100)),
          (snap) => {
            this.auditLogs = snap.docs.map((d) => d.data() as AuditLog);
            this.notify();
          },
          onErr('auditLogs')
        )
      );
    }
  }

  private attachStudentListeners(user: UserProfile): void {
    const onErr = (col: string) => (error: unknown) => {
      if (!auth.currentUser) return;
      handleFirestoreError(error, OperationType.LIST, col);
    };

    if (user.studentId) {
      const stId = user.studentId;
      this.roleUnsubs.push(
        onSnapshot(
          query(collection(db, 'students'), where('studentId', '==', stId), limit(5)),
          (snap) => {
            this.students = snap.docs.map((d) => d.data() as Student);
            this.notify();
          },
          onErr('students')
        ),
        onSnapshot(
          query(collection(db, 'results'), where('studentId', '==', stId), limit(50)),
          (snap) => {
            this.results = snap.docs.map((d) => {
              const r = d.data();
              return {
                ...r,
                createdAt: r.displayDate || formatDateValue(r.createdAt),
              } as ExamResult;
            });
            this.notify();
          },
          onErr('results')
        ),
        onSnapshot(
          query(collection(db, 'remarks'), where('studentId', '==', stId), limit(50)),
          (snap) => {
            this.remarks = snap.docs.map((d) => {
              const r = d.data();
              return {
                ...r,
                createdAt: r.displayDate || formatDateTimeValue(r.createdAt),
              } as TeacherRemark;
            });
            this.notify();
          },
          onErr('remarks')
        ),
        onSnapshot(
          query(collection(db, 'progress'), where('studentId', '==', stId), limit(50)),
          (snap) => {
            this.progress = snap.docs.map((d) => d.data() as StudentProgressEntry);
            this.notify();
          },
          onErr('progress')
        ),
        onSnapshot(
          query(collection(db, 'attendance'), where('studentId', '==', stId), limit(100)),
          (snap) => {
            this.attendance = snap.docs.map((d) => d.data() as StudentAttendance);
            this.notify();
          },
          onErr('attendance')
        )
      );
    }

    if (user.classSection) {
      this.roleUnsubs.push(
        onSnapshot(
          query(collection(db, 'timetables'), where('classSection', '==', user.classSection), limit(60)),
          (snap) => {
            this.timetable = snap.docs.map((d) => d.data() as TimetableEntry);
            this.notify();
          },
          onErr('timetables')
        )
      );
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn());
  }

  private async logAction(
    user: UserProfile | null,
    action: string,
    target: string,
    details?: string
  ): Promise<void> {
    const uid = auth.currentUser?.uid || user?.uid;
    if (!uid || !user || (user.role !== 'ADMIN' && user.role !== 'TEACHER')) {
      return;
    }

    const logId = sanitizeId(`log-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    const timestampStr = new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' });
    const logPayload = stripUndefined({
      id: logId,
      user: clampStr(`${user.name} (${user.role})`, 160),
      userRole: user.role,
      userId: uid,
      action: clampStr(action, 64),
      target: clampStr(target, 160),
      details: details ? clampStr(details, 500) : undefined,
      timestamp: clampStr(timestampStr, 64),
      createdAt: serverTimestamp(),
    });

    try {
      await setDoc(doc(db, 'auditLogs', logId), logPayload);
    } catch (error) {
      console.warn('Audit log write skipped/failed:', error);
    }
  }

  // --- PUBLIC RESULT VERIFICATION (DIRECT GET ONLY) ---
  public async fetchPublicResultByStudentId(studentId: string): Promise<PublicResultCard | null> {
    const cleanId = sanitizeId(studentId.trim().toUpperCase(), 'stu');
    if (!cleanId) return null;
    try {
      const snap = await getDoc(doc(db, 'public_results', cleanId));
      if (!snap.exists()) return null;
      return snap.data() as PublicResultCard;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `public_results/${cleanId}`);
    }
  }

  // --- STUDENT METHODS ---
  public getStudents(currentUser: UserProfile | null): Student[] {
    if (!currentUser) return [];
    if (currentUser.role === 'ADMIN') return this.students;
    if (currentUser.role === 'TEACHER') {
      const allowedSections = currentUser.assignedClasses || [];
      return this.students.filter((st) => allowedSections.includes(st.classSection));
    }
    if (currentUser.role === 'STUDENT' && currentUser.studentId) {
      return this.students.filter((st) => st.studentId === currentUser.studentId);
    }
    return [];
  }

  public getStudentsForDiary(currentUser: UserProfile | null, classSection?: string): Student[] {
    if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'TEACHER')) {
      throw new AccessDeniedError('ACCESS DENIED: Only Administrator or Teacher can view diary records.');
    }
    if (classSection) {
      return this.students.filter((st) => st.classSection === classSection);
    }
    return this.students;
  }

  public getStudentByUniqueId(studentId: string): Student | undefined {
    const clean = studentId.trim().toUpperCase();
    return this.students.find(
      (st) => st.id.toUpperCase() === clean || st.studentId.trim().toUpperCase() === clean
    );
  }

  public generateUniqueStudentId(): string {
    for (let attempts = 0; attempts < 1000; attempts++) {
      const idStr = String(Math.floor(100000 + Math.random() * 900000));
      if (!this.students.some((st) => st.studentId === idStr)) {
        return idStr;
      }
    }
    return String(950000 + this.students.length + 1);
  }

  public async addStudent(
    currentUser: UserProfile | null,
    studentData: Omit<Student, 'id' | 'studentId'> & { customStudentId?: string }
  ): Promise<Student> {
    enforceAdmin(currentUser, 'create a new student profile');

    const generatedId = sanitizeId(
      (studentData.customStudentId || this.generateUniqueStudentId()).toUpperCase(),
      '950'
    );

    if (this.students.some((st) => st.studentId.toUpperCase() === generatedId)) {
      throw new Error(`Student ID ${generatedId} already exists. Student IDs must be unique.`);
    }

    const cleanSubjects = (studentData.subjects || []).slice(0, 20).map((s) => clampStr(s, 64)).filter(Boolean);
    const cleanEmail = studentData.email ? clampStr(studentData.email.toLowerCase(), 120) : undefined;

    const newStudent: Student = {
      id: generatedId,
      studentId: generatedId,
      name: clampStr(studentData.name, 120),
      guardianName: clampStr(studentData.guardianName, 120),
      classId: clampStr(studentData.classId, 16),
      section: clampStr(studentData.section, 8),
      classSection: clampStr(studentData.classSection, 16),
      rollNumber: clampStr(studentData.rollNumber, 32),
      dateOfBirth: clampStr(studentData.dateOfBirth, 32),
      admissionDate: clampStr(studentData.admissionDate, 32),
      academicSession: clampStr(studentData.academicSession, 32),
      photoUrl: (studentData.photoUrl || '').slice(0, 80000),
      subjects: cleanSubjects,
      academicProgress: studentData.academicProgress || 'Good',
      progressNotes: studentData.progressNotes ? clampStr(studentData.progressNotes, 1000) : undefined,
      status: studentData.status || 'active',
      address: studentData.address ? clampStr(studentData.address, 300) : undefined,
      phoneNumber: studentData.phoneNumber ? clampStr(studentData.phoneNumber, 32) : undefined,
      verifiedPin: studentData.verifiedPin ? clampStr(studentData.verifiedPin, 32) : undefined,
      email: cleanEmail,
    };

    const dobHash = newStudent.dateOfBirth ? await hashVerificationValue(newStudent.dateOfBirth) : undefined;
    const pinHash = newStudent.verifiedPin ? await hashVerificationValue(newStudent.verifiedPin) : undefined;

    const batch = writeBatch(db);
    batch.set(
      doc(db, 'students', generatedId),
      stripUndefined({
        ...newStudent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    batch.set(
      doc(db, 'public_results', generatedId),
      stripUndefined({
        studentId: newStudent.studentId,
        studentName: newStudent.name,
        guardianName: newStudent.guardianName,
        classSection: newStudent.classSection,
        rollNumber: newStudent.rollNumber,
        academicSession: newStudent.academicSession,
        photoUrl: newStudent.photoUrl || undefined,
        progressNotes: newStudent.progressNotes || undefined,
        dobHash: dobHash || undefined,
        pinHash: pinHash || undefined,
        exams: [],
        updatedAt: serverTimestamp(),
      })
    );

    try {
      await batch.commit();
      await this.logAction(
        currentUser,
        'CREATE_STUDENT',
        `${newStudent.studentId} (${newStudent.name})`,
        `Added to Class ${newStudent.classSection}`
      );
      return newStudent;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `students/${generatedId}`);
    }
  }

  public async updateStudent(
    currentUser: UserProfile | null,
    studentId: string,
    updates: Partial<Student>
  ): Promise<Student> {
    const existingStudent = this.getStudentByUniqueId(studentId);
    if (!existingStudent) throw new Error('Student not found.');

    if (currentUser?.role === 'TEACHER') {
      if (!canTeacherAccessStudent(currentUser, existingStudent)) {
        throw new AccessDeniedError(`ACCESS DENIED: You are not assigned to Class ${existingStudent.classSection}.`);
      }
      const teacherPayload = stripUndefined({
        academicProgress: updates.academicProgress ?? existingStudent.academicProgress,
        progressNotes:
          updates.progressNotes !== undefined
            ? clampStr(updates.progressNotes, 1000)
            : existingStudent.progressNotes,
        updatedAt: serverTimestamp(),
      });
      try {
        await updateDoc(doc(db, 'students', existingStudent.id), teacherPayload);
        await this.syncPublicResultStudentFields(existingStudent, {
          progressNotes: teacherPayload.progressNotes as string | undefined,
        });
        return { ...existingStudent, ...updates };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `students/${existingStudent.id}`);
      }
    }

    enforceAdmin(currentUser, 'update student profile');

    const cleanSubjects = updates.subjects
      ? updates.subjects.slice(0, 20).map((s) => clampStr(s, 64)).filter(Boolean)
      : existingStudent.subjects;

    const merged: Student = {
      ...existingStudent,
      ...updates,
      id: existingStudent.id,
      studentId: existingStudent.studentId,
      name: clampStr(updates.name ?? existingStudent.name, 120),
      guardianName: clampStr(updates.guardianName ?? existingStudent.guardianName, 120),
      classId: clampStr(updates.classId ?? existingStudent.classId, 16),
      section: clampStr(updates.section ?? existingStudent.section, 8),
      classSection: clampStr(updates.classSection ?? existingStudent.classSection, 16),
      rollNumber: clampStr(updates.rollNumber ?? existingStudent.rollNumber, 32),
      dateOfBirth: clampStr(updates.dateOfBirth ?? existingStudent.dateOfBirth, 32),
      admissionDate: clampStr(updates.admissionDate ?? existingStudent.admissionDate, 32),
      academicSession: clampStr(updates.academicSession ?? existingStudent.academicSession, 32),
      photoUrl: (updates.photoUrl ?? existingStudent.photoUrl ?? '').slice(0, 80000),
      subjects: cleanSubjects,
      progressNotes:
        updates.progressNotes !== undefined
          ? clampStr(updates.progressNotes, 1000)
          : existingStudent.progressNotes,
      verifiedPin:
        updates.verifiedPin !== undefined
          ? clampStr(updates.verifiedPin, 32)
          : existingStudent.verifiedPin,
      email:
        updates.email !== undefined
          ? updates.email
            ? clampStr(updates.email.toLowerCase(), 120)
            : undefined
          : existingStudent.email,
    };

    const adminUpdate = stripUndefined({
      name: merged.name,
      photoUrl: merged.photoUrl || undefined,
      guardianName: merged.guardianName,
      classId: merged.classId,
      section: merged.section,
      classSection: merged.classSection,
      rollNumber: merged.rollNumber,
      dateOfBirth: merged.dateOfBirth,
      admissionDate: merged.admissionDate,
      academicSession: merged.academicSession,
      subjects: merged.subjects,
      academicProgress: merged.academicProgress,
      progressNotes: merged.progressNotes,
      status: merged.status,
      address: merged.address,
      phoneNumber: merged.phoneNumber,
      verifiedPin: merged.verifiedPin,
      email: merged.email,
      updatedAt: serverTimestamp(),
    });

    try {
      await updateDoc(doc(db, 'students', existingStudent.id), adminUpdate);
      await this.syncPublicResultStudentFields(merged);
      await this.logAction(
        currentUser,
        'UPDATE_STUDENT',
        `${merged.studentId} (${merged.name})`,
        'Updated profile fields'
      );
      return merged;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `students/${existingStudent.id}`);
    }
  }

  private async syncPublicResultStudentFields(
    student: Student,
    extra?: { progressNotes?: string }
  ): Promise<void> {
    const pubRef = doc(db, 'public_results', student.studentId);
    const snap = await getDoc(pubRef);
    const dobHash = student.dateOfBirth ? await hashVerificationValue(student.dateOfBirth) : undefined;
    const pinHash = student.verifiedPin ? await hashVerificationValue(student.verifiedPin) : undefined;

    if (snap.exists()) {
      await updateDoc(
        pubRef,
        stripUndefined({
          studentName: student.name,
          guardianName: student.guardianName,
          classSection: student.classSection,
          rollNumber: student.rollNumber,
          academicSession: student.academicSession,
          photoUrl: student.photoUrl || undefined,
          progressNotes: extra?.progressNotes ?? student.progressNotes,
          dobHash: dobHash || undefined,
          pinHash: pinHash || undefined,
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await setDoc(
        pubRef,
        stripUndefined({
          studentId: student.studentId,
          studentName: student.name,
          guardianName: student.guardianName,
          classSection: student.classSection,
          rollNumber: student.rollNumber,
          academicSession: student.academicSession,
          photoUrl: student.photoUrl || undefined,
          progressNotes: extra?.progressNotes ?? student.progressNotes,
          dobHash: dobHash || undefined,
          pinHash: pinHash || undefined,
          exams: [],
          updatedAt: serverTimestamp(),
        })
      );
    }
  }

  public async deleteStudent(currentUser: UserProfile | null, studentId: string): Promise<void> {
    enforceAdmin(currentUser, 'delete a student record');
    const target = this.getStudentByUniqueId(studentId);
    if (!target) return;

    const batch = writeBatch(db);
    batch.delete(doc(db, 'students', target.id));
    batch.delete(doc(db, 'public_results', target.studentId));
    try {
      await batch.commit();
      await this.logAction(
        currentUser,
        'DELETE_STUDENT',
        `${target.studentId} (${target.name})`,
        'Removed profile from Firestore registry'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `students/${target.id}`);
    }
  }

  // --- TEACHER METHODS ---
  public getTeachers(currentUser: UserProfile | null): Teacher[] {
    if (!currentUser) {
      throw new AccessDeniedError('ACCESS DENIED: Authentication required.');
    }
    if (currentUser.role !== 'ADMIN' && currentUser.role !== 'TEACHER') {
      throw new AccessDeniedError('ACCESS DENIED: Only Administrator or Teacher can view teacher records.');
    }
    return this.teachers;
  }

  public async addTeacher(
    currentUser: UserProfile | null,
    teacherData: Omit<Teacher, 'id'>
  ): Promise<Teacher> {
    enforceAdmin(currentUser, 'register a new teacher');
    const teacherId = sanitizeId(`tch-${Date.now()}`);
    const newTeacher: Teacher = {
      id: teacherId,
      name: clampStr(teacherData.name, 120),
      email: clampStr(teacherData.email.toLowerCase(), 120),
      assignedClasses: (teacherData.assignedClasses || []).slice(0, 10),
      assignedSubjects: (teacherData.assignedSubjects || []).slice(0, 20),
      phone: teacherData.phone ? clampStr(teacherData.phone, 32) : undefined,
      qualification: teacherData.qualification ? clampStr(teacherData.qualification, 200) : undefined,
      joinDate: teacherData.joinDate ? clampStr(teacherData.joinDate, 32) : new Date().toISOString().split('T')[0],
    };

    try {
      await setDoc(
        doc(db, 'teachers', teacherId),
        stripUndefined({
          ...newTeacher,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await this.logAction(
        currentUser,
        'CREATE_TEACHER',
        `${newTeacher.name} (${newTeacher.email})`,
        `Assigned classes: ${newTeacher.assignedClasses.join(', ')}`
      );
      return newTeacher;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `teachers/${teacherId}`);
    }
  }

  public async updateTeacherAssignments(
    currentUser: UserProfile | null,
    teacherId: string,
    assignedClasses: string[],
    assignedSubjects: string[],
    phone?: string,
    qualification?: string,
    email?: string
  ): Promise<Teacher> {
    enforceAdmin(currentUser, 'change teacher class or subject assignments');
    const existing = this.teachers.find((t) => t.id === teacherId);
    if (!existing) throw new Error('Teacher not found');

    const updated: Teacher = {
      ...existing,
      email: email ? clampStr(email.toLowerCase(), 120) : existing.email,
      assignedClasses: assignedClasses.slice(0, 10),
      assignedSubjects: assignedSubjects.slice(0, 20),
      phone: phone !== undefined ? clampStr(phone, 32) : existing.phone,
      qualification: qualification !== undefined ? clampStr(qualification, 200) : existing.qualification,
    };

    try {
      await updateDoc(
        doc(db, 'teachers', teacherId),
        stripUndefined({
          email: updated.email,
          assignedClasses: updated.assignedClasses,
          assignedSubjects: updated.assignedSubjects,
          phone: updated.phone,
          qualification: updated.qualification,
          updatedAt: serverTimestamp(),
        })
      );

      // Sync linked user profile doc if the teacher has already signed in
      const linkedUsers = await getDocs(
        query(collection(db, 'users'), where('teacherId', '==', teacherId), limit(5))
      );
      if (!linkedUsers.empty) {
        const batch = writeBatch(db);
        linkedUsers.docs.forEach((uDoc) => {
          batch.update(uDoc.ref, {
            assignedClasses: updated.assignedClasses,
            assignedSubjects: updated.assignedSubjects,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      }

      await this.logAction(
        currentUser,
        'UPDATE_TEACHER_ASSIGNMENTS',
        updated.name,
        `Updated assignments (${updated.assignedClasses.join(', ')})`
      );
      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `teachers/${teacherId}`);
    }
  }

  public async deleteTeacher(currentUser: UserProfile | null, teacherId: string): Promise<void> {
    enforceAdmin(currentUser, 'delete a teacher record');
    const target = this.teachers.find((t) => t.id === teacherId);
    if (!target) return;

    try {
      await deleteDoc(doc(db, 'teachers', teacherId));
      await this.logAction(
        currentUser,
        'DELETE_TEACHER',
        `${target.name} (${target.email})`,
        'Removed teacher profile from Firestore'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `teachers/${teacherId}`);
    }
  }

  // --- CLASS SECTION METHODS ---
  public getClassSections(): ClassSection[] {
    return this.classes;
  }

  public getClassSectionById(classSectionId: string): ClassSection | undefined {
    return this.classes.find((cs) => cs.id === classSectionId);
  }

  public async updateClassTeacherName(
    currentUser: UserProfile | null,
    classSectionId: string,
    teacherName: string
  ): Promise<void> {
    enforceAdmin(currentUser, 'change class teacher assignment');
    const existing = this.classes.find((cs) => cs.id === classSectionId);
    if (!existing) throw new Error(`Class section ${classSectionId} not found.`);

    const cleanName = clampStr(teacherName, 120);
    try {
      await setDoc(
        doc(db, 'classes', classSectionId),
        stripUndefined({
          ...existing,
          classTeacherName: cleanName,
          updatedAt: serverTimestamp(),
        })
      );
      await this.logAction(currentUser, 'UPDATE_CLASS_TEACHER', classSectionId, `Assigned Class Teacher: ${cleanName}`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `classes/${classSectionId}`);
    }
  }

  // --- EXAM RESULTS METHODS ---
  public getResultsForStudent(studentId: string): ExamResult[] {
    const clean = studentId.trim().toUpperCase();
    return this.results.filter((res) => res.studentId.trim().toUpperCase() === clean);
  }

  public getResultsForClass(currentUser: UserProfile | null, classSection: string): ExamResult[] {
    enforceTeacherClassAccess(currentUser, classSection);
    return this.results.filter((res) => res.classSection === classSection);
  }

  public async addOrUpdateResult(
    currentUser: UserProfile | null,
    resultData: Omit<ExamResult, 'id' | 'createdAt'>
  ): Promise<ExamResult> {
    enforceTeacherClassAccess(currentUser, resultData.classSection);

    const existing = this.results.find(
      (r) => r.studentId === resultData.studentId && r.examName === resultData.examName
    );
    const resultId = existing ? existing.id : sanitizeId(`res-${resultData.studentId}-${Date.now()}`);
    const displayDate = new Date().toISOString().split('T')[0];
    const actorUid = auth.currentUser?.uid || currentUser?.uid || resultData.enteredByTeacherId;

    const cleanScores = (resultData.scores || []).slice(0, 20).map((s) => ({
      subjectName: clampStr(s.subjectName, 80),
      obtainedMarks: Number(s.obtainedMarks) || 0,
      totalMarks: Math.max(1, Number(s.totalMarks) || 100),
      grade: clampStr(s.grade, 8),
      ...(s.remarks ? { remarks: clampStr(s.remarks, 200) } : {}),
    }));

    const newResult: ExamResult = {
      ...resultData,
      id: resultId,
      scores: cleanScores,
      totalObtained: Number(resultData.totalObtained),
      totalMax: Number(resultData.totalMax),
      percentage: Math.min(100, Math.max(0, Number(resultData.percentage))),
      enteredByTeacherId: actorUid,
      enteredByTeacherName: clampStr(resultData.enteredByTeacherName, 120),
      createdAt: displayDate,
      displayDate,
    };

    const resultDocPayload = stripUndefined({
      id: newResult.id,
      studentId: newResult.studentId,
      studentName: clampStr(newResult.studentName, 120),
      classSection: clampStr(newResult.classSection, 16),
      examName: clampStr(newResult.examName, 80),
      academicSession: clampStr(newResult.academicSession, 32),
      scores: newResult.scores,
      totalObtained: newResult.totalObtained,
      totalMax: newResult.totalMax,
      percentage: newResult.percentage,
      grade: clampStr(newResult.grade, 16),
      position: newResult.position ? clampStr(newResult.position, 16) : undefined,
      status: newResult.status,
      enteredByTeacherId: newResult.enteredByTeacherId,
      enteredByTeacherName: newResult.enteredByTeacherName,
      remarks: newResult.remarks ? clampStr(newResult.remarks, 500) : undefined,
      displayDate,
      updatedAt: serverTimestamp(),
      ...(existing ? {} : { createdAt: serverTimestamp() }),
    });

    try {
      if (existing) {
        await updateDoc(doc(db, 'results', resultId), resultDocPayload);
      } else {
        await setDoc(doc(db, 'results', resultId), resultDocPayload);
      }

      // Sync PII-free public verification card
      const student = this.getStudentByUniqueId(newResult.studentId);
      const pubRef = doc(db, 'public_results', newResult.studentId);
      const pubSnap = await getDoc(pubRef);
      const examSummary = stripUndefined({
        id: newResult.id,
        examName: newResult.examName,
        academicSession: newResult.academicSession,
        scores: newResult.scores,
        totalObtained: newResult.totalObtained,
        totalMax: newResult.totalMax,
        percentage: newResult.percentage,
        grade: newResult.grade,
        position: newResult.position,
        status: newResult.status,
        remarks: newResult.remarks,
        displayDate,
      });

      const currentExams = pubSnap.exists()
        ? ((pubSnap.data().exams as Array<Record<string, unknown>>) || []).filter(
            (e) => e.id !== newResult.id && e.examName !== newResult.examName
          )
        : [];
      const nextExams = [examSummary, ...currentExams].slice(0, 20);

      if (pubSnap.exists()) {
        await updateDoc(pubRef, {
          exams: nextExams,
          updatedAt: serverTimestamp(),
        });
      } else if (student) {
        const dobHash = student.dateOfBirth ? await hashVerificationValue(student.dateOfBirth) : undefined;
        const pinHash = student.verifiedPin ? await hashVerificationValue(student.verifiedPin) : undefined;
        await setDoc(
          pubRef,
          stripUndefined({
            studentId: student.studentId,
            studentName: student.name,
            guardianName: student.guardianName,
            classSection: student.classSection,
            rollNumber: student.rollNumber,
            academicSession: student.academicSession,
            photoUrl: student.photoUrl || undefined,
            progressNotes: student.progressNotes,
            dobHash: dobHash || undefined,
            pinHash: pinHash || undefined,
            exams: nextExams,
            updatedAt: serverTimestamp(),
          })
        );
      }

      await this.logAction(
        currentUser,
        existing ? 'UPDATE_RESULT' : 'ENTER_RESULT',
        `${newResult.studentId} (${newResult.examName})`,
        `Score: ${newResult.percentage}%`
      );
      return newResult;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `results/${resultId}`);
    }
  }

  // --- TEACHER REMARKS METHODS ---
  public getRemarksForStudent(studentId: string): TeacherRemark[] {
    const clean = studentId.trim().toUpperCase();
    return this.remarks.filter((rm) => rm.studentId.trim().toUpperCase() === clean);
  }

  public async addRemark(
    currentUser: UserProfile | null,
    student: Student,
    subject: string,
    remarkText: string
  ): Promise<TeacherRemark> {
    enforceDiaryAccess(currentUser, student);

    const remarkId = sanitizeId(`rmk-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    const displayDate = new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' });
    const teacherUid = auth.currentUser?.uid || currentUser?.uid || 'sys';

    const newRemark: TeacherRemark = {
      id: remarkId,
      studentId: student.studentId,
      studentName: clampStr(student.name, 120),
      classSection: clampStr(student.classSection, 16),
      teacherId: teacherUid,
      teacherName: clampStr(currentUser?.name || 'School Admin', 120),
      subject: clampStr(subject, 80),
      remark: clampStr(remarkText, 1000),
      createdAt: displayDate,
      displayDate,
    };

    try {
      await setDoc(doc(db, 'remarks', remarkId), {
        id: newRemark.id,
        studentId: newRemark.studentId,
        studentName: newRemark.studentName,
        classSection: newRemark.classSection,
        teacherId: newRemark.teacherId,
        teacherName: newRemark.teacherName,
        subject: newRemark.subject,
        remark: newRemark.remark,
        displayDate,
        createdAt: serverTimestamp(),
      });
      await this.logAction(currentUser, 'ADD_REMARK', `${student.studentId} (${student.name})`, `Subject: ${subject}`);
      return newRemark;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `remarks/${remarkId}`);
    }
  }

  public async deleteRemark(currentUser: UserProfile | null, remarkId: string): Promise<void> {
    const remark = this.remarks.find((rm) => rm.id === remarkId);
    if (!remark) return;

    enforceRemarkEdit(currentUser, remark);

    try {
      await deleteDoc(doc(db, 'remarks', remarkId));
      await this.logAction(currentUser, 'DELETE_REMARK', remark.studentId, 'Removed remark');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `remarks/${remarkId}`);
    }
  }

  // --- STUDENT PROGRESS METHODS ---
  public getProgressForStudent(studentId: string): StudentProgressEntry[] {
    const clean = studentId.trim().toUpperCase();
    return this.progress.filter((pr) => pr.studentId.trim().toUpperCase() === clean);
  }

  public async addProgress(
    currentUser: UserProfile | null,
    student: Student,
    subject: string,
    status: AcademicProgressStatus,
    note: string
  ): Promise<StudentProgressEntry> {
    enforceDiaryAccess(currentUser, student);

    const progressId = sanitizeId(`prg-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    const dateStr = new Date().toISOString().split('T')[0];
    const teacherUid = auth.currentUser?.uid || currentUser?.uid || 'sys';

    const newPrg: StudentProgressEntry = {
      id: progressId,
      studentId: student.studentId,
      studentName: clampStr(student.name, 120),
      classSection: clampStr(student.classSection, 16),
      teacherId: teacherUid,
      teacherName: clampStr(currentUser?.name || 'Teacher', 120),
      subject: clampStr(subject, 80),
      progressStatus: status,
      note: clampStr(note, 1000),
      date: dateStr,
    };

    try {
      await setDoc(doc(db, 'progress', progressId), {
        ...newPrg,
        createdAt: serverTimestamp(),
      });

      if (currentUser && (currentUser.role === 'ADMIN' || canTeacherAccessStudent(currentUser, student))) {
        await updateDoc(doc(db, 'students', student.id), {
          academicProgress: status,
          progressNotes: newPrg.note,
          updatedAt: serverTimestamp(),
        });
        const pubSnap = await getDoc(doc(db, 'public_results', student.studentId));
        if (pubSnap.exists()) {
          await updateDoc(doc(db, 'public_results', student.studentId), {
            progressNotes: newPrg.note,
            updatedAt: serverTimestamp(),
          });
        }
      }

      await this.logAction(currentUser, 'UPDATE_PROGRESS', `${student.studentId} (${student.name})`, `Status: ${status}`);
      return newPrg;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `progress/${progressId}`);
    }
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

  public async addTimetableEntry(
    currentUser: UserProfile | null,
    entry: Omit<TimetableEntry, 'id'>
  ): Promise<TimetableEntry> {
    enforceAdmin(currentUser, 'modify the school schedule timetable');
    const entryId = sanitizeId(`tt-${Date.now()}`);
    const newEntry: TimetableEntry = {
      ...entry,
      id: entryId,
      subject: clampStr(entry.subject, 80),
      teacherName: clampStr(entry.teacherName, 120),
      room: clampStr(entry.room, 64),
    };

    try {
      await setDoc(doc(db, 'timetables', entryId), {
        ...newEntry,
        createdAt: serverTimestamp(),
      });
      await this.logAction(
        currentUser,
        'ADD_TIMETABLE_ENTRY',
        `Class ${entry.classSection}`,
        `${entry.day} ${entry.startTime} ${entry.subject}`
      );
      return newEntry;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `timetables/${entryId}`);
    }
  }

  // --- NEWS & ANNOUNCEMENTS METHODS ---
  public getAnnouncements(publicOnly = true): Announcement[] {
    if (publicOnly) {
      return this.news.filter((n) => n.published);
    }
    return this.news;
  }

  public async addAnnouncement(
    currentUser: UserProfile | null,
    announcement: Omit<Announcement, 'id' | 'createdAt'>
  ): Promise<Announcement> {
    enforceAdmin(currentUser, 'publish school news and announcements');
    const newsId = sanitizeId(`news-${Date.now()}`);
    const displayDate = new Date().toISOString().split('T')[0];

    const newNews: Announcement = {
      ...announcement,
      id: newsId,
      title: clampStr(announcement.title, 200),
      description: clampStr(announcement.description, 2000),
      image: announcement.image ? announcement.image.slice(0, 80000) : undefined,
      author: clampStr(announcement.author, 120),
      createdAt: displayDate,
      displayDate,
    };

    try {
      await setDoc(
        doc(db, 'news', newsId),
        stripUndefined({
          id: newNews.id,
          title: newNews.title,
          description: newNews.description,
          image: newNews.image || undefined,
          published: Boolean(newNews.published),
          displayDate,
          category: newNews.category,
          author: newNews.author,
          createdAt: serverTimestamp(),
        })
      );
      await this.logAction(currentUser, 'ADD_ANNOUNCEMENT', newNews.title, `Published: ${newNews.published}`);
      return newNews;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `news/${newsId}`);
    }
  }

  public async deleteAnnouncement(currentUser: UserProfile | null, newsId: string): Promise<void> {
    enforceAdmin(currentUser, 'delete school announcements');
    try {
      await deleteDoc(doc(db, 'news', newsId));
      await this.logAction(currentUser, 'DELETE_ANNOUNCEMENT', newsId, 'Deleted announcement');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `news/${newsId}`);
    }
  }

  public async togglePublishAnnouncement(currentUser: UserProfile | null, newsId: string): Promise<void> {
    enforceAdmin(currentUser, 'change news publication status');
    const target = this.news.find((n) => n.id === newsId);
    if (!target) return;

    const nextPublished = !target.published;
    try {
      await updateDoc(doc(db, 'news', newsId), { published: nextPublished });
      await this.logAction(
        currentUser,
        'TOGGLE_NEWS',
        target.title,
        `Status: ${nextPublished ? 'Published' : 'Draft'}`
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `news/${newsId}`);
    }
  }

  // --- ATTENDANCE METHODS ---
  public getAttendanceForStudent(studentId: string): StudentAttendance[] {
    const clean = studentId.trim().toUpperCase();
    return this.attendance.filter((att) => att.studentId.trim().toUpperCase() === clean);
  }

  public getAttendanceForClassAndDate(classSection: string, date: string): StudentAttendance[] {
    const studentIds = new Set(
      this.students.filter((st) => st.classSection === classSection).map((st) => st.studentId)
    );
    return this.attendance.filter((att) => att.date === date && studentIds.has(att.studentId));
  }

  public async markStudentAttendance(
    currentUser: UserProfile | null,
    studentId: string,
    date: string,
    status: 'Present' | 'Absent' | 'Late' | 'Leave',
    markedBy: string
  ): Promise<StudentAttendance> {
    if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'TEACHER')) {
      throw new Error('Only teachers or admins are permitted to mark attendance.');
    }

    const student = this.getStudentByUniqueId(studentId);
    if (!student) throw new Error(`Student ${studentId} not found.`);

    if (currentUser.role === 'TEACHER' && !canTeacherAccessStudent(currentUser, student)) {
      throw new AccessDeniedError(`ACCESS DENIED: You are not assigned to Class ${student.classSection}.`);
    }

    const attId = sanitizeId(`att-${student.studentId}-${date}`).slice(0, 96);
    const markerUid = auth.currentUser?.uid || currentUser.uid;
    const existing = this.attendance.find(
      (att) => att.studentId.toUpperCase() === student.studentId.toUpperCase() && att.date === date
    );

    const entry: StudentAttendance = {
      id: existing ? existing.id : attId,
      studentId: student.studentId,
      classSection: student.classSection,
      date,
      status,
      markedBy: clampStr(markedBy, 120),
      markedByUid: markerUid,
    };

    try {
      if (existing) {
        await updateDoc(doc(db, 'attendance', entry.id), {
          status: entry.status,
          markedBy: entry.markedBy,
          markedByUid: markerUid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'attendance', entry.id), {
          ...entry,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await this.logAction(currentUser, 'MARK_ATTENDANCE', student.studentId, `Status: ${status} (${date})`);
      return entry;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `attendance/${entry.id}`);
    }
  }

  // --- AUDIT LOGS METHODS ---
  public getAuditLogs(currentUser: UserProfile | null): AuditLog[] {
    enforceAdmin(currentUser, 'access administrative audit logs');
    return this.auditLogs;
  }

  // --- ADMINISTRATIVE DATABASE UTILITIES ---
  public async clearAllData(currentUser: UserProfile | null): Promise<void> {
    enforceAdmin(currentUser, 'reset the school database');

    const collectionsToClear = [
      'students',
      'public_results',
      'teachers',
      'results',
      'remarks',
      'progress',
      'timetables',
      'attendance',
    ];

    try {
      for (const colName of collectionsToClear) {
        const snap = await getDocs(query(collection(db, colName), limit(250)));
        if (!snap.empty) {
          const batch = writeBatch(db);
          snap.docs.forEach((d) => batch.delete(d.ref));
          await batch.commit();
        }
      }
      await this.logAction(
        currentUser,
        'RESET_DATABASE',
        'SCHOOL_REGISTRY',
        'Cleared student, teacher, exam, timetable, and attendance records from Firestore'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'school_registry');
    }
  }

  public async loadDemoData(currentUser: UserProfile | null): Promise<void> {
    enforceAdmin(currentUser, 'seed the school database');
    const adminUid = auth.currentUser?.uid || currentUser?.uid || 'admin';

    const demoTeachers: Teacher[] = [
      {
        id: 'tch-001',
        name: 'Sir Muhammad Ali',
        email: 'ali.math@fgps.edu.pk',
        assignedClasses: ['6-A', '6-B', '7-A'],
        assignedSubjects: ['Mathematics', 'English'],
        phone: '+92 300 1234567',
        qualification: 'M.Sc Mathematics (Peshawar University)',
        joinDate: '2018-09-01',
      },
      {
        id: 'tch-002',
        name: 'Sir Shahzad Khattak',
        email: 'shahzad.science@fgps.edu.pk',
        assignedClasses: ['9-A', '9-B', '10-A'],
        assignedSubjects: ['Physics', 'Chemistry', 'Biology', 'Computer Science'],
        phone: '+92 321 7654321',
        qualification: 'M.Phil Physics',
        joinDate: '2016-03-15',
      },
    ];

    const demoStudents: Student[] = [
      {
        id: '950123',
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
        progressNotes: 'Consistently leads Class 6-A in Mathematics and Computer Studies.',
        status: 'active',
        verifiedPin: '1234',
        address: 'Saddar, Peshawar Cantt',
        phoneNumber: '+92 333 9876543',
      },
      {
        id: '950124',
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
        progressNotes: 'Steady improvement across all science subjects.',
        status: 'active',
        verifiedPin: '1234',
        address: 'Khyber Road, Peshawar Cantt',
        phoneNumber: '+92 345 1122334',
      },
      {
        id: '950125',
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
        progressNotes: 'Exemplary Physics practical skills and federal board preparation.',
        status: 'active',
        verifiedPin: '1234',
        address: 'Defense Colony, Peshawar',
        phoneNumber: '+92 312 9988776',
      },
    ];

    const demoResults: ExamResult[] = [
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
          { subjectName: 'Islamic Studies', obtainedMarks: 90, totalMarks: 100, grade: 'A+', remarks: 'Keep it up' },
        ],
        totalObtained: 542,
        totalMax: 600,
        percentage: 90.3,
        grade: 'A+',
        position: '1st',
        status: 'Pass',
        enteredByTeacherId: adminUid,
        enteredByTeacherName: 'Sir Muhammad Ali',
        remarks: 'Ahmad has displayed immense dedication this term. First in class!',
        createdAt: '2026-06-15',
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
          { subjectName: 'Islamic Studies', obtainedMarks: 88, totalMarks: 100, grade: 'A', remarks: 'Good performance' },
        ],
        totalObtained: 487,
        totalMax: 600,
        percentage: 81.2,
        grade: 'A',
        position: '4th',
        status: 'Pass',
        enteredByTeacherId: adminUid,
        enteredByTeacherName: 'Sir Muhammad Ali',
        remarks: 'A solid performance. With a bit more effort in mathematics, Bilal can score even higher.',
        createdAt: '2026-06-15',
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
          { subjectName: 'Islamic Studies', obtainedMarks: 85, totalMarks: 100, grade: 'A', remarks: 'Very well done' },
        ],
        totalObtained: 685,
        totalMax: 800,
        percentage: 85.6,
        grade: 'A',
        position: '2nd',
        status: 'Pass',
        enteredByTeacherId: adminUid,
        enteredByTeacherName: 'Sir Shahzad Khattak',
        remarks: 'Zubair has been highly focused on science subjects. Exceptional term!',
        createdAt: '2026-06-15',
      },
    ];

    const demoRemarks: TeacherRemark[] = [
      {
        id: 'rmk-001',
        studentId: '950123',
        studentName: 'Ahmad Khan',
        classSection: '6-A',
        teacherId: 'tch-001',
        teacherName: 'Sir Muhammad Ali',
        subject: 'Mathematics',
        remark: 'Ahmad is extremely quick at resolving fractions. Excellent focus!',
        createdAt: '2026-07-28',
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
        createdAt: '2026-08-01',
      },
    ];

    const demoProgress: StudentProgressEntry[] = [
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
        date: '2026-08-02',
      },
    ];

    const demoTimetable: TimetableEntry[] = [
      { id: 'tt-1', day: 'Monday', startTime: '08:00', endTime: '08:45', classSection: '6-A', subject: 'Mathematics', teacherId: 'tch-001', teacherName: 'Sir Muhammad Ali', room: 'Room 101' },
      { id: 'tt-2', day: 'Monday', startTime: '08:45', endTime: '09:30', classSection: '6-A', subject: 'English', teacherId: 'tch-001', teacherName: 'Sir Muhammad Ali', room: 'Room 101' },
      { id: 'tt-3', day: 'Tuesday', startTime: '08:00', endTime: '08:45', classSection: '6-A', subject: 'General Science', teacherId: 'tch-001', teacherName: 'Sir Muhammad Ali', room: 'Lab 1' },
      { id: 'tt-4', day: 'Monday', startTime: '08:00', endTime: '08:45', classSection: '9-A', subject: 'Physics', teacherId: 'tch-002', teacherName: 'Sir Shahzad Khattak', room: 'Lab 1' },
      { id: 'tt-5', day: 'Monday', startTime: '08:45', endTime: '09:30', classSection: '9-A', subject: 'Chemistry', teacherId: 'tch-002', teacherName: 'Sir Shahzad Khattak', room: 'Lab 2' },
    ];

    try {
      const batch = writeBatch(db);

      ALL_CLASS_SECTIONS.forEach((cls) => {
        batch.set(doc(db, 'classes', cls.id), { ...cls, updatedAt: serverTimestamp() });
      });

      demoTeachers.forEach((tch) => {
        batch.set(doc(db, 'teachers', tch.id), {
          ...tch,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      for (const st of demoStudents) {
        batch.set(
          doc(db, 'students', st.id),
          stripUndefined({
            ...st,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        const dobHash = await hashVerificationValue(st.dateOfBirth);
        const pinHash = st.verifiedPin ? await hashVerificationValue(st.verifiedPin) : undefined;
        const matchingExams = demoResults
          .filter((r) => r.studentId === st.studentId)
          .map((r) =>
            stripUndefined({
              id: r.id,
              examName: r.examName,
              academicSession: r.academicSession,
              scores: r.scores,
              totalObtained: r.totalObtained,
              totalMax: r.totalMax,
              percentage: r.percentage,
              grade: r.grade,
              position: r.position,
              status: r.status,
              remarks: r.remarks,
              displayDate: r.createdAt,
            })
          );

        batch.set(
          doc(db, 'public_results', st.studentId),
          stripUndefined({
            studentId: st.studentId,
            studentName: st.name,
            guardianName: st.guardianName,
            classSection: st.classSection,
            rollNumber: st.rollNumber,
            academicSession: st.academicSession,
            photoUrl: st.photoUrl,
            progressNotes: st.progressNotes,
            dobHash,
            pinHash,
            exams: matchingExams,
            updatedAt: serverTimestamp(),
          })
        );
      }

      demoResults.forEach((r) => {
        batch.set(
          doc(db, 'results', r.id),
          stripUndefined({
            ...r,
            displayDate: r.createdAt,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      });

      demoRemarks.forEach((rm) => {
        batch.set(doc(db, 'remarks', rm.id), {
          ...rm,
          displayDate: rm.createdAt,
          createdAt: serverTimestamp(),
        });
      });

      demoProgress.forEach((pr) => {
        batch.set(doc(db, 'progress', pr.id), {
          ...pr,
          createdAt: serverTimestamp(),
        });
      });

      demoTimetable.forEach((tt) => {
        batch.set(doc(db, 'timetables', tt.id), {
          ...tt,
          createdAt: serverTimestamp(),
        });
      });

      INITIAL_ANNOUNCEMENTS.forEach((ann) => {
        batch.set(
          doc(db, 'news', ann.id),
          stripUndefined({
            id: ann.id,
            title: ann.title,
            description: ann.description,
            image: ann.image,
            published: ann.published,
            displayDate: ann.createdAt,
            category: ann.category,
            author: ann.author,
            createdAt: serverTimestamp(),
          })
        );
      });

      // Seed compact recent attendance (5 recent weekdays * 3 students = 15 docs)
      const statuses: Array<'Present' | 'Late' | 'Present'> = ['Present', 'Present', 'Late'];
      let seededDays = 0;
      for (let i = 0; i < 10 && seededDays < 5; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        if (d.getDay() === 0) continue;
        seededDays++;
        const dateStr = d.toISOString().split('T')[0];
        demoStudents.forEach((st, idx) => {
          const attId = `att-${st.studentId}-${dateStr}`;
          batch.set(doc(db, 'attendance', attId), {
            id: attId,
            studentId: st.studentId,
            classSection: st.classSection,
            date: dateStr,
            status: statuses[(i + idx) % statuses.length],
            markedBy: 'Sir Muhammad Ali',
            markedByUid: adminUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      }

      await batch.commit();
      await this.logAction(
        currentUser,
        'SEED_DATABASE',
        'SCHOOL_REGISTRY',
        'Seeded Cloud Firestore with sample students, teachers, results, public_results, and attendance'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'school_registry_seed');
    }
  }
}

export const store = new SchoolDataStore();
export default store;
