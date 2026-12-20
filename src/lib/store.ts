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
  AdmissionApplication,
  AdmissionApplicationStatus,
  PublicAdmissionStatus,
  TeacherAttendance,
  TeacherAttendanceStatus,
  TeacherArrangement,
  FeeHeadItem,
  FeeStructure,
  FeeChallan,
  FeeChallanStatus,
  FeePayment,
  FeePaymentMethod,
  CampusPhotoCategory,
  CampusPhotoItem,
  PhotoFitMode,
  SiteMediaSettings,
} from '../types';
import {
  ALL_CLASS_SECTIONS,
  INITIAL_ANNOUNCEMENTS,
  DEFAULT_FEE_STRUCTURES,
  isSeniorClassSection,
} from './initialData';
import {
  canTeacherAccessStudent,
  enforceAdmin,
  enforceTeacherClassAccess,
  enforceRemarkEdit,
  AccessDeniedError,
  enforceDiaryAccess,
  enforceClassTeacherAttendanceAccess,
  isUserClassTeacherForSection,
} from './security';
import {
  ref,
  get,
  set,
  update,
  remove,
  onValue,
  serverTimestamp,
  Unsubscribe,
} from 'firebase/database';
import {
  auth,
  rtdb,
  OperationType,
  handleDatabaseError,
  provisionUserAccount,
} from './firebase';

function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  return (cleaned || `${fallbackPrefix}-${Date.now()}`).slice(0, 128);
}

function clampStr(val: string | undefined, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function stripUndefined<T>(obj: T): T {
  if (Array.isArray(obj)) {
    return obj.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (obj && typeof obj === 'object') {
    const proto = Object.getPrototypeOf(obj);
    // Preserve RTDB serverTimestamp() sentinel objects untouched
    if (proto !== Object.prototype && proto !== null) {
      return obj;
    }
    if ('.sv' in (obj as Record<string, unknown>)) {
      return obj;
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return obj;
}

function formatDateValue(val: unknown, fallback?: string): string {
  if (typeof val === 'string' && val.trim()) return val;
  if (typeof val === 'number' && Number.isFinite(val)) {
    return new Date(val).toISOString().split('T')[0];
  }
  return fallback || new Date().toISOString().split('T')[0];
}

function formatDateTimeValue(val: unknown, fallback?: string): string {
  if (typeof val === 'string' && val.trim()) return val;
  if (typeof val === 'number' && Number.isFinite(val)) {
    return new Date(val).toLocaleString('en-US', { timeZone: 'Asia/Karachi' });
  }
  return fallback || new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' });
}

function mapSnapshotValues<T>(val: unknown): Array<[string, T]> {
  if (!val || typeof val !== 'object') return [];
  return Object.entries(val as Record<string, T>).filter(([, item]) => item !== null && item !== undefined);
}

function normalizeStudent(raw: Record<string, unknown>, keyId: string): Student {
  return {
    ...(raw as unknown as Student),
    id: String(raw.id || keyId),
    studentId: String(raw.studentId || keyId),
    subjects: Array.isArray(raw.subjects) ? (raw.subjects as string[]) : [],
    academicProgress: (raw.academicProgress as AcademicProgressStatus) || 'Good',
    status: (raw.status as 'active' | 'deactivated') || 'active',
  };
}

function normalizeTeacher(raw: Record<string, unknown>, keyId: string): Teacher {
  return {
    ...(raw as unknown as Teacher),
    id: String(raw.id || keyId),
    assignedClasses: Array.isArray(raw.assignedClasses) ? (raw.assignedClasses as string[]) : [],
    assignedSubjects: Array.isArray(raw.assignedSubjects) ? (raw.assignedSubjects as string[]) : [],
  };
}

function normalizeClassSection(raw: Record<string, unknown>, keyId: string): ClassSection {
  return {
    ...(raw as unknown as ClassSection),
    id: String(raw.id || keyId),
    totalStudents: Number(raw.totalStudents) || 0,
    subjects: Array.isArray(raw.subjects) ? (raw.subjects as string[]) : [],
  };
}

function normalizeExamResult(raw: Record<string, unknown>, keyId: string): ExamResult {
  return {
    ...(raw as unknown as ExamResult),
    id: String(raw.id || keyId),
    scores: Array.isArray(raw.scores) ? (raw.scores as ExamResult['scores']) : [],
    createdAt: String(raw.displayDate || formatDateValue(raw.createdAt)),
  };
}

function normalizePublicResult(raw: Record<string, unknown>, keyId: string): PublicResultCard {
  const rawExams = Array.isArray(raw.exams) ? (raw.exams as PublicResultCard['exams']) : [];
  return {
    ...(raw as unknown as PublicResultCard),
    studentId: String(raw.studentId || keyId),
    exams: rawExams.map((ex) => ({
      ...ex,
      scores: Array.isArray(ex.scores) ? ex.scores : [],
    })),
  };
}

function normalizeUserProfile(raw: Record<string, unknown>, keyId: string): UserProfile {
  return {
    uid: String(raw.uid || keyId),
    email: String(raw.email || ''),
    name: String(raw.name || 'User'),
    role: (raw.role as UserProfile['role']) || 'PENDING',
    assignedClasses: Array.isArray(raw.assignedClasses) ? (raw.assignedClasses as string[]) : undefined,
    assignedSubjects: Array.isArray(raw.assignedSubjects) ? (raw.assignedSubjects as string[]) : undefined,
    phone: raw.phone ? String(raw.phone) : undefined,
    designation: raw.designation ? String(raw.designation) : undefined,
    studentId: raw.studentId ? String(raw.studentId) : undefined,
    teacherId: raw.teacherId ? String(raw.teacherId) : undefined,
    classSection: raw.classSection ? String(raw.classSection) : undefined,
  };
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

function formatBillingMonthLabel(billingMonth: string): string {
  const parts = String(billingMonth || '').split('-');
  if (parts.length === 2) {
    const year = Number(parts[0]);
    const monthIdx = Number(parts[1]) - 1;
    if (Number.isFinite(year) && monthIdx >= 0 && monthIdx <= 11) {
      return new Date(year, monthIdx, 1).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
    }
  }
  return billingMonth || 'Monthly Fee';
}

function normalizeFeeStructure(raw: Record<string, unknown>, keyId: string): FeeStructure {
  const headsRaw = Array.isArray(raw.heads) ? raw.heads : [];
  const heads: FeeHeadItem[] = headsRaw
    .map((h) => {
      const obj = (h || {}) as Record<string, unknown>;
      return {
        title: String(obj.title || 'Fee Head').trim(),
        amount: Math.max(0, Math.round(Number(obj.amount) || 0)),
      };
    })
    .filter((h) => h.title.length > 0);

  return {
    id: String(raw.id || keyId),
    label: String(raw.label || keyId),
    wing: (raw.wing as FeeStructure['wing']) || 'custom',
    heads,
    dueDayOfMonth: Math.min(28, Math.max(1, Math.round(Number(raw.dueDayOfMonth) || 10))),
    lateFinePerChallan: Math.max(0, Math.round(Number(raw.lateFinePerChallan) || 0)),
    updatedAt: raw.updatedAt ? formatDateValue(raw.updatedAt) : undefined,
  };
}

function normalizeFeeChallan(raw: Record<string, unknown>, keyId: string): FeeChallan {
  const headsRaw = Array.isArray(raw.feeHeads) ? raw.feeHeads : [];
  const feeHeads: FeeHeadItem[] = headsRaw.map((h) => {
    const obj = (h || {}) as Record<string, unknown>;
    return {
      title: String(obj.title || 'Tuition Fee'),
      amount: Math.max(0, Math.round(Number(obj.amount) || 0)),
    };
  });
  const grossAmount = Math.max(
    0,
    Math.round(Number(raw.grossAmount) ?? feeHeads.reduce((acc, h) => acc + h.amount, 0))
  );
  const concessionPercent = Math.min(100, Math.max(0, Number(raw.concessionPercent) || 0));
  const discountAmount = Math.max(0, Math.round(Number(raw.discountAmount) || 0));
  const lateFine = Math.max(0, Math.round(Number(raw.lateFine) || 0));
  const netPayable = Math.max(0, Math.round(Number(raw.netPayable) ?? grossAmount - discountAmount + lateFine));
  const paidAmount = Math.max(0, Math.round(Number(raw.paidAmount) || 0));
  const status = (raw.status as FeeChallanStatus) || 'Unpaid';
  const balanceDue =
    status === 'Waived'
      ? 0
      : Math.max(0, Math.round(Number(raw.balanceDue) ?? netPayable - paidAmount));
  const billingMonth = String(raw.billingMonth || '');

  return {
    id: String(raw.id || keyId),
    challanNumber: String(raw.challanNumber || keyId),
    studentId: String(raw.studentId || ''),
    studentName: String(raw.studentName || ''),
    guardianName: String(raw.guardianName || ''),
    classSection: String(raw.classSection || ''),
    rollNumber: String(raw.rollNumber || ''),
    academicSession: String(raw.academicSession || '2025-2026'),
    billingMonth,
    billingLabel: String(raw.billingLabel || formatBillingMonthLabel(billingMonth)),
    feeHeads,
    grossAmount,
    concessionPercent,
    discountAmount,
    lateFine,
    netPayable,
    paidAmount,
    balanceDue,
    dueDate: String(raw.dueDate || ''),
    status,
    lastPaymentDate: raw.lastPaymentDate ? String(raw.lastPaymentDate) : undefined,
    lastReceiptNumber: raw.lastReceiptNumber ? String(raw.lastReceiptNumber) : undefined,
    lastPaymentMethod: raw.lastPaymentMethod ? (String(raw.lastPaymentMethod) as FeePaymentMethod) : undefined,
    lastPaymentReference: raw.lastPaymentReference ? String(raw.lastPaymentReference) : undefined,
    remarks: raw.remarks ? String(raw.remarks) : undefined,
    generatedBy: String(raw.generatedBy || 'Admin'),
    generatedAt: String(raw.generatedAt || formatDateValue(raw.createdAt)),
  };
}

function normalizeFeePayment(raw: Record<string, unknown>, keyId: string): FeePayment {
  const billingMonth = String(raw.billingMonth || '');
  return {
    id: String(raw.id || keyId),
    receiptNumber: String(raw.receiptNumber || keyId),
    challanId: String(raw.challanId || ''),
    challanNumber: String(raw.challanNumber || ''),
    studentId: String(raw.studentId || ''),
    studentName: String(raw.studentName || ''),
    classSection: String(raw.classSection || ''),
    billingMonth,
    billingLabel: String(raw.billingLabel || formatBillingMonthLabel(billingMonth)),
    amountPaid: Math.max(0, Math.round(Number(raw.amountPaid) || 0)),
    paymentMethod: (raw.paymentMethod as FeePaymentMethod) || 'Cash',
    paymentDate: String(raw.paymentDate || formatDateValue(raw.createdAt)),
    referenceNumber: raw.referenceNumber ? String(raw.referenceNumber) : undefined,
    remarks: raw.remarks ? String(raw.remarks) : undefined,
    collectedBy: String(raw.collectedBy || 'Admin'),
    createdAt: String(raw.createdAtDisplay || formatDateValue(raw.createdAt)),
  };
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
  private portalUsers: UserProfile[] = [];
  private admissionApplications: AdmissionApplication[] = [];
  private teacherAttendance: TeacherAttendance[] = [];
  private teacherArrangements: TeacherArrangement[] = [];
  private feeStructures: FeeStructure[] = DEFAULT_FEE_STRUCTURES;
  private feeChallans: FeeChallan[] = [];
  private feePayments: FeePayment[] = [];
  private siteMedia: SiteMediaSettings = { gallery: [] };
  private siteMediaLoaded = false;

  private listeners: Set<() => void> = new Set();
  private publicUnsubs: Unsubscribe[] = [];
  private roleUnsubs: Unsubscribe[] = [];
  private newsUnsub: Unsubscribe | null = null;
  private activeAuthKey = 'ANON';
  private classesBootstrapped = false;
  private feeStructuresBootstrapped = false;

  constructor() {
    this.hydrateSiteMediaCache();
    this.hydratePublicNewsCache();
    this.setupPublicClassesListener();
    this.setupNewsListener(false);
    this.setupSiteMediaListener();
  }

  private setupPublicClassesListener(): void {
    this.publicUnsubs.forEach((u) => u());
    this.publicUnsubs = [];

    const unsubClasses = onValue(
      ref(rtdb, 'classes'),
      (snapshot) => {
        if (snapshot.exists()) {
          const defMap = new Map(ALL_CLASS_SECTIONS.map((c) => [c.id, c]));
          const list = mapSnapshotValues<Record<string, unknown>>(snapshot.val()).map(([id, raw]) => {
            const normalized = normalizeClassSection(raw, id);
            const defCls = defMap.get(normalized.id);
            if (defCls) {
              const hasLegacySubjects =
                normalized.subjects.includes('Computer Studies') ||
                normalized.subjects.includes('Islamic Studies') ||
                normalized.subjects.length === 0;
              if (hasLegacySubjects) {
                return { ...normalized, subjects: defCls.subjects };
              }
            }
            return normalized;
          });
          const existingIds = new Set(list.map((c) => c.id));
          ALL_CLASS_SECTIONS.forEach((defCls) => {
            if (!existingIds.has(defCls.id)) {
              list.push(defCls);
            }
          });
          list.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
          this.classes = list.length > 0 ? list : ALL_CLASS_SECTIONS;
        } else {
          this.classes = ALL_CLASS_SECTIONS;
        }
        this.notify();
      },
      (error) => {
        console.warn('Classes listener notice:', error.message);
      }
    );
    this.publicUnsubs.push(unsubClasses);
  }

  private sanitizeMediaUrl(raw: unknown): string {
    const val = typeof raw === 'string' ? raw.trim() : '';
    if (!val) return '';
    if (
      val.startsWith('data:image/') ||
      val.startsWith('https://') ||
      val.startsWith('http://')
    ) {
      return val;
    }
    return '';
  }

  private hydrateSiteMediaCache(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem('fgphs_site_media_v1');
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SiteMediaSettings> | null;
      if (!parsed || typeof parsed !== 'object') return;
      const normalizeFit = (v: unknown): PhotoFitMode | undefined =>
        v === 'contain' || v === 'cover' ? v : undefined;
      const gallery = Array.isArray(parsed.gallery)
        ? parsed.gallery
            .filter((item) => item && typeof item === 'object')
            .map((item) => ({
              id: String(item.id || ''),
              title: String(item.title || 'Campus Photo'),
              category: (item.category as CampusPhotoCategory) || 'Campus',
              imageUrl: this.sanitizeMediaUrl(item.imageUrl),
              caption: item.caption ? String(item.caption) : undefined,
              fitMode: normalizeFit(item.fitMode),
              uploadedAt: String(item.uploadedAt || ''),
            }))
            .filter((item) => item.imageUrl.length > 0)
        : [];
      this.siteMedia = {
        logoUrl: this.sanitizeMediaUrl(parsed.logoUrl) || undefined,
        heroBannerUrl: this.sanitizeMediaUrl(parsed.heroBannerUrl) || undefined,
        heroBannerFit: normalizeFit(parsed.heroBannerFit),
        campusTourUrl: this.sanitizeMediaUrl(parsed.campusTourUrl) || undefined,
        campusTourFit: normalizeFit(parsed.campusTourFit),
        principalPhotoUrl: this.sanitizeMediaUrl(parsed.principalPhotoUrl) || undefined,
        principalPhotoFit: normalizeFit(parsed.principalPhotoFit),
        principalName: parsed.principalName ? String(parsed.principalName) : undefined,
        principalTitle: parsed.principalTitle ? String(parsed.principalTitle) : undefined,
        principalMessage: parsed.principalMessage ? String(parsed.principalMessage) : undefined,
        gallery,
        updatedAt: parsed.updatedAt ? String(parsed.updatedAt) : undefined,
        updatedBy: parsed.updatedBy ? String(parsed.updatedBy) : undefined,
      };
      this.siteMediaLoaded = true;
    } catch {
      // Ignore corrupt cache or blocked storage
    }
  }

  private saveSiteMediaCache(media: SiteMediaSettings): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('fgphs_site_media_v1', JSON.stringify(media));
    } catch {
      // Quota fallback: cache primary branding slots without gallery
      try {
        window.localStorage.setItem(
          'fgphs_site_media_v1',
          JSON.stringify({ ...media, gallery: [] })
        );
      } catch {
        // Storage unavailable
      }
    }
  }

  private hydratePublicNewsCache(): void {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem('fgphs_public_news_v1');
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.news = parsed;
      }
    } catch {
      // Ignore corrupt cache
    }
  }

  private savePublicNewsCache(list: Announcement[]): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('fgphs_public_news_v1', JSON.stringify(list.slice(0, 20)));
    } catch {
      // Ignore storage quota errors
    }
  }

  private setupSiteMediaListener(): void {
    const unsubMedia = onValue(
      ref(rtdb, 'siteMedia'),
      (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val() as Record<string, unknown>;
          const galleryRaw = val.gallery && typeof val.gallery === 'object' ? val.gallery : {};
          const normalizeFit = (v: unknown): PhotoFitMode | undefined =>
            v === 'contain' || v === 'cover' ? v : undefined;

          const gallery: CampusPhotoItem[] = mapSnapshotValues<Record<string, unknown>>(galleryRaw)
            .map(([id, raw]) => ({
              id: String(raw.id || id),
              title: String(raw.title || 'Campus Photo'),
              category: (raw.category as CampusPhotoCategory) || 'Campus',
              imageUrl: this.sanitizeMediaUrl(raw.imageUrl),
              caption: raw.caption ? String(raw.caption) : undefined,
              fitMode: normalizeFit(raw.fitMode),
              uploadedAt: String(raw.uploadedAt || formatDateValue(raw.createdAt)),
            }))
            .filter((item) => item.imageUrl.length > 0)
            .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

          this.siteMedia = {
            logoUrl: this.sanitizeMediaUrl(val.logoUrl) || undefined,
            heroBannerUrl: this.sanitizeMediaUrl(val.heroBannerUrl) || undefined,
            heroBannerFit: normalizeFit(val.heroBannerFit),
            campusTourUrl: this.sanitizeMediaUrl(val.campusTourUrl) || undefined,
            campusTourFit: normalizeFit(val.campusTourFit),
            principalPhotoUrl: this.sanitizeMediaUrl(val.principalPhotoUrl) || undefined,
            principalPhotoFit: normalizeFit(val.principalPhotoFit),
            principalName: val.principalName ? String(val.principalName) : undefined,
            principalTitle: val.principalTitle ? String(val.principalTitle) : undefined,
            principalMessage: val.principalMessage ? String(val.principalMessage) : undefined,
            gallery,
            updatedAt: val.updatedAt ? String(val.updatedAt) : undefined,
            updatedBy: val.updatedBy ? String(val.updatedBy) : undefined,
          };
        } else {
          this.siteMedia = { gallery: [] };
        }
        this.siteMediaLoaded = true;
        this.saveSiteMediaCache(this.siteMedia);
        this.notify();
      },
      (error) => {
        console.warn('Site media listener notice:', error.message);
        this.siteMediaLoaded = true;
        this.notify();
      }
    );
    this.publicUnsubs.push(unsubMedia);
  }

  private setupNewsListener(includeDrafts: boolean): void {
    if (this.newsUnsub) {
      this.newsUnsub();
      this.newsUnsub = null;
    }

    this.newsUnsub = onValue(
      ref(rtdb, 'news'),
      (snapshot) => {
        if (snapshot.exists()) {
          const allNews = mapSnapshotValues<Record<string, unknown>>(snapshot.val()).map(([id, raw]) => ({
            id: String(raw.id || id),
            title: String(raw.title || ''),
            description: String(raw.description || ''),
            image: raw.image ? String(raw.image) : undefined,
            published: Boolean(raw.published),
            createdAt: String(raw.displayDate || formatDateValue(raw.createdAt)),
            displayDate: raw.displayDate ? String(raw.displayDate) : undefined,
            category: (raw.category as Announcement['category']) || 'General',
            author: String(raw.author || 'School Administration'),
          }));
          this.news = includeDrafts ? allNews : allNews.filter((n) => n.published);
          this.savePublicNewsCache(allNews.filter((n) => n.published));
        } else if (!includeDrafts) {
          this.news = INITIAL_ANNOUNCEMENTS;
        } else {
          this.news = [];
        }
        this.notify();
      },
      (error) => {
        if (includeDrafts && !auth.currentUser) return;
        console.warn('News listener notice:', error.message);
      }
    );
  }

  public setAuthContext(user: UserProfile | null, authReady: boolean): void {
    const nextKey =
      authReady && user ? `${user.uid}:${user.role}:${user.studentId || ''}:${user.classSection || ''}` : 'ANON';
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
      this.portalUsers = [];
      this.admissionApplications = [];
      this.teacherAttendance = [];
      this.teacherArrangements = [];
      this.feeStructures = DEFAULT_FEE_STRUCTURES;
      this.feeChallans = [];
      this.feePayments = [];
      this.setupNewsListener(false);
      this.notify();
      return;
    }

    this.setupNewsListener(user.role === 'ADMIN');

    if (user.role === 'ADMIN') {
      void this.ensureDefaultClasses(user);
      void this.ensureDefaultFeeStructures();
      this.attachAdminOrTeacherListeners(true);
    } else if (user.role === 'TEACHER') {
      this.attachAdminOrTeacherListeners(false);
    } else if (user.role === 'STUDENT') {
      this.attachStudentListeners(user);
    }
  }

  private async ensureDefaultFeeStructures(): Promise<void> {
    if (this.feeStructuresBootstrapped) return;
    this.feeStructuresBootstrapped = true;
    try {
      const existing = await get(ref(rtdb, 'feeStructures'));
      const updates: Record<string, unknown> = {};
      DEFAULT_FEE_STRUCTURES.forEach((fs) => {
        if (!existing.exists() || !existing.hasChild(fs.id)) {
          updates[`feeStructures/${fs.id}`] = stripUndefined({
            ...fs,
            updatedAt: new Date().toISOString().split('T')[0],
          });
        }
      });
      if (Object.keys(updates).length > 0) {
        await update(ref(rtdb), updates);
      }
    } catch (error) {
      console.warn('Could not initialize default fee structures:', error);
    }
  }

  private async ensureDefaultClasses(adminUser: UserProfile): Promise<void> {
    if (this.classesBootstrapped) return;
    this.classesBootstrapped = true;
    try {
      const existing = await get(ref(rtdb, 'classes'));
      const updates: Record<string, unknown> = {};
      const missingIds: string[] = [];
      let subjectsRefreshed = false;

      ALL_CLASS_SECTIONS.forEach((cls) => {
        if (!existing.exists() || !existing.hasChild(cls.id)) {
          updates[`classes/${cls.id}`] = stripUndefined({
            ...cls,
            updatedAt: serverTimestamp(),
          });
          missingIds.push(cls.id);
        } else {
          const existingNode = existing.child(cls.id).val() as Record<string, unknown> | null;
          const existingSubjects = Array.isArray(existingNode?.subjects)
            ? (existingNode?.subjects as string[])
            : [];
          const hasLegacy =
            existingSubjects.includes('Computer Studies') ||
            existingSubjects.includes('Islamic Studies') ||
            existingSubjects.length !== cls.subjects.length ||
            cls.subjects.some((s, i) => existingSubjects[i] !== s);
          if (hasLegacy) {
            updates[`classes/${cls.id}/subjects`] = cls.subjects;
            updates[`classes/${cls.id}/updatedAt`] = serverTimestamp();
            subjectsRefreshed = true;
          }
        }
      });

      if (missingIds.length > 0 || subjectsRefreshed) {
        await update(ref(rtdb), updates);
        if (missingIds.length > 0) {
          await this.logAction(
            adminUser,
            'INIT_CLASSES',
            missingIds.length === ALL_CLASS_SECTIONS.length ? 'CLASSES_6A_TO_10B' : `CLASSES_${missingIds.join('_')}`,
            existing.exists()
              ? `Added missing class section(s) (${missingIds.join(', ')}) in Realtime Database`
              : `Initialized ${ALL_CLASS_SECTIONS.length} default class sections in Realtime Database`
          );
        }
      }
    } catch (error) {
      console.warn('Could not initialize default classes:', error);
    }
  }

  private attachAdminOrTeacherListeners(isAdminUser: boolean): void {
    const onErr = (col: string) => (error: unknown) => {
      if (!auth.currentUser) return;
      console.warn(`Listener error on ${col}:`, error);
    };

    this.roleUnsubs.push(
      onValue(
        ref(rtdb, 'students'),
        (snap) => {
          this.students = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) =>
            normalizeStudent(raw, id)
          );
          this.notify();
        },
        onErr('students')
      ),
      onValue(
        ref(rtdb, 'teachers'),
        (snap) => {
          this.teachers = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) =>
            normalizeTeacher(raw, id)
          );
          this.notify();
        },
        onErr('teachers')
      ),
      onValue(
        ref(rtdb, 'results'),
        (snap) => {
          this.results = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) =>
            normalizeExamResult(raw, id)
          );
          this.notify();
        },
        onErr('results')
      ),
      onValue(
        ref(rtdb, 'remarks'),
        (snap) => {
          this.remarks = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) => ({
            ...(raw as unknown as TeacherRemark),
            id: String(raw.id || id),
            createdAt: String(raw.displayDate || formatDateTimeValue(raw.createdAt)),
          }));
          this.notify();
        },
        onErr('remarks')
      ),
      onValue(
        ref(rtdb, 'progress'),
        (snap) => {
          this.progress = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) => ({
            ...(raw as unknown as StudentProgressEntry),
            id: String(raw.id || id),
          }));
          this.notify();
        },
        onErr('progress')
      ),
      onValue(
        ref(rtdb, 'timetables'),
        (snap) => {
          this.timetable = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) => ({
            ...(raw as unknown as TimetableEntry),
            id: String(raw.id || id),
          }));
          this.notify();
        },
        onErr('timetables')
      ),
      onValue(
        ref(rtdb, 'attendance'),
        (snap) => {
          this.attendance = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) => ({
            ...(raw as unknown as StudentAttendance),
            id: String(raw.id || id),
          }));
          this.notify();
        },
        onErr('attendance')
      ),
      onValue(
        ref(rtdb, 'teacherAttendance'),
        (snap) => {
          this.teacherAttendance = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) => ({
            ...(raw as unknown as TeacherAttendance),
            id: String(raw.id || id),
          }));
          this.notify();
        },
        onErr('teacherAttendance')
      ),
      onValue(
        ref(rtdb, 'teacherArrangements'),
        (snap) => {
          const list = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) => ({
            ...(raw as unknown as TeacherArrangement),
            id: String(raw.id || id),
          }));
          list.sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
          this.teacherArrangements = list;
          this.notify();
        },
        onErr('teacherArrangements')
      )
    );

    if (isAdminUser) {
      this.roleUnsubs.push(
        onValue(
          ref(rtdb, 'auditLogs'),
          (snap) => {
            const logs = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) => ({
              ...(raw as unknown as AuditLog),
              id: String(raw.id || id),
              rawCreatedAt: typeof raw.createdAt === 'number' ? raw.createdAt : 0,
            }));
            logs.sort((a, b) => b.rawCreatedAt - a.rawCreatedAt);
            this.auditLogs = logs.slice(0, 100);
            this.notify();
          },
          onErr('auditLogs')
        ),
        onValue(
          ref(rtdb, 'users'),
          (snap) => {
            this.portalUsers = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) =>
              normalizeUserProfile(raw, id)
            );
            this.notify();
          },
          onErr('users')
        ),
        onValue(
          ref(rtdb, 'admissionApplications'),
          (snap) => {
            const apps = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) => ({
              ...(raw as unknown as AdmissionApplication),
              id: String(raw.id || id),
              applicationNumber: String(raw.applicationNumber || id),
              subjects: Array.isArray(raw.subjects) ? (raw.subjects as string[]) : [],
              submittedAt: String(raw.submittedAt || formatDateValue(raw.createdAt)),
            }));
            apps.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
            this.admissionApplications = apps;
            this.notify();
          },
          onErr('admissionApplications')
        ),
        onValue(
          ref(rtdb, 'feeStructures'),
          (snap) => {
            if (snap.exists()) {
              const list = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) =>
                normalizeFeeStructure(raw, id)
              );
              const existingIds = new Set(list.map((f) => f.id));
              DEFAULT_FEE_STRUCTURES.forEach((defFs) => {
                if (!existingIds.has(defFs.id)) list.push(defFs);
              });
              this.feeStructures = list;
            } else {
              this.feeStructures = DEFAULT_FEE_STRUCTURES;
            }
            this.notify();
          },
          onErr('feeStructures')
        ),
        onValue(
          ref(rtdb, 'feeChallans'),
          (snap) => {
            const list = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) =>
              normalizeFeeChallan(raw, id)
            );
            list.sort((a, b) => {
              const monthCmp = b.billingMonth.localeCompare(a.billingMonth);
              if (monthCmp !== 0) return monthCmp;
              return b.generatedAt.localeCompare(a.generatedAt);
            });
            this.feeChallans = list;
            this.notify();
          },
          onErr('feeChallans')
        ),
        onValue(
          ref(rtdb, 'feePayments'),
          (snap) => {
            const list = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) =>
              normalizeFeePayment(raw, id)
            );
            list.sort((a, b) => {
              const dateCmp = b.paymentDate.localeCompare(a.paymentDate);
              if (dateCmp !== 0) return dateCmp;
              return b.receiptNumber.localeCompare(a.receiptNumber);
            });
            this.feePayments = list;
            this.notify();
          },
          onErr('feePayments')
        )
      );
    }
  }

  private attachStudentListeners(user: UserProfile): void {
    const onErr = (col: string) => (error: unknown) => {
      if (!auth.currentUser) return;
      console.warn(`Student listener error on ${col}:`, error);
    };

    this.roleUnsubs.push(
      onValue(
        ref(rtdb, 'feeStructures'),
        (snap) => {
          if (snap.exists()) {
            this.feeStructures = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) =>
              normalizeFeeStructure(raw, id)
            );
          } else {
            this.feeStructures = DEFAULT_FEE_STRUCTURES;
          }
          this.notify();
        },
        onErr('feeStructures')
      )
    );

    if (user.studentId) {
      const stId = user.studentId;
      this.roleUnsubs.push(
        onValue(
          ref(rtdb, `students/${stId}`),
          (snap) => {
            if (snap.exists()) {
              this.students = [normalizeStudent(snap.val() as Record<string, unknown>, stId)];
            } else {
              this.students = [];
            }
            this.notify();
          },
          onErr('students')
        ),
        onValue(
          ref(rtdb, 'results'),
          (snap) => {
            this.results = mapSnapshotValues<Record<string, unknown>>(snap.val())
              .map(([id, raw]) => normalizeExamResult(raw, id))
              .filter((r) => r.studentId === stId);
            this.notify();
          },
          onErr('results')
        ),
        onValue(
          ref(rtdb, 'remarks'),
          (snap) => {
            this.remarks = mapSnapshotValues<Record<string, unknown>>(snap.val())
              .map(([id, raw]) => ({
                ...(raw as unknown as TeacherRemark),
                id: String(raw.id || id),
                createdAt: String(raw.displayDate || formatDateTimeValue(raw.createdAt)),
              }))
              .filter((r) => r.studentId === stId);
            this.notify();
          },
          onErr('remarks')
        ),
        onValue(
          ref(rtdb, 'progress'),
          (snap) => {
            this.progress = mapSnapshotValues<Record<string, unknown>>(snap.val())
              .map(([id, raw]) => ({
                ...(raw as unknown as StudentProgressEntry),
                id: String(raw.id || id),
              }))
              .filter((p) => p.studentId === stId);
            this.notify();
          },
          onErr('progress')
        ),
        onValue(
          ref(rtdb, 'attendance'),
          (snap) => {
            this.attendance = mapSnapshotValues<Record<string, unknown>>(snap.val())
              .map(([id, raw]) => ({
                ...(raw as unknown as StudentAttendance),
                id: String(raw.id || id),
              }))
              .filter((a) => a.studentId === stId);
            this.notify();
          },
          onErr('attendance')
        ),
        onValue(
          ref(rtdb, `studentFeeLedger/${stId}/challans`),
          (snap) => {
            const list = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) =>
              normalizeFeeChallan(raw, id)
            );
            list.sort((a, b) => b.billingMonth.localeCompare(a.billingMonth));
            this.feeChallans = list;
            this.notify();
          },
          onErr('studentFeeLedger/challans')
        ),
        onValue(
          ref(rtdb, `studentFeeLedger/${stId}/payments`),
          (snap) => {
            const list = mapSnapshotValues<Record<string, unknown>>(snap.val()).map(([id, raw]) =>
              normalizeFeePayment(raw, id)
            );
            list.sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
            this.feePayments = list;
            this.notify();
          },
          onErr('studentFeeLedger/payments')
        )
      );
    }

    if (user.classSection) {
      const clsSec = user.classSection;
      this.roleUnsubs.push(
        onValue(
          ref(rtdb, 'timetables'),
          (snap) => {
            this.timetable = mapSnapshotValues<Record<string, unknown>>(snap.val())
              .map(([id, raw]) => ({
                ...(raw as unknown as TimetableEntry),
                id: String(raw.id || id),
              }))
              .filter((tt) => tt.classSection === clsSec);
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
      await set(ref(rtdb, `auditLogs/${logId}`), logPayload);
    } catch (error) {
      console.warn('Audit log write skipped/failed:', error);
    }
  }

  // --- PUBLIC RESULT VERIFICATION (DIRECT GET ONLY) ---
  public async fetchPublicResultByStudentId(studentId: string): Promise<PublicResultCard | null> {
    const cleanId = sanitizeId(studentId.trim().toUpperCase(), 'stu');
    if (!cleanId) return null;
    try {
      const snap = await get(ref(rtdb, `public_results/${cleanId}`));
      if (!snap.exists()) return null;
      return normalizePublicResult(snap.val() as Record<string, unknown>, cleanId);
    } catch (error) {
      handleDatabaseError(error, OperationType.GET, `public_results/${cleanId}`);
    }
  }

  // --- ADMIN PORTAL USER ACCESS MANAGEMENT ---
  public getPortalUsers(currentUser: UserProfile | null): UserProfile[] {
    if (!currentUser || currentUser.role !== 'ADMIN') return [];
    return this.portalUsers;
  }

  public async provisionUserAccess(
    currentUser: UserProfile | null,
    input: {
      name: string;
      email: string;
      password: string;
      role: 'ADMIN' | 'TEACHER' | 'STUDENT';
      teacherId?: string;
      studentId?: string;
      designation?: string;
    }
  ): Promise<UserProfile> {
    enforceAdmin(currentUser, 'create a portal account and assign role access');

    const cleanEmail = clampStr(input.email.toLowerCase(), 120);
    let cleanName = clampStr(input.name, 120);
    if (!cleanEmail || !cleanEmail.includes('@')) {
      throw new Error('Please provide a valid email address.');
    }
    if (!input.password || input.password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }

    let teacherRecord: Teacher | undefined;
    let studentRecord: Student | undefined;

    if (input.role === 'TEACHER') {
      if (!input.teacherId) {
        throw new Error('Please select a Teacher profile to link to this Teacher account.');
      }
      teacherRecord = this.teachers.find((t) => t.id === input.teacherId);
      if (!teacherRecord) {
        throw new Error('Selected teacher profile not found.');
      }
      if (!cleanName) cleanName = teacherRecord.name;
    }

    if (input.role === 'STUDENT') {
      if (!input.studentId) {
        throw new Error('Please select a Student profile to link to this Student account.');
      }
      studentRecord = this.students.find((s) => s.studentId === input.studentId || s.id === input.studentId);
      if (!studentRecord) {
        throw new Error('Selected student profile not found.');
      }
      if (!cleanName) cleanName = studentRecord.name;
    }

    if (!cleanName) {
      cleanName = cleanEmail.split('@')[0] || 'Portal User';
    }

    const { uid } = await provisionUserAccount(cleanName, cleanEmail, input.password);

    const newProfile: UserProfile = {
      uid,
      email: cleanEmail,
      name: cleanName,
      role: input.role,
      designation: clampStr(
        input.designation ||
          (input.role === 'ADMIN'
            ? 'School Administrator'
            : input.role === 'TEACHER'
            ? teacherRecord?.qualification || 'Faculty Member'
            : `Student (Roll No: ${studentRecord?.rollNumber || 'N/A'})`),
        120
      ),
    };

    if (teacherRecord) {
      newProfile.teacherId = teacherRecord.id;
      newProfile.assignedClasses = (teacherRecord.assignedClasses || []).slice(0, 10);
      newProfile.assignedSubjects = (teacherRecord.assignedSubjects || []).slice(0, 20);
      if (teacherRecord.phone) newProfile.phone = clampStr(teacherRecord.phone, 32);
    }

    if (studentRecord) {
      newProfile.studentId = studentRecord.studentId;
      newProfile.classSection = studentRecord.classSection;
    }

    try {
      await set(
        ref(rtdb, `users/${uid}`),
        stripUndefined({
          ...newProfile,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      if (teacherRecord && teacherRecord.email.toLowerCase() !== cleanEmail) {
        await update(ref(rtdb, `teachers/${teacherRecord.id}`), {
          email: cleanEmail,
          updatedAt: serverTimestamp(),
        });
      }

      if (studentRecord && (studentRecord.email || '').toLowerCase() !== cleanEmail) {
        await update(ref(rtdb, `students/${studentRecord.id}`), {
          email: cleanEmail,
          updatedAt: serverTimestamp(),
        });
      }

      await this.logAction(
        currentUser,
        'PROVISION_USER_ACCESS',
        cleanEmail,
        `Created ${input.role} account (${uid})`
      );
      return newProfile;
    } catch (error) {
      handleDatabaseError(error, OperationType.CREATE, `users/${uid}`);
    }
  }

  public async updatePortalUserRole(
    currentUser: UserProfile | null,
    targetUid: string,
    updates: {
      role: 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PENDING';
      teacherId?: string;
      studentId?: string;
      designation?: string;
    }
  ): Promise<void> {
    enforceAdmin(currentUser, 'update portal user role access');

    const cleanUid = sanitizeId(targetUid);
    const existingUser = this.portalUsers.find((u) => u.uid === cleanUid);
    if (!existingUser) {
      throw new Error('Target user profile not found.');
    }
    if (existingUser.email.toLowerCase() === 'hissansethi0@gmail.com' && updates.role !== 'ADMIN') {
      throw new Error('The primary bootstrapped administrator account must retain ADMIN access.');
    }

    const payload: Record<string, unknown> = {
      role: updates.role,
      updatedAt: serverTimestamp(),
    };

    if (updates.role === 'ADMIN') {
      payload.designation = clampStr(updates.designation || 'School Administrator', 120);
      payload.teacherId = null;
      payload.assignedClasses = null;
      payload.assignedSubjects = null;
      payload.studentId = null;
      payload.classSection = null;
    } else if (updates.role === 'TEACHER') {
      const tch = this.teachers.find((t) => t.id === updates.teacherId);
      if (!tch) {
        throw new Error('Select a Teacher profile to assign TEACHER access.');
      }
      payload.teacherId = tch.id;
      payload.assignedClasses = (tch.assignedClasses || []).slice(0, 10);
      payload.assignedSubjects = (tch.assignedSubjects || []).slice(0, 20);
      payload.designation = clampStr(tch.qualification || 'Faculty Member', 120);
      if (tch.phone) payload.phone = clampStr(tch.phone, 32);
      payload.studentId = null;
      payload.classSection = null;
    } else if (updates.role === 'STUDENT') {
      const st = this.students.find((s) => s.studentId === updates.studentId || s.id === updates.studentId);
      if (!st) {
        throw new Error('Select a Student profile to assign STUDENT access.');
      }
      payload.studentId = st.studentId;
      payload.classSection = st.classSection;
      payload.designation = clampStr(`Student (Roll No: ${st.rollNumber || 'N/A'})`, 120);
      payload.teacherId = null;
      payload.assignedClasses = null;
      payload.assignedSubjects = null;
    } else {
      payload.designation = 'Pending Role Assignment';
      payload.teacherId = null;
      payload.assignedClasses = null;
      payload.assignedSubjects = null;
      payload.studentId = null;
      payload.classSection = null;
    }

    try {
      await update(ref(rtdb, `users/${cleanUid}`), payload);
      await this.logAction(
        currentUser,
        'UPDATE_USER_ROLE',
        existingUser.email,
        `Updated access role from ${existingUser.role} to ${updates.role}`
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.UPDATE, `users/${cleanUid}`);
    }
  }

  public async deletePortalUser(currentUser: UserProfile | null, targetUid: string): Promise<void> {
    enforceAdmin(currentUser, 'revoke portal user access record');
    const cleanUid = sanitizeId(targetUid);
    const existingUser = this.portalUsers.find((u) => u.uid === cleanUid);
    if (existingUser && existingUser.email.toLowerCase() === 'hissansethi0@gmail.com') {
      throw new Error('Cannot remove primary bootstrapped administrator profile.');
    }
    try {
      await remove(ref(rtdb, `users/${cleanUid}`));
      await this.logAction(
        currentUser,
        'REVOKE_USER_ACCESS',
        existingUser?.email || cleanUid,
        'Removed user access profile from Realtime Database'
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, `users/${cleanUid}`);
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
      admissionNumber: studentData.admissionNumber ? clampStr(studentData.admissionNumber, 48) : undefined,
      admissionType: studentData.admissionType || 'new_admission',
      admittedClass: studentData.admittedClass ? clampStr(studentData.admittedClass, 32) : undefined,
      previousSchool: studentData.previousSchool ? clampStr(studentData.previousSchool, 160) : undefined,
      bFormNumber: studentData.bFormNumber ? clampStr(studentData.bFormNumber, 32) : undefined,
      electiveGroup: studentData.electiveGroup,
      admissionRemarks: studentData.admissionRemarks ? clampStr(studentData.admissionRemarks, 500) : undefined,
    };

    const dobHash = newStudent.dateOfBirth ? await hashVerificationValue(newStudent.dateOfBirth) : undefined;
    const pinHash = newStudent.verifiedPin ? await hashVerificationValue(newStudent.verifiedPin) : undefined;

    const multiUpdate: Record<string, unknown> = {
      [`students/${generatedId}`]: stripUndefined({
        ...newStudent,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
      [`public_results/${generatedId}`]: stripUndefined({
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
      }),
    };

    try {
      await update(ref(rtdb), multiUpdate);
      await this.logAction(
        currentUser,
        newStudent.admissionType === 'old_record' ? 'ADMIT_OLD_STUDENT' : 'CREATE_STUDENT',
        `${newStudent.studentId} (${newStudent.name})`,
        `Added to Class ${newStudent.classSection}${newStudent.admissionNumber ? ` • Reg: ${newStudent.admissionNumber}` : ''}`
      );
      return newStudent;
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, `students/${generatedId}`);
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
        await update(ref(rtdb, `students/${existingStudent.id}`), teacherPayload);
        await this.syncPublicResultStudentFields(existingStudent, {
          progressNotes: teacherPayload.progressNotes as string | undefined,
        });
        return { ...existingStudent, ...updates };
      } catch (error) {
        handleDatabaseError(error, OperationType.UPDATE, `students/${existingStudent.id}`);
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
      address: updates.address !== undefined ? clampStr(updates.address, 300) : existingStudent.address,
      phoneNumber: updates.phoneNumber !== undefined ? clampStr(updates.phoneNumber, 32) : existingStudent.phoneNumber,
      admissionNumber:
        updates.admissionNumber !== undefined ? clampStr(updates.admissionNumber, 48) : existingStudent.admissionNumber,
      admissionType: updates.admissionType ?? existingStudent.admissionType,
      admittedClass:
        updates.admittedClass !== undefined ? clampStr(updates.admittedClass, 32) : existingStudent.admittedClass,
      previousSchool:
        updates.previousSchool !== undefined ? clampStr(updates.previousSchool, 160) : existingStudent.previousSchool,
      bFormNumber: updates.bFormNumber !== undefined ? clampStr(updates.bFormNumber, 32) : existingStudent.bFormNumber,
      electiveGroup: updates.electiveGroup !== undefined ? updates.electiveGroup : existingStudent.electiveGroup,
      admissionRemarks:
        updates.admissionRemarks !== undefined
          ? clampStr(updates.admissionRemarks, 500)
          : existingStudent.admissionRemarks,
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
      address: merged.address || null,
      phoneNumber: merged.phoneNumber || null,
      verifiedPin: merged.verifiedPin,
      email: merged.email ?? null,
      admissionNumber: merged.admissionNumber || null,
      admissionType: merged.admissionType || null,
      admittedClass: merged.admittedClass || null,
      previousSchool: merged.previousSchool || null,
      bFormNumber: merged.bFormNumber || null,
      electiveGroup: merged.electiveGroup || null,
      admissionRemarks: merged.admissionRemarks || null,
      updatedAt: serverTimestamp(),
    });

    try {
      await update(ref(rtdb, `students/${existingStudent.id}`), adminUpdate);
      await this.syncPublicResultStudentFields(merged);
      await this.logAction(
        currentUser,
        'UPDATE_STUDENT',
        `${merged.studentId} (${merged.name})`,
        'Updated profile fields'
      );
      return merged;
    } catch (error) {
      handleDatabaseError(error, OperationType.UPDATE, `students/${existingStudent.id}`);
    }
  }

  private async syncPublicResultStudentFields(
    student: Student,
    extra?: { progressNotes?: string }
  ): Promise<void> {
    const pubRef = ref(rtdb, `public_results/${student.studentId}`);
    const snap = await get(pubRef);
    const dobHash = student.dateOfBirth ? await hashVerificationValue(student.dateOfBirth) : undefined;
    const pinHash = student.verifiedPin ? await hashVerificationValue(student.verifiedPin) : undefined;

    if (snap.exists()) {
      await update(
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
      await set(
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

    try {
      await update(ref(rtdb), {
        [`students/${target.id}`]: null,
        [`public_results/${target.studentId}`]: null,
      });
      await this.logAction(
        currentUser,
        'DELETE_STUDENT',
        `${target.studentId} (${target.name})`,
        'Removed profile from Realtime Database registry'
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, `students/${target.id}`);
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
      await set(
        ref(rtdb, `teachers/${teacherId}`),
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
      handleDatabaseError(error, OperationType.CREATE, `teachers/${teacherId}`);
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
      await update(
        ref(rtdb, `teachers/${teacherId}`),
        stripUndefined({
          email: updated.email,
          assignedClasses: updated.assignedClasses,
          assignedSubjects: updated.assignedSubjects,
          phone: updated.phone,
          qualification: updated.qualification,
          updatedAt: serverTimestamp(),
        })
      );

      // Sync any linked user accounts in /users
      const userUpdates: Record<string, unknown> = {};
      this.portalUsers
        .filter((u) => u.teacherId === teacherId)
        .forEach((u) => {
          userUpdates[`users/${u.uid}/assignedClasses`] = updated.assignedClasses;
          userUpdates[`users/${u.uid}/assignedSubjects`] = updated.assignedSubjects;
          userUpdates[`users/${u.uid}/updatedAt`] = serverTimestamp();
        });
      if (Object.keys(userUpdates).length > 0) {
        await update(ref(rtdb), userUpdates);
      }

      await this.logAction(
        currentUser,
        'UPDATE_TEACHER_ASSIGNMENTS',
        updated.name,
        `Updated assignments (${updated.assignedClasses.join(', ')})`
      );
      return updated;
    } catch (error) {
      handleDatabaseError(error, OperationType.UPDATE, `teachers/${teacherId}`);
    }
  }

  public async deleteTeacher(currentUser: UserProfile | null, teacherId: string): Promise<void> {
    enforceAdmin(currentUser, 'delete a teacher record');
    const target = this.teachers.find((t) => t.id === teacherId);
    if (!target) return;

    try {
      await remove(ref(rtdb, `teachers/${teacherId}`));
      await this.logAction(
        currentUser,
        'DELETE_TEACHER',
        `${target.name} (${target.email})`,
        'Removed teacher profile from Realtime Database'
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, `teachers/${teacherId}`);
    }
  }

  // --- CLASS SECTION METHODS ---
  public getClassSections(): ClassSection[] {
    return this.classes;
  }

  public getClassSectionById(classSectionId: string): ClassSection | undefined {
    return this.classes.find((cs) => cs.id === classSectionId);
  }

  public getClassTeacherSections(currentUser: UserProfile | null): ClassSection[] {
    if (!currentUser || currentUser.role !== 'TEACHER') return [];
    return this.classes.filter((cls) => isUserClassTeacherForSection(currentUser, cls, this.teachers));
  }

  public isClassTeacherForSection(currentUser: UserProfile | null, classSectionId: string): boolean {
    const cls = this.getClassSectionById(classSectionId);
    return isUserClassTeacherForSection(currentUser, cls, this.teachers);
  }

  public async updateClassTeacher(
    currentUser: UserProfile | null,
    classSectionId: string,
    input: { teacherId?: string; teacherName: string }
  ): Promise<void> {
    enforceAdmin(currentUser, 'change class teacher assignment');
    const existing = this.classes.find((cs) => cs.id === classSectionId);
    if (!existing) throw new Error(`Class section ${classSectionId} not found.`);

    const matchedTeacher = input.teacherId
      ? this.teachers.find((t) => t.id === input.teacherId)
      : this.teachers.find((t) => t.name.trim().toLowerCase() === input.teacherName.trim().toLowerCase());

    const cleanName = clampStr(matchedTeacher?.name || input.teacherName, 120);
    if (!cleanName) {
      throw new Error('Please provide or select a Class Teacher name.');
    }

    try {
      const updates: Record<string, unknown> = {
        [`classes/${classSectionId}`]: stripUndefined({
          ...existing,
          classTeacherId: matchedTeacher?.id || undefined,
          classTeacherName: cleanName,
          updatedAt: serverTimestamp(),
        }),
      };

      // Ensure designated Class Teacher also has this section in their assignedClasses
      if (matchedTeacher && !matchedTeacher.assignedClasses.includes(classSectionId)) {
        const nextClasses = [...matchedTeacher.assignedClasses, classSectionId].slice(0, 10);
        updates[`teachers/${matchedTeacher.id}/assignedClasses`] = nextClasses;
        updates[`teachers/${matchedTeacher.id}/updatedAt`] = serverTimestamp();
        this.portalUsers
          .filter((u) => u.teacherId === matchedTeacher.id)
          .forEach((u) => {
            updates[`users/${u.uid}/assignedClasses`] = nextClasses;
            updates[`users/${u.uid}/updatedAt`] = serverTimestamp();
          });
      }

      await update(ref(rtdb), updates);
      await this.logAction(
        currentUser,
        'UPDATE_CLASS_TEACHER',
        classSectionId,
        `Assigned Class Teacher: ${cleanName}`
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.UPDATE, `classes/${classSectionId}`);
    }
  }

  public async updateClassTeacherName(
    currentUser: UserProfile | null,
    classSectionId: string,
    teacherName: string
  ): Promise<void> {
    await this.updateClassTeacher(currentUser, classSectionId, { teacherName });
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
        await update(ref(rtdb, `results/${resultId}`), resultDocPayload);
      } else {
        await set(ref(rtdb, `results/${resultId}`), resultDocPayload);
      }

      // Sync PII-free public verification card
      const student = this.getStudentByUniqueId(newResult.studentId);
      const pubRef = ref(rtdb, `public_results/${newResult.studentId}`);
      const pubSnap = await get(pubRef);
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
        ? (Array.isArray((pubSnap.val() as Record<string, unknown>).exams)
            ? ((pubSnap.val() as Record<string, unknown>).exams as Array<Record<string, unknown>>)
            : []
          ).filter((e) => e.id !== newResult.id && e.examName !== newResult.examName)
        : [];
      const nextExams = [examSummary, ...currentExams].slice(0, 20);

      if (pubSnap.exists()) {
        await update(pubRef, {
          exams: nextExams,
          updatedAt: serverTimestamp(),
        });
      } else if (student) {
        const dobHash = student.dateOfBirth ? await hashVerificationValue(student.dateOfBirth) : undefined;
        const pinHash = student.verifiedPin ? await hashVerificationValue(student.verifiedPin) : undefined;
        await set(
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
      handleDatabaseError(error, OperationType.WRITE, `results/${resultId}`);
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
      await set(ref(rtdb, `remarks/${remarkId}`), {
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
      handleDatabaseError(error, OperationType.CREATE, `remarks/${remarkId}`);
    }
  }

  public async deleteRemark(currentUser: UserProfile | null, remarkId: string): Promise<void> {
    const remark = this.remarks.find((rm) => rm.id === remarkId);
    if (!remark) return;

    enforceRemarkEdit(currentUser, remark);

    try {
      await remove(ref(rtdb, `remarks/${remarkId}`));
      await this.logAction(currentUser, 'DELETE_REMARK', remark.studentId, 'Removed remark');
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, `remarks/${remarkId}`);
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
      await set(ref(rtdb, `progress/${progressId}`), {
        ...newPrg,
        createdAt: serverTimestamp(),
      });

      if (currentUser && (currentUser.role === 'ADMIN' || canTeacherAccessStudent(currentUser, student))) {
        await update(ref(rtdb, `students/${student.id}`), {
          academicProgress: status,
          progressNotes: newPrg.note,
          updatedAt: serverTimestamp(),
        });
        const pubSnap = await get(ref(rtdb, `public_results/${student.studentId}`));
        if (pubSnap.exists()) {
          await update(ref(rtdb, `public_results/${student.studentId}`), {
            progressNotes: newPrg.note,
            updatedAt: serverTimestamp(),
          });
        }
      }

      await this.logAction(currentUser, 'UPDATE_PROGRESS', `${student.studentId} (${student.name})`, `Status: ${status}`);
      return newPrg;
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, `progress/${progressId}`);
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
      await set(ref(rtdb, `timetables/${entryId}`), {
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
      handleDatabaseError(error, OperationType.CREATE, `timetables/${entryId}`);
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
      await set(
        ref(rtdb, `news/${newsId}`),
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
      handleDatabaseError(error, OperationType.CREATE, `news/${newsId}`);
    }
  }

  public async deleteAnnouncement(currentUser: UserProfile | null, newsId: string): Promise<void> {
    enforceAdmin(currentUser, 'delete school announcements');
    try {
      await remove(ref(rtdb, `news/${newsId}`));
      await this.logAction(currentUser, 'DELETE_ANNOUNCEMENT', newsId, 'Deleted announcement');
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, `news/${newsId}`);
    }
  }

  public async togglePublishAnnouncement(currentUser: UserProfile | null, newsId: string): Promise<void> {
    enforceAdmin(currentUser, 'change news publication status');
    const target = this.news.find((n) => n.id === newsId);
    if (!target) return;

    const nextPublished = !target.published;
    try {
      await update(ref(rtdb, `news/${newsId}`), { published: nextPublished });
      await this.logAction(
        currentUser,
        'TOGGLE_NEWS',
        target.title,
        `Status: ${nextPublished ? 'Published' : 'Draft'}`
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.UPDATE, `news/${newsId}`);
    }
  }

  // --- DYNAMIC SCHOOL PHOTOS & MEDIA (NOT STORED IN CODE) ---
  public getSiteMedia(): SiteMediaSettings {
    return this.siteMedia;
  }

  public isSiteMediaLoaded(): boolean {
    return this.siteMediaLoaded;
  }

  public async updateSiteMedia(
    currentUser: UserProfile | null,
    partial: Partial<Omit<SiteMediaSettings, 'gallery' | 'updatedAt' | 'updatedBy'>>
  ): Promise<void> {
    enforceAdmin(currentUser, 'update school photos and branding media');

    const nowDate = new Date().toISOString().split('T')[0];
    const updates: Record<string, unknown> = {
      updatedAt: nowDate,
      updatedBy: clampStr(currentUser?.name || currentUser?.email || 'Admin', 120),
    };

    const urlKeys: Array<'logoUrl' | 'heroBannerUrl' | 'campusTourUrl' | 'principalPhotoUrl'> = [
      'logoUrl',
      'heroBannerUrl',
      'campusTourUrl',
      'principalPhotoUrl',
    ];

    for (const key of urlKeys) {
      if (key in partial) {
        const raw = partial[key];
        if (!raw || !raw.trim()) {
          updates[key] = null;
        } else {
          const clean = this.sanitizeMediaUrl(raw);
          if (!clean) {
            throw new Error('Image must be a valid uploaded photo or an https:// / http:// image link.');
          }
          if (clean.length > 450000) {
            throw new Error('Image payload is too large. Please upload a smaller image or use an HTTPS link.');
          }
          updates[key] = clean;
        }
      }
    }

    const fitKeys: Array<'heroBannerFit' | 'campusTourFit' | 'principalPhotoFit'> = [
      'heroBannerFit',
      'campusTourFit',
      'principalPhotoFit',
    ];
    for (const key of fitKeys) {
      if (key in partial) {
        const fit = partial[key];
        updates[key] = fit === 'contain' || fit === 'cover' ? fit : null;
      }
    }

    if ('principalName' in partial) {
      const val = clampStr(partial.principalName, 120);
      updates.principalName = val || null;
    }
    if ('principalTitle' in partial) {
      const val = clampStr(partial.principalTitle, 120);
      updates.principalTitle = val || null;
    }
    if ('principalMessage' in partial) {
      const val = clampStr(partial.principalMessage, 2000);
      updates.principalMessage = val || null;
    }

    try {
      await update(ref(rtdb, 'siteMedia'), updates);
      this.saveSiteMediaCache({
        ...this.siteMedia,
        ...partial,
        gallery: this.siteMedia.gallery,
        logoUrl:
          'logoUrl' in partial ? (partial.logoUrl || undefined) : this.siteMedia.logoUrl,
        heroBannerUrl:
          'heroBannerUrl' in partial
            ? (partial.heroBannerUrl || undefined)
            : this.siteMedia.heroBannerUrl,
        campusTourUrl:
          'campusTourUrl' in partial
            ? (partial.campusTourUrl || undefined)
            : this.siteMedia.campusTourUrl,
        principalPhotoUrl:
          'principalPhotoUrl' in partial
            ? (partial.principalPhotoUrl || undefined)
            : this.siteMedia.principalPhotoUrl,
        updatedAt: nowDate,
      });
      await this.logAction(
        currentUser,
        'UPDATE_SITE_MEDIA',
        'SITE_MEDIA',
        `Updated school media fields: ${Object.keys(partial).join(', ')}`
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.UPDATE, 'siteMedia');
    }
  }

  public async addCampusPhoto(
    currentUser: UserProfile | null,
    item: Omit<CampusPhotoItem, 'id' | 'uploadedAt'>
  ): Promise<CampusPhotoItem> {
    enforceAdmin(currentUser, 'upload campus gallery photo');

    const cleanUrl = this.sanitizeMediaUrl(item.imageUrl);
    if (!cleanUrl) {
      throw new Error('Please upload an image file or paste a valid https:// image URL.');
    }
    if (cleanUrl.length > 450000) {
      throw new Error('Photo is too large. Please pick a smaller image or paste an HTTPS link.');
    }

    const photoId = sanitizeId(`photo-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
    const uploadedAt = new Date().toISOString().split('T')[0];

    const record: CampusPhotoItem = {
      id: photoId,
      title: clampStr(item.title, 120) || 'Campus Photo',
      category: item.category || 'Campus',
      imageUrl: cleanUrl,
      caption: item.caption ? clampStr(item.caption, 400) : undefined,
      fitMode: item.fitMode === 'contain' || item.fitMode === 'cover' ? item.fitMode : 'cover',
      uploadedAt,
    };

    try {
      await set(
        ref(rtdb, `siteMedia/gallery/${photoId}`),
        stripUndefined({
          ...record,
          createdAt: serverTimestamp(),
        })
      );
      await this.logAction(currentUser, 'ADD_CAMPUS_PHOTO', record.title, `Category: ${record.category}`);
      return record;
    } catch (error) {
      handleDatabaseError(error, OperationType.CREATE, `siteMedia/gallery/${photoId}`);
    }
  }

  public async updateCampusPhoto(
    currentUser: UserProfile | null,
    photoId: string,
    patch: Partial<Omit<CampusPhotoItem, 'id' | 'uploadedAt'>>
  ): Promise<void> {
    enforceAdmin(currentUser, 'edit campus gallery photo');
    const cleanId = sanitizeId(photoId);
    const updates: Record<string, unknown> = {};

    if ('title' in patch) updates.title = clampStr(patch.title, 120) || 'Campus Photo';
    if ('category' in patch && patch.category) updates.category = patch.category;
    if ('caption' in patch) updates.caption = clampStr(patch.caption, 400) || null;
    if ('fitMode' in patch) {
      updates.fitMode =
        patch.fitMode === 'contain' || patch.fitMode === 'cover' ? patch.fitMode : 'cover';
    }
    if ('imageUrl' in patch && patch.imageUrl !== undefined) {
      const cleanUrl = this.sanitizeMediaUrl(patch.imageUrl);
      if (!cleanUrl) {
        throw new Error('Please upload a valid image or paste an https:// image link.');
      }
      if (cleanUrl.length > 450000) {
        throw new Error('Photo is too large. Please pick a smaller image or paste an HTTPS link.');
      }
      updates.imageUrl = cleanUrl;
    }

    try {
      await update(ref(rtdb, `siteMedia/gallery/${cleanId}`), updates);
      await this.logAction(currentUser, 'UPDATE_CAMPUS_PHOTO', cleanId, 'Updated campus gallery photo');
    } catch (error) {
      handleDatabaseError(error, OperationType.UPDATE, `siteMedia/gallery/${cleanId}`);
    }
  }

  public async deleteCampusPhoto(currentUser: UserProfile | null, photoId: string): Promise<void> {
    enforceAdmin(currentUser, 'delete campus gallery photo');
    const cleanId = sanitizeId(photoId);
    try {
      await remove(ref(rtdb, `siteMedia/gallery/${cleanId}`));
      await this.logAction(currentUser, 'DELETE_CAMPUS_PHOTO', cleanId, 'Removed campus gallery photo');
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, `siteMedia/gallery/${cleanId}`);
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
    const student = this.getStudentByUniqueId(studentId);
    if (!student) throw new Error(`Student ${studentId} not found.`);

    const classSectionObj = this.getClassSectionById(student.classSection);
    enforceClassTeacherAttendanceAccess(currentUser, student.classSection, classSectionObj, this.teachers);

    if (!currentUser) {
      throw new AccessDeniedError('ACCESS DENIED: Authentication required.');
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
        await update(ref(rtdb, `attendance/${entry.id}`), {
          status: entry.status,
          markedBy: entry.markedBy,
          markedByUid: markerUid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await set(ref(rtdb, `attendance/${entry.id}`), {
          ...entry,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await this.logAction(currentUser, 'MARK_ATTENDANCE', student.studentId, `Status: ${status} (${date})`);
      return entry;
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, `attendance/${entry.id}`);
    }
  }

  // --- PUBLIC ADMISSION APPLICATION METHODS (APPLY ONLY, NO ACCOUNT CREATION) ---
  public async submitAdmissionApplication(input: {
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
  }): Promise<AdmissionApplication> {
    const cleanName = clampStr(input.studentName, 120);
    const cleanGuardian = clampStr(input.guardianName, 120);
    const cleanPhone = clampStr(input.guardianPhone, 32);
    const cleanAddress = clampStr(input.address, 300);

    if (!cleanName || !cleanGuardian || !cleanPhone || !cleanAddress) {
      throw new Error('Please fill in all required student, guardian, phone, and address fields.');
    }

    const year = new Date().getFullYear();
    const randDigits = String(Math.floor(1000 + Math.random() * 9000));
    const appNumber = `${year}${randDigits}`;
    const submittedAt = new Date().toISOString().split('T')[0];

    const application: AdmissionApplication = {
      id: appNumber,
      applicationNumber: appNumber,
      studentName: cleanName,
      guardianName: cleanGuardian,
      dateOfBirth: clampStr(input.dateOfBirth, 32),
      bFormNumber: input.bFormNumber ? clampStr(input.bFormNumber, 32) : undefined,
      applyingClass: clampStr(input.applyingClass, 32),
      preferredSection: input.preferredSection ? clampStr(input.preferredSection, 16) : undefined,
      electiveGroup: input.electiveGroup,
      subjects: (input.subjects || []).slice(0, 15).map((s) => clampStr(s, 64)).filter(Boolean),
      guardianPhone: cleanPhone,
      guardianEmail: input.guardianEmail ? clampStr(input.guardianEmail.toLowerCase(), 120) : undefined,
      address: cleanAddress,
      previousSchool: input.previousSchool ? clampStr(input.previousSchool, 160) : undefined,
      lastClassPassed: input.lastClassPassed ? clampStr(input.lastClassPassed, 48) : undefined,
      photoUrl: input.photoUrl ? input.photoUrl.slice(0, 80000) : undefined,
      remarks: input.remarks ? clampStr(input.remarks, 500) : undefined,
      status: 'Pending Review',
      submittedAt,
    };

    const publicCard: PublicAdmissionStatus = {
      applicationNumber: application.applicationNumber,
      applicantName: application.studentName,
      applyingClass: application.applyingClass,
      electiveGroup: application.electiveGroup,
      status: 'Pending Review',
      submittedAt,
    };

    try {
      await update(ref(rtdb), {
        [`admissionApplications/${appNumber}`]: stripUndefined({
          ...application,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        [`public_admission_status/${appNumber}`]: stripUndefined({
          ...publicCard,
          updatedAt: serverTimestamp(),
        }),
      });
      return application;
    } catch (error) {
      handleDatabaseError(error, OperationType.CREATE, `admissionApplications/${appNumber}`);
    }
  }

  public async fetchPublicAdmissionStatus(applicationNumber: string): Promise<PublicAdmissionStatus | null> {
    const rawTrimmed = applicationNumber.trim().toUpperCase();
    const digitsOnly = rawTrimmed.replace(/\D/g, '');
    const cleanId = sanitizeId(digitsOnly || rawTrimmed, '2026');
    if (!cleanId) return null;
    try {
      const snap = await get(ref(rtdb, `public_admission_status/${cleanId}`));
      if (snap.exists()) {
        return snap.val() as PublicAdmissionStatus;
      }
      if (rawTrimmed !== cleanId) {
        const legacySnap = await get(ref(rtdb, `public_admission_status/${sanitizeId(rawTrimmed)}`));
        if (legacySnap.exists()) return legacySnap.val() as PublicAdmissionStatus;
      }
      return null;
    } catch (error) {
      handleDatabaseError(error, OperationType.GET, `public_admission_status/${cleanId}`);
    }
  }

  public getAdmissionApplications(currentUser: UserProfile | null): AdmissionApplication[] {
    if (!currentUser || currentUser.role !== 'ADMIN') return [];
    return this.admissionApplications;
  }

  public async updateAdmissionApplicationStatus(
    currentUser: UserProfile | null,
    appId: string,
    status: AdmissionApplicationStatus,
    adminNote?: string,
    admittedStudentId?: string
  ): Promise<void> {
    enforceAdmin(currentUser, 'update admission application status');
    const cleanId = sanitizeId(appId);
    const existing = this.admissionApplications.find((a) => a.id === cleanId);
    if (!existing) throw new Error('Admission application not found.');

    const cleanNote = adminNote ? clampStr(adminNote, 400) : undefined;
    const cleanStudentId = admittedStudentId ? clampStr(admittedStudentId, 32) : undefined;

    try {
      await update(ref(rtdb), {
        [`admissionApplications/${cleanId}/status`]: status,
        [`admissionApplications/${cleanId}/adminNote`]: cleanNote || null,
        [`admissionApplications/${cleanId}/admittedStudentId`]: cleanStudentId || existing.admittedStudentId || null,
        [`admissionApplications/${cleanId}/updatedAt`]: serverTimestamp(),
        [`public_admission_status/${existing.applicationNumber}`]: stripUndefined({
          applicationNumber: existing.applicationNumber,
          applicantName: existing.studentName,
          applyingClass: existing.applyingClass,
          electiveGroup: existing.electiveGroup,
          status,
          submittedAt: existing.submittedAt,
          adminNote: cleanNote || undefined,
          admittedStudentId: cleanStudentId || existing.admittedStudentId || undefined,
          updatedAt: serverTimestamp(),
        }),
      });
      await this.logAction(
        currentUser,
        'UPDATE_ADMISSION_APPLICATION',
        existing.applicationNumber,
        `Status set to ${status}${cleanStudentId ? ` (Admitted ID: ${cleanStudentId})` : ''}`
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.UPDATE, `admissionApplications/${cleanId}`);
    }
  }

  public async deleteAdmissionApplication(currentUser: UserProfile | null, appId: string): Promise<void> {
    enforceAdmin(currentUser, 'remove admission application record');
    const cleanId = sanitizeId(appId);
    const existing = this.admissionApplications.find((a) => a.id === cleanId);
    try {
      await update(ref(rtdb), {
        [`admissionApplications/${cleanId}`]: null,
        ...(existing ? { [`public_admission_status/${existing.applicationNumber}`]: null } : {}),
      });
      await this.logAction(currentUser, 'DELETE_ADMISSION_APPLICATION', cleanId, 'Removed admission application');
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, `admissionApplications/${cleanId}`);
    }
  }

  // --- ADMIN TEACHER ATTENDANCE METHODS ---
  public getAllTeacherAttendance(currentUser: UserProfile | null): TeacherAttendance[] {
    if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'TEACHER')) return [];
    return this.teacherAttendance;
  }

  public getTeacherAttendanceByDate(currentUser: UserProfile | null, date: string): TeacherAttendance[] {
    if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'TEACHER')) return [];
    return this.teacherAttendance.filter((att) => att.date === date);
  }

  public async markTeacherAttendance(
    currentUser: UserProfile | null,
    input: {
      teacherId: string;
      date: string;
      status: TeacherAttendanceStatus;
      checkInTime?: string;
      note?: string;
    }
  ): Promise<TeacherAttendance> {
    enforceAdmin(currentUser, 'mark faculty teacher attendance');
    const teacher = this.teachers.find((t) => t.id === input.teacherId);
    if (!teacher) throw new Error('Selected teacher profile not found.');

    const attId = sanitizeId(`tchatt-${teacher.id}-${input.date}`).slice(0, 96);
    const markerUid = auth.currentUser?.uid || currentUser?.uid || 'admin';
    const existing = this.teacherAttendance.find(
      (att) => att.teacherId === teacher.id && att.date === input.date
    );

    const record: TeacherAttendance = {
      id: existing ? existing.id : attId,
      teacherId: teacher.id,
      teacherName: teacher.name,
      date: clampStr(input.date, 32),
      status: input.status,
      checkInTime: input.checkInTime ? clampStr(input.checkInTime, 16) : undefined,
      note: input.note ? clampStr(input.note, 250) : undefined,
      markedBy: clampStr(currentUser?.name || 'School Admin', 120),
      markedByUid: markerUid,
    };

    try {
      await set(
        ref(rtdb, `teacherAttendance/${record.id}`),
        stripUndefined({
          ...record,
          createdAt: existing ? undefined : serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      await this.logAction(
        currentUser,
        'MARK_TEACHER_ATTENDANCE',
        `${teacher.name} (${input.date})`,
        `Status: ${input.status}${record.note ? ` • ${record.note}` : ''}`
      );
      return record;
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, `teacherAttendance/${record.id}`);
    }
  }

  public async bulkMarkTeachersPresent(
    currentUser: UserProfile | null,
    date: string,
    checkInTime = '07:50'
  ): Promise<number> {
    enforceAdmin(currentUser, 'bulk mark teacher attendance');
    const markerUid = auth.currentUser?.uid || currentUser?.uid || 'admin';
    const existingIds = new Set(
      this.teacherAttendance.filter((a) => a.date === date).map((a) => a.teacherId)
    );
    const updates: Record<string, unknown> = {};
    let count = 0;

    this.teachers.forEach((tch) => {
      if (existingIds.has(tch.id)) return;
      const attId = sanitizeId(`tchatt-${tch.id}-${date}`).slice(0, 96);
      updates[`teacherAttendance/${attId}`] = stripUndefined({
        id: attId,
        teacherId: tch.id,
        teacherName: tch.name,
        date,
        status: 'Present',
        checkInTime,
        markedBy: clampStr(currentUser?.name || 'School Admin', 120),
        markedByUid: markerUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count++;
    });

    if (count === 0) return 0;

    try {
      await update(ref(rtdb), updates);
      await this.logAction(
        currentUser,
        'BULK_TEACHER_ATTENDANCE',
        date,
        `Marked ${count} unmarked teachers Present`
      );
      return count;
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, 'teacherAttendance');
    }
  }

  // --- ADMIN TEACHER ARRANGEMENTS (SUBSTITUTE DUTY) METHODS ---
  public getAllTeacherArrangements(currentUser: UserProfile | null): TeacherArrangement[] {
    if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'TEACHER')) return [];
    return this.teacherArrangements;
  }

  public getTeacherArrangementsByDate(currentUser: UserProfile | null, date: string): TeacherArrangement[] {
    if (!currentUser || (currentUser.role !== 'ADMIN' && currentUser.role !== 'TEACHER')) return [];
    return this.teacherArrangements.filter((a) => a.date === date);
  }

  public async saveTeacherArrangement(
    currentUser: UserProfile | null,
    input: Omit<TeacherArrangement, 'id' | 'createdBy' | 'createdAt'> & { id?: string }
  ): Promise<TeacherArrangement> {
    enforceAdmin(currentUser, 'manage teacher substitution arrangements');

    if (input.absentTeacherId === input.substituteTeacherId) {
      throw new Error('Substitute teacher must be different from the absent teacher.');
    }

    const arrId = input.id ? sanitizeId(input.id) : sanitizeId(`arr-${input.date}-${Date.now()}`);
    const createdAt = new Date().toISOString().split('T')[0];

    const record: TeacherArrangement = {
      id: arrId,
      date: clampStr(input.date, 32),
      day: clampStr(input.day, 24),
      periodLabel: clampStr(input.periodLabel, 48),
      startTime: clampStr(input.startTime, 16),
      endTime: clampStr(input.endTime, 16),
      classSection: clampStr(input.classSection, 16),
      subject: clampStr(input.subject, 80),
      room: input.room ? clampStr(input.room, 48) : undefined,
      absentTeacherId: clampStr(input.absentTeacherId, 128),
      absentTeacherName: clampStr(input.absentTeacherName, 120),
      substituteTeacherId: clampStr(input.substituteTeacherId, 128),
      substituteTeacherName: clampStr(input.substituteTeacherName, 120),
      instructions: input.instructions ? clampStr(input.instructions, 300) : undefined,
      status: input.status || 'Assigned',
      createdBy: clampStr(currentUser?.name || 'Admin', 120),
      createdAt,
    };

    try {
      await set(
        ref(rtdb, `teacherArrangements/${arrId}`),
        stripUndefined({
          ...record,
          updatedAt: serverTimestamp(),
        })
      );
      await this.logAction(
        currentUser,
        input.id ? 'UPDATE_TEACHER_ARRANGEMENT' : 'CREATE_TEACHER_ARRANGEMENT',
        `Class ${record.classSection} (${record.date})`,
        `${record.substituteTeacherName} covering for ${record.absentTeacherName} • ${record.periodLabel} (${record.subject})`
      );
      return record;
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, `teacherArrangements/${arrId}`);
    }
  }

  public async updateTeacherArrangementStatus(
    currentUser: UserProfile | null,
    arrangementId: string,
    status: TeacherArrangement['status']
  ): Promise<void> {
    enforceAdmin(currentUser, 'update teacher arrangement status');
    const cleanId = sanitizeId(arrangementId);
    try {
      await update(ref(rtdb, `teacherArrangements/${cleanId}`), {
        status,
        updatedAt: serverTimestamp(),
      });
      await this.logAction(currentUser, 'UPDATE_ARRANGEMENT_STATUS', cleanId, `Status: ${status}`);
    } catch (error) {
      handleDatabaseError(error, OperationType.UPDATE, `teacherArrangements/${cleanId}`);
    }
  }

  public async deleteTeacherArrangement(currentUser: UserProfile | null, arrangementId: string): Promise<void> {
    enforceAdmin(currentUser, 'delete teacher arrangement');
    const cleanId = sanitizeId(arrangementId);
    try {
      await remove(ref(rtdb, `teacherArrangements/${cleanId}`));
      await this.logAction(currentUser, 'DELETE_TEACHER_ARRANGEMENT', cleanId, 'Removed arrangement duty');
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, `teacherArrangements/${cleanId}`);
    }
  }

  // --- STUDENT FEE MANAGEMENT METHODS ---
  public getFeeStructures(): FeeStructure[] {
    return this.feeStructures.length > 0 ? this.feeStructures : DEFAULT_FEE_STRUCTURES;
  }

  public getFeeStructureForClass(classSection: string): FeeStructure {
    const structures = this.getFeeStructures();
    const customOverride = structures.find((f) => f.id === classSection);
    if (customOverride) return customOverride;
    const targetWing = isSeniorClassSection(classSection) ? 'wing-senior' : 'wing-middle';
    return structures.find((f) => f.id === targetWing) || DEFAULT_FEE_STRUCTURES[0];
  }

  public async saveFeeStructure(
    currentUser: UserProfile | null,
    input: FeeStructure
  ): Promise<FeeStructure> {
    enforceAdmin(currentUser, 'update fee structures');
    const cleanId = sanitizeId(input.id || 'wing-middle');
    const cleanHeads: FeeHeadItem[] = (input.heads || [])
      .map((h) => ({
        title: clampStr(h.title, 80),
        amount: Math.max(0, Math.round(Number(h.amount) || 0)),
      }))
      .filter((h) => h.title.length > 0);

    if (cleanHeads.length === 0) {
      throw new Error('At least one fee head item is required.');
    }

    const record: FeeStructure = {
      id: cleanId,
      label: clampStr(input.label, 120) || cleanId,
      wing: input.wing || 'custom',
      heads: cleanHeads,
      dueDayOfMonth: Math.min(28, Math.max(1, Math.round(Number(input.dueDayOfMonth) || 10))),
      lateFinePerChallan: Math.max(0, Math.round(Number(input.lateFinePerChallan) || 0)),
      updatedAt: new Date().toISOString().split('T')[0],
    };

    try {
      await set(ref(rtdb, `feeStructures/${cleanId}`), stripUndefined(record));
      await this.logAction(
        currentUser,
        'SAVE_FEE_STRUCTURE',
        record.label,
        `Total Monthly Fee: PKR ${cleanHeads.reduce((s, h) => s + h.amount, 0).toLocaleString()}`
      );
      return record;
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, `feeStructures/${cleanId}`);
    }
  }

  public async saveFeeStructureForClasses(
    currentUser: UserProfile | null,
    classIds: string[],
    input: {
      heads: FeeHeadItem[];
      dueDayOfMonth: number;
      lateFinePerChallan: number;
      labelPrefix?: string;
    }
  ): Promise<FeeStructure[]> {
    enforceAdmin(currentUser, 'assign fee structure to selected classes');
    const cleanClassIds = Array.from(
      new Set(classIds.map((id) => sanitizeId(id)).filter((id) => id.length > 0))
    );
    if (cleanClassIds.length === 0) {
      throw new Error('Please check at least one class section.');
    }

    const cleanHeads: FeeHeadItem[] = (input.heads || [])
      .map((h) => ({
        title: clampStr(h.title, 80),
        amount: Math.max(0, Math.round(Number(h.amount) || 0)),
      }))
      .filter((h) => h.title.length > 0);

    if (cleanHeads.length === 0) {
      throw new Error('At least one fee head item is required.');
    }

    const total = cleanHeads.reduce((s, h) => s + h.amount, 0);
    if (total <= 0) {
      throw new Error('Please enter a valid fee amount greater than PKR 0.');
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const dueDay = Math.min(28, Math.max(1, Math.round(Number(input.dueDayOfMonth) || 10)));
    const lateFine = Math.max(0, Math.round(Number(input.lateFinePerChallan) || 0));

    const updates: Record<string, unknown> = {};
    const saved: FeeStructure[] = [];

    for (const classId of cleanClassIds) {
      const record: FeeStructure = {
        id: classId,
        label: input.labelPrefix
          ? clampStr(`${input.labelPrefix} (${classId})`, 120)
          : `Class ${classId} Fee Schedule`,
        wing: 'custom',
        heads: cleanHeads.map((h) => ({ ...h })),
        dueDayOfMonth: dueDay,
        lateFinePerChallan: lateFine,
        updatedAt: todayStr,
      };
      updates[`feeStructures/${classId}`] = stripUndefined(record);
      saved.push(record);
    }

    try {
      await update(ref(rtdb), updates);
      await this.logAction(
        currentUser,
        'SAVE_MULTI_CLASS_FEE_STRUCTURE',
        cleanClassIds.join(', '),
        `Assigned PKR ${total.toLocaleString()} monthly fee to ${cleanClassIds.length} class(es)`
      );
      return saved;
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, 'feeStructures');
    }
  }

  public getFeeChallans(currentUser: UserProfile | null): FeeChallan[] {
    if (!currentUser) return [];
    if (currentUser.role === 'ADMIN') return this.feeChallans;
    if (currentUser.role === 'STUDENT' && currentUser.studentId) {
      return this.feeChallans.filter((c) => c.studentId === currentUser.studentId);
    }
    return [];
  }

  public getFeeChallansForStudent(studentId: string): FeeChallan[] {
    return this.feeChallans.filter((c) => c.studentId === studentId);
  }

  public getFeePayments(currentUser: UserProfile | null): FeePayment[] {
    if (!currentUser) return [];
    if (currentUser.role === 'ADMIN') return this.feePayments;
    if (currentUser.role === 'STUDENT' && currentUser.studentId) {
      return this.feePayments.filter((p) => p.studentId === currentUser.studentId);
    }
    return [];
  }

  public getFeePaymentsForStudent(studentId: string): FeePayment[] {
    return this.feePayments.filter((p) => p.studentId === studentId);
  }

  public async generateFeeChallan(
    currentUser: UserProfile | null,
    input: {
      studentId: string;
      billingMonth: string;
      billingLabel?: string;
      dueDate: string;
      feeHeads?: FeeHeadItem[];
      concessionPercent?: number;
      lateFine?: number;
      remarks?: string;
      allowDuplicate?: boolean;
    }
  ): Promise<FeeChallan> {
    enforceAdmin(currentUser, 'generate student fee challans');
    const student = this.students.find((s) => s.studentId === input.studentId);
    if (!student) {
      throw new Error(`Student ID ${input.studentId} not found in school registry.`);
    }
    const billingMonth = clampStr(input.billingMonth, 16);
    if (!billingMonth) {
      throw new Error('Billing month is required.');
    }

    if (!input.allowDuplicate) {
      const existing = this.feeChallans.find(
        (c) => c.studentId === student.studentId && c.billingMonth === billingMonth && c.status !== 'Waived'
      );
      if (existing) {
        throw new Error(
          `Challan ${existing.challanNumber} already exists for ${student.name} (${formatBillingMonthLabel(billingMonth)}).`
        );
      }
    }

    const structure = this.getFeeStructureForClass(student.classSection);
    const heads: FeeHeadItem[] = (input.feeHeads && input.feeHeads.length > 0 ? input.feeHeads : structure.heads)
      .map((h) => ({
        title: clampStr(h.title, 80),
        amount: Math.max(0, Math.round(Number(h.amount) || 0)),
      }))
      .filter((h) => h.title.length > 0);

    const grossAmount = heads.reduce((sum, h) => sum + h.amount, 0);
    if (grossAmount <= 0) {
      throw new Error('Please enter a fee amount greater than PKR 0.');
    }
    const concessionPercent = Math.min(100, Math.max(0, Math.round(Number(input.concessionPercent) || 0)));
    const discountAmount = Math.round((grossAmount * concessionPercent) / 100);
    const lateFine = Math.max(0, Math.round(Number(input.lateFine) || 0));
    const netPayable = Math.max(0, grossAmount - discountAmount + lateFine);
    const monthCompact = billingMonth.replace(/[^0-9]/g, '') || String(Date.now()).slice(-6);
    const suffix = input.allowDuplicate ? `-${String(Date.now()).slice(-4)}` : '';
    const challanId = sanitizeId(`CH-${monthCompact}-${student.studentId}${suffix}`);
    const challanNumber = `FGEI-${monthCompact}-${student.studentId}${suffix}`;
    const todayStr = new Date().toISOString().split('T')[0];

    const record: FeeChallan = {
      id: challanId,
      challanNumber,
      studentId: student.studentId,
      studentName: student.name,
      guardianName: student.guardianName,
      classSection: student.classSection,
      rollNumber: student.rollNumber,
      academicSession: student.academicSession || '2025-2026',
      billingMonth,
      billingLabel: clampStr(input.billingLabel, 60) || formatBillingMonthLabel(billingMonth),
      feeHeads: heads,
      grossAmount,
      concessionPercent,
      discountAmount,
      lateFine,
      netPayable,
      paidAmount: 0,
      balanceDue: netPayable,
      dueDate: clampStr(input.dueDate, 20) || todayStr,
      status: netPayable === 0 ? 'Paid' : 'Unpaid',
      remarks: input.remarks ? clampStr(input.remarks, 240) : undefined,
      generatedBy: clampStr(currentUser?.name || 'Admin', 100),
      generatedAt: todayStr,
    };

    try {
      const payload = stripUndefined({
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const updates: Record<string, unknown> = {
        [`feeChallans/${challanId}`]: payload,
        [`studentFeeLedger/${student.studentId}/challans/${challanId}`]: payload,
      };
      await update(ref(rtdb), updates);
      await this.syncPublicFeeChallansSafe([record]);
      await this.logAction(
        currentUser,
        'GENERATE_FEE_CHALLAN',
        `${record.challanNumber} (${student.name})`,
        `Net Payable: PKR ${record.netPayable.toLocaleString()} for ${record.billingLabel}`
      );
      return record;
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, `feeChallans/${challanId}`);
    }
  }

  public async bulkGenerateClassFeeChallans(
    currentUser: UserProfile | null,
    input: {
      classSection?: string; // 'ALL' or specific class section
      classSections?: string[]; // Checked class sections e.g. ['6-A', '6-B', '7-A']
      billingMonth: string;
      billingLabel?: string;
      dueDate: string;
      customFeeAmount?: number;
      customFeeTitle?: string;
      concessionPercent?: number;
      extraHead?: FeeHeadItem;
      remarks?: string;
    }
  ): Promise<{ created: number; skipped: number }> {
    enforceAdmin(currentUser, 'bulk generate student fee challans');
    const billingMonth = clampStr(input.billingMonth, 16);
    if (!billingMonth) {
      throw new Error('Billing month is required for bulk challan generation.');
    }

    const selectedClassList =
      input.classSections && input.classSections.length > 0
        ? input.classSections
        : input.classSection && input.classSection !== 'ALL'
        ? [input.classSection]
        : [];

    if (input.classSections && input.classSections.length === 0) {
      throw new Error('Please select at least one class using the checkboxes.');
    }

    const selectedSet = new Set(selectedClassList);
    const targetStudents = this.students.filter(
      (s) =>
        s.status === 'active' &&
        (selectedSet.size === 0 || selectedSet.has(s.classSection))
    );

    if (targetStudents.length === 0) {
      throw new Error('No active students found in the selected class(es).');
    }

    const useCustomAmount =
      input.customFeeAmount !== undefined && input.customFeeAmount !== null && !Number.isNaN(Number(input.customFeeAmount));
    const parsedCustomAmount = useCustomAmount ? Math.max(0, Math.round(Number(input.customFeeAmount))) : 0;

    if (useCustomAmount && parsedCustomAmount <= 0) {
      throw new Error('Please enter a monthly fee amount greater than PKR 0.');
    }

    const existingKeys = new Set(
      this.feeChallans
        .filter((c) => c.billingMonth === billingMonth && c.status !== 'Waived')
        .map((c) => c.studentId)
    );

    const monthCompact = billingMonth.replace(/[^0-9]/g, '') || String(Date.now()).slice(-6);
    const todayStr = new Date().toISOString().split('T')[0];
    const concessionPercent = Math.min(100, Math.max(0, Math.round(Number(input.concessionPercent) || 0)));
    const updates: Record<string, unknown> = {};
    let created = 0;
    let skipped = 0;

    const createdRecords: FeeChallan[] = [];
    for (const st of targetStudents) {
      if (existingKeys.has(st.studentId)) {
        skipped++;
        continue;
      }

      let heads: FeeHeadItem[] = [];
      if (useCustomAmount) {
        heads = [
          {
            title: clampStr(input.customFeeTitle || 'Monthly Tuition Fee', 80) || 'Monthly Tuition Fee',
            amount: parsedCustomAmount,
          },
        ];
      } else {
        const structure = this.getFeeStructureForClass(st.classSection);
        heads = structure.heads.map((h) => ({ ...h })).filter((h) => h.amount > 0);
        if (heads.length === 0) {
          throw new Error(
            `No fee amount configured for Class ${st.classSection}. Please enter the fee amount directly or set a class fee schedule.`
          );
        }
      }

      if (input.extraHead && input.extraHead.title.trim() && Number(input.extraHead.amount) > 0) {
        heads.push({
          title: clampStr(input.extraHead.title, 80),
          amount: Math.max(0, Math.round(Number(input.extraHead.amount))),
        });
      }

      const grossAmount = heads.reduce((sum, h) => sum + h.amount, 0);
      const discountAmount = Math.round((grossAmount * concessionPercent) / 100);
      const netPayable = Math.max(0, grossAmount - discountAmount);
      const challanId = sanitizeId(`CH-${monthCompact}-${st.studentId}`);
      const challanNumber = `FGEI-${monthCompact}-${st.studentId}`;

      const record: FeeChallan = {
        id: challanId,
        challanNumber,
        studentId: st.studentId,
        studentName: st.name,
        guardianName: st.guardianName,
        classSection: st.classSection,
        rollNumber: st.rollNumber,
        academicSession: st.academicSession || '2025-2026',
        billingMonth,
        billingLabel: clampStr(input.billingLabel, 60) || formatBillingMonthLabel(billingMonth),
        feeHeads: heads,
        grossAmount,
        concessionPercent,
        discountAmount,
        lateFine: 0,
        netPayable,
        paidAmount: 0,
        balanceDue: netPayable,
        dueDate: clampStr(input.dueDate, 20) || todayStr,
        status: netPayable === 0 ? 'Paid' : 'Unpaid',
        remarks: input.remarks ? clampStr(input.remarks, 240) : undefined,
        generatedBy: clampStr(currentUser?.name || 'Admin', 100),
        generatedAt: todayStr,
      };

      const payload = stripUndefined({
        ...record,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      updates[`feeChallans/${challanId}`] = payload;
      updates[`studentFeeLedger/${st.studentId}/challans/${challanId}`] = payload;
      createdRecords.push(record);
      created++;
    }

    if (created === 0) {
      return { created: 0, skipped };
    }

    const scopeLabel =
      selectedClassList.length > 0 ? selectedClassList.join(', ') : 'All Classes';

    try {
      await update(ref(rtdb), updates);
      await this.syncPublicFeeChallansSafe(createdRecords);
      await this.logAction(
        currentUser,
        'BULK_GENERATE_CHALLANS',
        `${scopeLabel} (${billingMonth})`,
        `Generated ${created} challan(s) (${useCustomAmount ? `PKR ${parsedCustomAmount.toLocaleString()} each` : 'Saved Schedules'}), skipped ${skipped} existing`
      );
      return { created, skipped };
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, 'feeChallans');
    }
  }

  public async recordFeePayment(
    currentUser: UserProfile | null,
    input: {
      challanId: string;
      amountPaid: number;
      paymentMethod: FeePaymentMethod;
      paymentDate: string;
      lateFineAddition?: number;
      referenceNumber?: string;
      remarks?: string;
    }
  ): Promise<{ challan: FeeChallan; payment: FeePayment }> {
    enforceAdmin(currentUser, 'record student fee payments');
    const cleanChallanId = sanitizeId(input.challanId);

    let existing = this.feeChallans.find((c) => c.id === cleanChallanId);
    if (!existing) {
      const snap = await get(ref(rtdb, `feeChallans/${cleanChallanId}`));
      if (!snap.exists()) {
        throw new Error('Fee challan not found in Realtime Database.');
      }
      existing = normalizeFeeChallan(snap.val() as Record<string, unknown>, cleanChallanId);
    }

    if (existing.status === 'Waived') {
      throw new Error('This challan is waived and cannot accept payments.');
    }

    const amountPaid = Math.round(Number(input.amountPaid) || 0);
    if (amountPaid <= 0) {
      throw new Error('Payment amount must be greater than PKR 0.');
    }

    const lateFineAddition = Math.max(0, Math.round(Number(input.lateFineAddition) || 0));
    const newLateFine = existing.lateFine + lateFineAddition;
    const newNetPayable = Math.max(0, existing.grossAmount - existing.discountAmount + newLateFine);
    const maxReceivable = Math.max(0, newNetPayable - existing.paidAmount);

    if (amountPaid > maxReceivable) {
      throw new Error(`Payment amount exceeds balance due (PKR ${maxReceivable.toLocaleString()}).`);
    }

    const newPaidAmount = existing.paidAmount + amountPaid;
    const newBalanceDue = Math.max(0, newNetPayable - newPaidAmount);
    const newStatus: FeeChallanStatus = newBalanceDue <= 0 ? 'Paid' : 'Partial';
    const paymentDate = clampStr(input.paymentDate, 20) || new Date().toISOString().split('T')[0];
    const year = paymentDate.slice(0, 4) || String(new Date().getFullYear());
    const randCode = String(Math.floor(1000 + Math.random() * 9000));
    const paymentId = sanitizeId(`pay-${Date.now()}-${randCode}`);
    const receiptNumber = `RCP-${year}-${randCode}`;

    const updatedChallan: FeeChallan = {
      ...existing,
      lateFine: newLateFine,
      netPayable: newNetPayable,
      paidAmount: newPaidAmount,
      balanceDue: newBalanceDue,
      status: newStatus,
      lastPaymentDate: paymentDate,
      lastReceiptNumber: receiptNumber,
      lastPaymentMethod: input.paymentMethod || 'Cash',
      lastPaymentReference: input.referenceNumber ? clampStr(input.referenceNumber, 80) : existing.lastPaymentReference,
      remarks: input.remarks ? clampStr(input.remarks, 240) : existing.remarks,
    };

    const paymentRecord: FeePayment = {
      id: paymentId,
      receiptNumber,
      challanId: existing.id,
      challanNumber: existing.challanNumber,
      studentId: existing.studentId,
      studentName: existing.studentName,
      classSection: existing.classSection,
      billingMonth: existing.billingMonth,
      billingLabel: existing.billingLabel,
      amountPaid,
      paymentMethod: input.paymentMethod || 'Cash',
      paymentDate,
      referenceNumber: input.referenceNumber ? clampStr(input.referenceNumber, 80) : undefined,
      remarks: input.remarks ? clampStr(input.remarks, 240) : undefined,
      collectedBy: clampStr(currentUser?.name || 'Admin', 100),
      createdAt: new Date().toISOString().split('T')[0],
    };

    try {
      const challanPayload = stripUndefined({
        ...updatedChallan,
        updatedAt: serverTimestamp(),
      });
      const paymentPayload = stripUndefined({
        ...paymentRecord,
        createdAtDisplay: paymentRecord.createdAt,
        createdAt: serverTimestamp(),
      });

      const updates: Record<string, unknown> = {
        [`feeChallans/${existing.id}`]: challanPayload,
        [`studentFeeLedger/${existing.studentId}/challans/${existing.id}`]: challanPayload,
        [`feePayments/${paymentId}`]: paymentPayload,
        [`studentFeeLedger/${existing.studentId}/payments/${paymentId}`]: paymentPayload,
      };
      await update(ref(rtdb), updates);
      await this.syncPublicFeeChallansSafe([updatedChallan]);

      await this.logAction(
        currentUser,
        'RECORD_FEE_PAYMENT',
        `${receiptNumber} • ${existing.studentName} (${existing.challanNumber})`,
        `Collected PKR ${amountPaid.toLocaleString()} via ${paymentRecord.paymentMethod}. Remaining balance: PKR ${newBalanceDue.toLocaleString()}`
      );
      return { challan: updatedChallan, payment: paymentRecord };
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, `feePayments/${paymentId}`);
    }
  }

  public async updateFeeChallanDetails(
    currentUser: UserProfile | null,
    challanId: string,
    patch: {
      status?: FeeChallanStatus;
      lateFine?: number;
      concessionPercent?: number;
      dueDate?: string;
      remarks?: string;
    }
  ): Promise<FeeChallan> {
    enforceAdmin(currentUser, 'update fee challan');
    const cleanId = sanitizeId(challanId);
    const existing = this.feeChallans.find((c) => c.id === cleanId);
    if (!existing) {
      throw new Error('Fee challan not found.');
    }

    const concessionPercent =
      patch.concessionPercent !== undefined
        ? Math.min(100, Math.max(0, Math.round(Number(patch.concessionPercent) || 0)))
        : existing.concessionPercent;
    const discountAmount = Math.round((existing.grossAmount * concessionPercent) / 100);
    const lateFine =
      patch.lateFine !== undefined
        ? Math.max(0, Math.round(Number(patch.lateFine) || 0))
        : existing.lateFine;
    const netPayable = Math.max(0, existing.grossAmount - discountAmount + lateFine);

    let nextStatus = patch.status || existing.status;
    let balanceDue = Math.max(0, netPayable - existing.paidAmount);
    if (nextStatus === 'Waived') {
      balanceDue = 0;
    } else if (balanceDue <= 0) {
      nextStatus = 'Paid';
    } else if (existing.paidAmount > 0 && nextStatus !== 'Overdue') {
      nextStatus = 'Partial';
    }

    const updated: FeeChallan = {
      ...existing,
      concessionPercent,
      discountAmount,
      lateFine,
      netPayable,
      balanceDue,
      dueDate: patch.dueDate ? clampStr(patch.dueDate, 20) : existing.dueDate,
      status: nextStatus,
      remarks: patch.remarks !== undefined ? clampStr(patch.remarks, 240) : existing.remarks,
    };

    try {
      const payload = stripUndefined({
        ...updated,
        updatedAt: serverTimestamp(),
      });
      await update(ref(rtdb), {
        [`feeChallans/${cleanId}`]: payload,
        [`studentFeeLedger/${existing.studentId}/challans/${cleanId}`]: payload,
      });
      await this.syncPublicFeeChallansSafe([updated]);
      await this.logAction(
        currentUser,
        'UPDATE_FEE_CHALLAN',
        existing.challanNumber,
        `Status: ${updated.status} • Net: PKR ${updated.netPayable.toLocaleString()} • Balance: PKR ${updated.balanceDue.toLocaleString()}`
      );
      return updated;
    } catch (error) {
      handleDatabaseError(error, OperationType.UPDATE, `feeChallans/${cleanId}`);
    }
  }

  public async deleteFeeChallan(currentUser: UserProfile | null, challanId: string): Promise<void> {
    enforceAdmin(currentUser, 'delete fee challan');
    const cleanId = sanitizeId(challanId);
    const existing = this.feeChallans.find((c) => c.id === cleanId);
    const studentId = existing?.studentId;

    try {
      const updates: Record<string, unknown> = {
        [`feeChallans/${cleanId}`]: null,
      };
      if (studentId) {
        updates[`studentFeeLedger/${studentId}/challans/${cleanId}`] = null;
      }
      this.feePayments
        .filter((p) => p.challanId === cleanId)
        .forEach((p) => {
          updates[`feePayments/${p.id}`] = null;
          if (p.studentId) {
            updates[`studentFeeLedger/${p.studentId}/payments/${p.id}`] = null;
          }
        });

      await update(ref(rtdb), updates);
      if (existing?.challanNumber) {
        try {
          await remove(ref(rtdb, `public_fee_challans/${sanitizeId(existing.challanNumber)}`));
        } catch {
          // Ignore if public rule not yet deployed
        }
      }
      await this.logAction(
        currentUser,
        'DELETE_FEE_CHALLAN',
        existing?.challanNumber || cleanId,
        existing ? `Deleted challan for ${existing.studentName} (${existing.billingLabel})` : 'Deleted challan'
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, `feeChallans/${cleanId}`);
    }
  }

  private async syncPublicFeeChallansSafe(challans: FeeChallan[]): Promise<void> {
    if (!challans || challans.length === 0) return;
    try {
      const updates: Record<string, unknown> = {};
      for (const ch of challans) {
        const key = sanitizeId(ch.challanNumber || ch.id);
        updates[`public_fee_challans/${key}`] = stripUndefined({
          ...ch,
          updatedAt: serverTimestamp(),
        });
      }
      await update(ref(rtdb), updates);
    } catch (error) {
      console.warn('Public challan verification sync skipped:', error);
    }
  }

  public async syncAllPublicFeeChallans(currentUser: UserProfile | null): Promise<void> {
    if (!currentUser || currentUser.role !== 'ADMIN' || this.feeChallans.length === 0) return;
    await this.syncPublicFeeChallansSafe(this.feeChallans);
  }

  public async lookupPublicFeeChallan(challanQuery: string): Promise<FeeChallan | null> {
    const rawTrimmed = challanQuery.trim();
    if (!rawTrimmed) return null;

    const normalizedUpper = rawTrimmed.toUpperCase();
    const inMemory = this.feeChallans.find(
      (c) =>
        c.challanNumber.toUpperCase() === normalizedUpper ||
        c.id.toUpperCase() === normalizedUpper
    );
    if (inMemory) {
      return inMemory;
    }

    const candidates = Array.from(
      new Set([
        sanitizeId(normalizedUpper),
        sanitizeId(rawTrimmed),
        ...(normalizedUpper.startsWith('CH-')
          ? [sanitizeId(`FGEI-${normalizedUpper.slice(3)}`)]
          : []),
      ])
    );

    let permissionDenied = false;
    for (const candidate of candidates) {
      try {
        const snap = await get(ref(rtdb, `public_fee_challans/${candidate}`));
        if (snap.exists()) {
          return normalizeFeeChallan(snap.val() as Record<string, unknown>, candidate);
        }
      } catch (error) {
        const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
        if (msg.includes('permission')) {
          permissionDenied = true;
        }
      }
    }

    // Fallback if signed in as Admin or Student querying their own ledger
    if (auth.currentUser) {
      const challanIdCandidate = normalizedUpper.startsWith('FGEI-')
        ? sanitizeId(`CH-${normalizedUpper.slice(5)}`)
        : sanitizeId(normalizedUpper);
      try {
        const adminSnap = await get(ref(rtdb, `feeChallans/${challanIdCandidate}`));
        if (adminSnap.exists()) {
          return normalizeFeeChallan(adminSnap.val() as Record<string, unknown>, challanIdCandidate);
        }
      } catch {
        // Not admin or missing; ignore
      }
    }

    if (permissionDenied) {
      throw new Error(
        'Public QR verification access requires publishing "public_fee_challans" in Firebase Realtime Database Rules (or signing into the portal).'
      );
    }

    return null;
  }

  public async clearFeeHistory(
    currentUser: UserProfile | null,
    options?: { resetSchedules?: boolean }
  ): Promise<{ challansCleared: number; paymentsCleared: number }> {
    enforceAdmin(currentUser, 'clear previous fee history');
    const challansCleared = this.feeChallans.length;
    const paymentsCleared = this.feePayments.length;

    try {
      const updates: Record<string, unknown> = {
        feeChallans: null,
        feePayments: null,
        studentFeeLedger: null,
      };

      if (options?.resetSchedules) {
        const todayIso = new Date().toISOString().split('T')[0];
        updates.feeStructures = null;
        DEFAULT_FEE_STRUCTURES.forEach((fs) => {
          updates[`feeStructures/${fs.id}`] = stripUndefined({
            ...fs,
            updatedAt: todayIso,
          });
        });
      }

      await update(ref(rtdb), updates);

      try {
        await remove(ref(rtdb, 'public_fee_challans'));
      } catch {
        // Ignore if public rules disallow removal
      }

      this.feeChallans = [];
      this.feePayments = [];
      if (options?.resetSchedules) {
        this.feeStructures = DEFAULT_FEE_STRUCTURES;
      }
      this.notify();

      await this.logAction(
        currentUser,
        'CLEAR_FEE_HISTORY',
        'FEE_REGISTRY',
        `Cleared ${challansCleared} challan(s) and ${paymentsCleared} payment receipt(s)${
          options?.resetSchedules ? ' (reset default fee schedules)' : ''
        }`
      );

      return { challansCleared, paymentsCleared };
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, 'feeChallans');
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

    try {
      await update(ref(rtdb), {
        students: null,
        public_results: null,
        teachers: null,
        results: null,
        remarks: null,
        progress: null,
        timetables: null,
        attendance: null,
        teacherAttendance: null,
        teacherArrangements: null,
        feeChallans: null,
        feePayments: null,
        studentFeeLedger: null,
      });
      try {
        await remove(ref(rtdb, 'public_fee_challans'));
      } catch {
        // Ignore if public rule not yet deployed
      }
      await this.logAction(
        currentUser,
        'RESET_DATABASE',
        'SCHOOL_REGISTRY',
        'Cleared student, teacher, exam, timetable, attendance, arrangement, and fee records from Realtime Database'
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.DELETE, 'school_registry');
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
        photoUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=400&auto=format&fit=crop&q=80',
        guardianName: 'Tariq Khan',
        classId: '6',
        section: 'A',
        classSection: '6-A',
        rollNumber: '01',
        dateOfBirth: '2014-05-12',
        admissionDate: '2022-04-01',
        academicSession: '2025-2026',
        subjects: ['Urdu', 'English', 'Mathematics', 'General Science', 'Computer Science', 'Social Studies', 'Islamiyat'],
        academicProgress: 'Outstanding',
        progressNotes: 'Consistently leads the class in Mathematics and Computer Science.',
        status: 'active',
        verifiedPin: '1234',
        admissionNumber: 'ADM-2022-0101',
        admissionType: 'old_record',
        admittedClass: 'Class 6',
      },
      {
        id: '950124',
        studentId: '950124',
        name: 'Bilal Ahmed',
        photoUrl: 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?w=400&auto=format&fit=crop&q=80',
        guardianName: 'Saeed Ahmed',
        classId: '6',
        section: 'A',
        classSection: '6-A',
        rollNumber: '02',
        dateOfBirth: '2014-08-21',
        admissionDate: '2022-04-01',
        academicSession: '2025-2026',
        subjects: ['Urdu', 'English', 'Mathematics', 'General Science', 'Computer Science', 'Social Studies', 'Islamiyat'],
        academicProgress: 'Excellent',
        progressNotes: 'Shows remarkable communication skills and science discipline.',
        status: 'active',
        verifiedPin: '5678',
        admissionNumber: 'ADM-2022-0102',
        admissionType: 'old_record',
        admittedClass: 'Class 6',
      },
      {
        id: '950125',
        studentId: '950125',
        name: 'Zubair Khattak',
        photoUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80',
        guardianName: 'Farooq Khattak',
        classId: '9',
        section: 'A',
        classSection: '9-A',
        rollNumber: '12',
        dateOfBirth: '2011-02-14',
        admissionDate: '2020-04-01',
        academicSession: '2025-2026',
        subjects: ['Urdu', 'English', 'Mathematics', 'Chemistry', 'Physics', 'Computer Science', 'Pakistan Studies', 'Islamiyat'],
        electiveGroup: 'Computer Science',
        academicProgress: 'Outstanding',
        progressNotes: 'FBISE Top Position Contender for 2026 Board Examinations.',
        status: 'active',
        verifiedPin: '9999',
        admissionNumber: 'ADM-2020-0045',
        admissionType: 'old_record',
        admittedClass: 'Class 6',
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
          { subjectName: 'Urdu', obtainedMarks: 82, totalMarks: 100, grade: 'A', remarks: 'Neat handwriting' },
          { subjectName: 'English', obtainedMarks: 88, totalMarks: 100, grade: 'A', remarks: 'Great essay writing' },
          { subjectName: 'Mathematics', obtainedMarks: 95, totalMarks: 100, grade: 'A+', remarks: 'Exceptional problem solving' },
          { subjectName: 'General Science', obtainedMarks: 91, totalMarks: 100, grade: 'A+', remarks: 'Curiosity and active participation' },
          { subjectName: 'Computer Science', obtainedMarks: 98, totalMarks: 100, grade: 'A+', remarks: 'Outstanding coding grasp' },
          { subjectName: 'Social Studies', obtainedMarks: 86, totalMarks: 100, grade: 'A', remarks: 'Strong geographical awareness' },
          { subjectName: 'Islamiyat', obtainedMarks: 90, totalMarks: 100, grade: 'A+', remarks: 'Excellent memorization' },
        ],
        totalObtained: 630,
        totalMax: 700,
        percentage: 90.0,
        grade: 'A+',
        position: '1st',
        status: 'Pass',
        enteredByTeacherId: adminUid,
        enteredByTeacherName: 'Sir Muhammad Ali',
        remarks: 'Ahmad has performed extraordinarily well across all subjects. Keep up the dedication!',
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
          { subjectName: 'Urdu', obtainedMarks: 76, totalMarks: 100, grade: 'B+', remarks: 'Improve vocabulary' },
          { subjectName: 'English', obtainedMarks: 85, totalMarks: 100, grade: 'A', remarks: 'Fluent speaking' },
          { subjectName: 'Mathematics', obtainedMarks: 78, totalMarks: 100, grade: 'B+', remarks: 'Needs practice in fractions' },
          { subjectName: 'General Science', obtainedMarks: 80, totalMarks: 100, grade: 'A', remarks: 'Very good' },
          { subjectName: 'Computer Science', obtainedMarks: 80, totalMarks: 100, grade: 'A', remarks: 'Good practicals' },
          { subjectName: 'Social Studies', obtainedMarks: 82, totalMarks: 100, grade: 'A', remarks: 'Good participation' },
          { subjectName: 'Islamiyat', obtainedMarks: 88, totalMarks: 100, grade: 'A', remarks: 'Good performance' },
        ],
        totalObtained: 569,
        totalMax: 700,
        percentage: 81.3,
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
          { subjectName: 'Urdu', obtainedMarks: 75, totalMarks: 100, grade: 'B+', remarks: 'Work on Urdu grammar' },
          { subjectName: 'English', obtainedMarks: 84, totalMarks: 100, grade: 'A', remarks: 'Excellent essays' },
          { subjectName: 'Mathematics', obtainedMarks: 88, totalMarks: 100, grade: 'A', remarks: 'Strong algebra skills' },
          { subjectName: 'Chemistry', obtainedMarks: 86, totalMarks: 100, grade: 'A', remarks: 'Great practical reports' },
          { subjectName: 'Physics', obtainedMarks: 92, totalMarks: 100, grade: 'A+', remarks: 'Brilliant conceptual grasp' },
          { subjectName: 'Computer Science', obtainedMarks: 95, totalMarks: 100, grade: 'A+', remarks: 'Excellent logical skills' },
          { subjectName: 'Pakistan Studies', obtainedMarks: 83, totalMarks: 100, grade: 'A', remarks: 'Good historical context' },
          { subjectName: 'Islamiyat', obtainedMarks: 85, totalMarks: 100, grade: 'A', remarks: 'Very well done' },
        ],
        totalObtained: 688,
        totalMax: 800,
        percentage: 86.0,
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
      const updates: Record<string, unknown> = {};

      ALL_CLASS_SECTIONS.forEach((cls) => {
        updates[`classes/${cls.id}`] = stripUndefined({ ...cls, updatedAt: serverTimestamp() });
      });

      demoTeachers.forEach((tch) => {
        updates[`teachers/${tch.id}`] = stripUndefined({
          ...tch,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      for (const st of demoStudents) {
        updates[`students/${st.id}`] = stripUndefined({
          ...st,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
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

        updates[`public_results/${st.studentId}`] = stripUndefined({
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
        });
      }

      demoResults.forEach((r) => {
        updates[`results/${r.id}`] = stripUndefined({
          ...r,
          displayDate: r.createdAt,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      demoRemarks.forEach((rm) => {
        updates[`remarks/${rm.id}`] = stripUndefined({
          ...rm,
          displayDate: rm.createdAt,
          createdAt: serverTimestamp(),
        });
      });

      demoProgress.forEach((pr) => {
        updates[`progress/${pr.id}`] = stripUndefined({
          ...pr,
          createdAt: serverTimestamp(),
        });
      });

      demoTimetable.forEach((tt) => {
        updates[`timetables/${tt.id}`] = stripUndefined({
          ...tt,
          createdAt: serverTimestamp(),
        });
      });

      INITIAL_ANNOUNCEMENTS.forEach((ann) => {
        updates[`news/${ann.id}`] = stripUndefined({
          id: ann.id,
          title: ann.title,
          description: ann.description,
          image: ann.image,
          published: ann.published,
          displayDate: ann.createdAt,
          category: ann.category,
          author: ann.author,
          createdAt: serverTimestamp(),
        });
      });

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
          updates[`attendance/${attId}`] = {
            id: attId,
            studentId: st.studentId,
            classSection: st.classSection,
            date: dateStr,
            status: statuses[(i + idx) % statuses.length],
            markedBy: 'Sir Muhammad Ali',
            markedByUid: adminUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
        });
      }

      const todayIso = new Date().toISOString().split('T')[0];

      DEFAULT_FEE_STRUCTURES.forEach((fs) => {
        updates[`feeStructures/${fs.id}`] = stripUndefined({
          ...fs,
          updatedAt: todayIso,
        });
      });

      await update(ref(rtdb), updates);
      await this.logAction(
        currentUser,
        'SEED_DATABASE',
        'SCHOOL_REGISTRY',
        'Seeded Firebase Realtime Database with sample students, teachers, results, and attendance'
      );
    } catch (error) {
      handleDatabaseError(error, OperationType.WRITE, 'school_registry_seed');
    }
  }
}

export const store = new SchoolDataStore();
export default store;
