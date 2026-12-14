import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, Teacher, Student } from '../types';
import { auth, rtdb, OperationType, handleDatabaseError, formatErrorMessage } from '../lib/firebase';
import { store } from '../lib/store';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { ref, get, set, update, serverTimestamp } from 'firebase/database';

interface AuthContextType {
  user: UserProfile | null;
  authReady: boolean;
  loading: boolean;
  needsEmailVerification: boolean;
  pendingEmail: string | null;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, pass: string) => Promise<void>;
  loginAsStudent: (identifier: string, pass: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  retrySyncProfile: () => Promise<void>;
  logout: () => Promise<void>;
  accessError: string | null;
  setAccessError: (err: string | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function cleanProfilePayload(profile: UserProfile): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    uid: profile.uid,
    email: profile.email,
    name: profile.name.slice(0, 120) || 'User',
    role: profile.role,
  };
  if (profile.assignedClasses) payload.assignedClasses = profile.assignedClasses.slice(0, 10);
  if (profile.assignedSubjects) payload.assignedSubjects = profile.assignedSubjects.slice(0, 20);
  if (profile.phone) payload.phone = profile.phone.slice(0, 32);
  if (profile.designation) payload.designation = profile.designation.slice(0, 120);
  if (profile.studentId) payload.studentId = profile.studentId.slice(0, 128);
  if (profile.teacherId) payload.teacherId = profile.teacherId.slice(0, 128);
  if (profile.classSection) payload.classSection = profile.classSection.slice(0, 16);
  return payload;
}

function normalizeUserProfile(raw: Record<string, unknown>, uid: string): UserProfile {
  return {
    uid: String(raw.uid || uid),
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

async function resolveProfileFromRegistry(firebaseUser: FirebaseUser): Promise<UserProfile> {
  const lowerEmail = (firebaseUser.email || '').toLowerCase().trim();
  const displayName = (firebaseUser.displayName || '').trim();

  if (lowerEmail === 'hissansethi0@gmail.com') {
    return {
      uid: firebaseUser.uid,
      email: lowerEmail,
      name: displayName || 'Hissan Sethi',
      role: 'ADMIN',
      designation: 'Principal & Administrator',
    };
  }

  // Check if email matches an existing Teacher record in Realtime Database
  try {
    const teachersSnap = await get(ref(rtdb, 'teachers'));
    if (teachersSnap.exists()) {
      const teachersMap = teachersSnap.val() as Record<string, Teacher>;
      const tch = Object.values(teachersMap).find(
        (t) => t && typeof t.email === 'string' && t.email.toLowerCase().trim() === lowerEmail
      );
      if (tch) {
        return {
          uid: firebaseUser.uid,
          email: lowerEmail,
          name: tch.name || displayName || 'Faculty Member',
          role: 'TEACHER',
          teacherId: tch.id,
          assignedClasses: Array.isArray(tch.assignedClasses) ? tch.assignedClasses : [],
          assignedSubjects: Array.isArray(tch.assignedSubjects) ? tch.assignedSubjects : [],
          phone: tch.phone,
          designation: tch.qualification || 'Faculty Member',
        };
      }
    }
  } catch (err) {
    console.warn('Teacher email lookup skipped:', err);
  }

  // Check if email matches an existing Student record in Realtime Database
  try {
    const studentsSnap = await get(ref(rtdb, 'students'));
    if (studentsSnap.exists()) {
      const studentsMap = studentsSnap.val() as Record<string, Student>;
      const st = Object.values(studentsMap).find(
        (s) => s && typeof s.email === 'string' && s.email.toLowerCase().trim() === lowerEmail
      );
      if (st) {
        return {
          uid: firebaseUser.uid,
          email: lowerEmail,
          name: st.name || displayName || 'Student',
          role: 'STUDENT',
          studentId: st.studentId,
          classSection: st.classSection,
          designation: `Student (Roll No: ${st.rollNumber || 'N/A'})`,
        };
      }
    }
  } catch (err) {
    console.warn('Student email lookup skipped:', err);
  }

  return {
    uid: firebaseUser.uid,
    email: lowerEmail,
    name: displayName || lowerEmail.split('@')[0] || 'Portal User',
    role: 'PENDING',
    designation: 'Pending Role Assignment',
  };
}

function mapFirebaseAuthError(err: unknown, fallback: string): string {
  const firebaseErr = err as { code?: string; message?: string };
  switch (firebaseErr.code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is currently disabled in Firebase Authentication. Enable it in Firebase Console -> Authentication -> Sign-in method -> Email/Password.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Double-check your credentials or use Create Account / Forgot Password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists in Firebase Authentication. Sign in with your password, or click "Forgot Password?" below to set a password via email.';
    case 'auth/weak-password':
      return 'Password is too weak. Please choose a password with at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes before trying again.';
    default:
      return firebaseErr.message || fallback;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [accessError, setAccessError] = useState<string | null>(null);

  const syncSignedInUser = async (firebaseUser: FirebaseUser): Promise<UserProfile> => {
    const userRef = ref(rtdb, `users/${firebaseUser.uid}`);
    let userSnap;
    try {
      userSnap = await get(userRef);
    } catch (error) {
      handleDatabaseError(error, OperationType.GET, `users/${firebaseUser.uid}`);
    }

    if (userSnap.exists()) {
      const existingProfile = normalizeUserProfile(
        userSnap.val() as Record<string, unknown>,
        firebaseUser.uid
      );

      // Upgrade PENDING accounts automatically once Admin registers their email in teachers/students
      if (existingProfile.role === 'PENDING') {
        const resolved = await resolveProfileFromRegistry(firebaseUser);
        if (resolved.role !== 'PENDING') {
          try {
            await update(userRef, {
              ...cleanProfilePayload(resolved),
              updatedAt: serverTimestamp(),
            });
            return resolved;
          } catch (error) {
            console.warn('Could not upgrade pending profile:', error);
          }
        }
      }

      return existingProfile;
    }

    const resolvedProfile = await resolveProfileFromRegistry(firebaseUser);
    try {
      await set(userRef, {
        ...cleanProfilePayload(resolvedProfile),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleDatabaseError(error, OperationType.CREATE, `users/${firebaseUser.uid}`);
    }

    return resolvedProfile;
  };

  useEffect(() => {
    try {
      localStorage.removeItem('fgps_auth_user');
    } catch {
      // Ignore storage restrictions
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      setLoading(true);
      if (firebaseUser) {
        if (!firebaseUser.emailVerified) {
          setNeedsEmailVerification(true);
          setPendingEmail(firebaseUser.email || null);
          setUser(null);
          setAuthReady(true);
          store.setAuthContext(null, true);
          setLoading(false);
          return;
        }

        setNeedsEmailVerification(false);
        setPendingEmail(null);
        setAccessError(null);
        try {
          const profile = await syncSignedInUser(firebaseUser);
          setUser(profile);
          setAuthReady(true);
          store.setAuthContext(profile, true);
        } catch (err) {
          console.error('Auth state synchronization error:', err);
          setAccessError(
            formatErrorMessage(err, 'Failed to synchronize user profile with Firebase Realtime Database.')
          );
          setUser(null);
          setAuthReady(true);
          store.setAuthContext(null, true);
        }
      } else {
        setNeedsEmailVerification(false);
        setPendingEmail(null);
        setUser(null);
        setAuthReady(true);
        store.setAuthContext(null, true);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email: string, pass: string): Promise<void> => {
    setLoading(true);
    setAccessError(null);
    const lowerEmail = email.toLowerCase().trim();
    try {
      const cred = await signInWithEmailAndPassword(auth, lowerEmail, pass);
      if (!cred.user.emailVerified) {
        setNeedsEmailVerification(true);
        setPendingEmail(cred.user.email || lowerEmail);
        setUser(null);
        setAuthReady(true);
        store.setAuthContext(null, true);
        return;
      }

      setNeedsEmailVerification(false);
      setPendingEmail(null);
      try {
        const profile = await syncSignedInUser(cred.user);
        setUser(profile);
        setAuthReady(true);
        store.setAuthContext(profile, true);
      } catch (syncErr: unknown) {
        const readable = formatErrorMessage(
          syncErr,
          'Signed in, but could not load your profile from Realtime Database.'
        );
        setAccessError(readable);
        throw new Error(readable);
      }
    } catch (err: unknown) {
      if (
        err instanceof Error &&
        (err.message.includes('Realtime Database') || err.message.includes('Permission denied'))
      ) {
        throw err;
      }
      throw new Error(mapFirebaseAuthError(err, 'Failed to sign in.'));
    } finally {
      setLoading(false);
    }
  };

  const registerWithEmail = async (name: string, email: string, pass: string): Promise<void> => {
    setLoading(true);
    setAccessError(null);
    const lowerEmail = email.toLowerCase().trim();
    try {
      const cred = await createUserWithEmailAndPassword(auth, lowerEmail, pass);
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      await sendEmailVerification(cred.user);
      setNeedsEmailVerification(true);
      setPendingEmail(cred.user.email || lowerEmail);
    } catch (err: unknown) {
      throw new Error(mapFirebaseAuthError(err, 'Account registration failed.'));
    } finally {
      setLoading(false);
    }
  };

  const loginAsStudent = async (identifier: string, pass: string): Promise<void> => {
    const cleanInput = identifier.trim().toLowerCase();
    const studentEmail = cleanInput.includes('@') ? cleanInput : `${cleanInput}@student.fgps.edu.pk`;
    await loginWithEmail(studentEmail, pass);
  };

  const sendPasswordReset = async (email: string): Promise<void> => {
    setAccessError(null);
    const lowerEmail = email.toLowerCase().trim();
    try {
      await sendPasswordResetEmail(auth, lowerEmail);
    } catch (err: unknown) {
      throw new Error(mapFirebaseAuthError(err, 'Could not send password reset email.'));
    }
  };

  const resendVerificationEmail = async (): Promise<void> => {
    const current = auth.currentUser;
    if (!current) {
      throw new Error('No active sign-in session found. Please sign in again.');
    }
    try {
      await sendEmailVerification(current);
    } catch (err: unknown) {
      throw new Error(mapFirebaseAuthError(err, 'Could not send verification email.'));
    }
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    const current = auth.currentUser;
    if (!current) return false;
    setLoading(true);
    try {
      await current.reload();
      if (!current.emailVerified) {
        return false;
      }
      await current.getIdToken(true);
      setNeedsEmailVerification(false);
      setPendingEmail(null);
      const profile = await syncSignedInUser(current);
      setUser(profile);
      setAuthReady(true);
      store.setAuthContext(profile, true);
      return true;
    } catch (err: unknown) {
      throw new Error(
        formatErrorMessage(err, mapFirebaseAuthError(err, 'Could not refresh verification status.'))
      );
    } finally {
      setLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setLoading(true);
    try {
      store.setAuthContext(null, true);
      await firebaseSignOut(auth);
      setUser(null);
      setNeedsEmailVerification(false);
      setPendingEmail(null);
    } catch (e) {
      console.warn('Sign out warning:', e);
    } finally {
      setLoading(false);
    }
  };

  const retrySyncProfile = async (): Promise<void> => {
    const current = auth.currentUser;
    if (!current) return;
    setLoading(true);
    setAccessError(null);
    try {
      const profile = await syncSignedInUser(current);
      setUser(profile);
      setAuthReady(true);
      store.setAuthContext(profile, true);
    } catch (err) {
      setAccessError(formatErrorMessage(err, 'Still unable to reach Firebase Realtime Database.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        loading,
        needsEmailVerification,
        pendingEmail,
        loginWithEmail,
        registerWithEmail,
        loginAsStudent,
        sendPasswordReset,
        resendVerificationEmail,
        refreshVerificationStatus,
        retrySyncProfile,
        logout,
        accessError,
        setAccessError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
