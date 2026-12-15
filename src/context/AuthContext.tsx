import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { UserProfile } from '../types';
import { auth, rtdb, OperationType, handleDatabaseError, formatErrorMessage } from '../lib/firebase';
import { store } from '../lib/store';
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import { ref, get, set, update, serverTimestamp } from 'firebase/database';

interface AuthContextType {
  user: UserProfile | null;
  authReady: boolean;
  loading: boolean;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  loginAsStudent: (identifier: string, pass: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  retrySyncProfile: () => Promise<void>;
  logout: () => Promise<void>;
  accessError: string | null;
  setAccessError: (err: string | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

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

function mapFirebaseAuthError(err: unknown, fallback: string): string {
  const firebaseErr = err as { code?: string; message?: string };
  switch (firebaseErr.code) {
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is currently disabled in Firebase Authentication. Enable it in Firebase Console -> Authentication -> Sign-in method -> Email/Password.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Double-check your credentials or ask the School Administrator (hissansethi0@gmail.com) to verify your account.';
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
  const [accessError, setAccessError] = useState<string | null>(null);
  const syncInFlightRef = useRef<Map<string, Promise<UserProfile>>>(new Map());

  const runSyncForUser = async (firebaseUser: FirebaseUser): Promise<UserProfile> => {
    const lowerEmail = (firebaseUser.email || '').toLowerCase().trim();
    const displayName = (firebaseUser.displayName || '').trim();
    const userRef = ref(rtdb, `users/${firebaseUser.uid}`);

    let userSnap;
    try {
      userSnap = await get(userRef);
    } catch (error) {
      handleDatabaseError(error, OperationType.GET, `users/${firebaseUser.uid}`);
    }

    // Bootstrapped primary administrator
    if (lowerEmail === 'hissansethi0@gmail.com') {
      const adminProfile: UserProfile = {
        uid: firebaseUser.uid,
        email: lowerEmail,
        name: displayName || 'Hissan Sethi',
        role: 'ADMIN',
        designation: 'Principal & Administrator',
      };

      if (!userSnap.exists()) {
        try {
          await set(userRef, {
            ...adminProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleDatabaseError(error, OperationType.CREATE, `users/${firebaseUser.uid}`);
        }
        return adminProfile;
      }

      const existing = normalizeUserProfile(userSnap.val() as Record<string, unknown>, firebaseUser.uid);
      if (existing.role !== 'ADMIN') {
        try {
          await update(userRef, {
            role: 'ADMIN',
            designation: 'Principal & Administrator',
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleDatabaseError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
        return { ...existing, role: 'ADMIN', designation: 'Principal & Administrator' };
      }
      return existing;
    }

    // Strict Admin-only access control: other users MUST already have an Admin-granted record in /users/{uid}
    if (!userSnap.exists()) {
      try {
        await firebaseSignOut(auth);
      } catch {
        // ignore signOut cleanup error
      }
      throw new Error(
        'Access denied. Only the School Administrator (hissansethi0@gmail.com) can create accounts and grant portal access.'
      );
    }

    const existingProfile = normalizeUserProfile(
      userSnap.val() as Record<string, unknown>,
      firebaseUser.uid
    );

    if (
      existingProfile.role !== 'ADMIN' &&
      existingProfile.role !== 'TEACHER' &&
      existingProfile.role !== 'STUDENT'
    ) {
      try {
        await firebaseSignOut(auth);
      } catch {
        // ignore signOut cleanup error
      }
      throw new Error(
        'Your portal access is currently disabled or pending approval. Contact the School Administrator (hissansethi0@gmail.com).'
      );
    }

    return existingProfile;
  };

  const syncSignedInUser = (firebaseUser: FirebaseUser): Promise<UserProfile> => {
    const existingPromise = syncInFlightRef.current.get(firebaseUser.uid);
    if (existingPromise) {
      return existingPromise;
    }

    const syncPromise = runSyncForUser(firebaseUser).finally(() => {
      syncInFlightRef.current.delete(firebaseUser.uid);
    });
    syncInFlightRef.current.set(firebaseUser.uid, syncPromise);
    return syncPromise;
  };

  useEffect(() => {
    let isMounted = true;
    try {
      localStorage.removeItem('fgps_auth_user');
    } catch {
      // Ignore storage restrictions
    }

    if (typeof auth.authStateReady === 'function') {
      auth.authStateReady().catch((err) => {
        console.warn('Auth state initialization warning:', err);
        if (isMounted) {
          setAuthReady(true);
          setLoading(false);
          store.setAuthContext(null, true);
        }
      });
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser: FirebaseUser | null) => {
        if (!isMounted) return;
        setLoading(true);
        if (firebaseUser) {
          setAccessError(null);
          try {
            const profile = await syncSignedInUser(firebaseUser);
            if (!isMounted) return;
            setUser(profile);
            setAuthReady(true);
            store.setAuthContext(profile, true);
          } catch (err) {
            console.error('Auth state synchronization error:', err);
            if (!isMounted) return;
            setAccessError(
              formatErrorMessage(
                err,
                'Access denied. Only the School Administrator (hissansethi0@gmail.com) can grant portal access.'
              )
            );
            setUser(null);
            setAuthReady(true);
            store.setAuthContext(null, true);
          }
        } else {
          setUser(null);
          setAuthReady(true);
          store.setAuthContext(null, true);
        }
        if (isMounted) {
          setLoading(false);
        }
      },
      (error) => {
        console.warn('Firebase Auth listener error:', error);
        if (!isMounted) return;
        setUser(null);
        setAuthReady(true);
        setLoading(false);
        store.setAuthContext(null, true);
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const loginWithEmail = async (email: string, pass: string): Promise<void> => {
    setLoading(true);
    setAccessError(null);
    const lowerEmail = email.toLowerCase().trim();
    try {
      const cred = await signInWithEmailAndPassword(auth, lowerEmail, pass);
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
        (err.message.includes('Realtime Database') ||
          err.message.includes('Permission denied') ||
          err.message.includes('Access denied') ||
          err.message.includes('pending approval'))
      ) {
        throw err;
      }
      throw new Error(mapFirebaseAuthError(err, 'Failed to sign in.'));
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

  const logout = async (): Promise<void> => {
    setLoading(true);
    try {
      store.setAuthContext(null, true);
      await firebaseSignOut(auth);
      setUser(null);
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
        loginWithEmail,
        loginAsStudent,
        sendPasswordReset,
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
