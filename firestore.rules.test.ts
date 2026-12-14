/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Payloads)
 * Reference specification for @firebase/rules-unit-testing against firestore.rules.
 */

export interface DirtyPayloadTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyPayloadTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated student write',
    collectionPath: 'students/999999',
    operation: 'create',
    auth: null,
    payload: { id: '999999', studentId: '999999', name: 'Rogue' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 2,
    name: 'Self-privilege escalation to ADMIN on /users/{uid}',
    collectionPath: 'users/attacker-1',
    operation: 'create',
    auth: { uid: 'attacker-1', email: 'attacker@gmail.com', email_verified: true },
    payload: { uid: 'attacker-1', email: 'attacker@gmail.com', name: 'Attacker', role: 'ADMIN' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 3,
    name: 'Student role elevation on profile update',
    collectionPath: 'users/student-uid',
    operation: 'update',
    auth: { uid: 'student-uid', email: 'student@gmail.com', email_verified: true },
    payload: { role: 'TEACHER', assignedClasses: ['6-A'] },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 4,
    name: 'Unverified email spoofing admin write',
    collectionPath: 'news/news-spoof',
    operation: 'create',
    auth: { uid: 'spoof-1', email: 'hissansethi0@gmail.com', email_verified: false },
    payload: { id: 'news-spoof', title: 'Fake Notice', description: 'Spoof', published: true, category: 'General', author: 'Fake' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 5,
    name: 'Shadow ghost field & plaintext password injection',
    collectionPath: 'students/950123',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'hissansethi0@gmail.com', email_verified: true },
    payload: { id: '950123', studentId: '950123', name: 'Ahmad', password: 'leak', isVerified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 6,
    name: 'Student blanket list read on /students PII',
    collectionPath: 'students',
    operation: 'list',
    auth: { uid: 'student-uid', email: 'student@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 7,
    name: 'Public scraping list query on /public_results',
    collectionPath: 'public_results',
    operation: 'list',
    auth: null,
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 8,
    name: 'Teacher marking attendance for unassigned class 9-A',
    collectionPath: 'attendance/att-950125-2026-08-01',
    operation: 'create',
    auth: { uid: 'teacher-6a', email: 'ali@gmail.com', email_verified: true },
    payload: { id: 'att-950125-2026-08-01', studentId: '950125', classSection: '9-A', date: '2026-08-01', status: 'Present', markedBy: 'Ali', markedByUid: 'teacher-6a' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 9,
    name: 'Teacher deleting another teacher remark',
    collectionPath: 'remarks/rmk-other',
    operation: 'delete',
    auth: { uid: 'teacher-6a', email: 'ali@gmail.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 10,
    name: 'ID poisoning and oversized payload on /news',
    collectionPath: 'news/bad$$$id',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'hissansethi0@gmail.com', email_verified: true },
    payload: { id: 'bad$$$id', title: 'A'.repeat(300), description: 'Test', published: true, category: 'General', author: 'Admin' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 11,
    name: 'Client-forged timestamp on /remarks',
    collectionPath: 'remarks/rmk-time',
    operation: 'create',
    auth: { uid: 'teacher-6a', email: 'ali@gmail.com', email_verified: true },
    payload: { id: 'rmk-time', studentId: '950123', studentName: 'Ahmad', classSection: '6-A', teacherId: 'teacher-6a', teacherName: 'Ali', subject: 'Math', remark: 'Good', createdAt: '2020-01-01' },
    expected: 'PERMISSION_DENIED'
  },
  {
    id: 12,
    name: 'Teacher modifying student immutable rollNumber/classSection',
    collectionPath: 'students/950123',
    operation: 'update',
    auth: { uid: 'teacher-6a', email: 'ali@gmail.com', email_verified: true },
    payload: { classSection: '10-B', rollNumber: '99' },
    expected: 'PERMISSION_DENIED'
  }
];
