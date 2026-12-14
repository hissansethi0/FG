import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, Teacher, Student } from '../types';
import { auth, db, googleProvider, OperationType, handleFirestoreError } from '../lib/firebase';
import { store } from '../lib/store';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  getDocs,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';

interface AuthContextType {
  user: UserProfile | null;
  authReady: boolean;
  loading: boolean;
  loginWithGoogle: () => Promise<UserProfile | null>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  loginAsStudent: (studentId: string, pass: string) => Promise<void>;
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

  // Check if email matches an existing Teacher document
  try {
    const teacherSnap = await getDocs(
      query(collection(db, 'teachers'), where('email', '==', lowerEmail), limit(1))
    );
    if (!teacherSnap.empty) {
      const tch = teacherSnap.docs[0].data() as Teacher;
      return {
        uid: firebaseUser.uid,
        email: lowerEmail,
        name: tch.name || displayName || 'Faculty Member',
        role: 'TEACHER',
        teacherId: tch.id,
        assignedClasses: tch.assignedClasses || [],
        assignedSubjects: tch.assignedSubjects || [],
        phone: tch.phone,
        designation: tch.qualification || 'Faculty Member',
      };
    }
  } catch (err) {
    console.warn('Teacher email lookup skipped:', err);
  }

  // Check if email matches an existing Student document
  try {
    const studentSnap = await getDocs(
      query(collection(db, 'students'), where('email', '==', lowerEmail), limit(1))
    );
    if (!studentSnap.empty) {
      const st = studentSnap.docs[0].data() as Student;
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  const syncSignedInUser = async (firebaseUser: FirebaseUser): Promise<UserProfile> => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    let userSnap;
    try {
      userSnap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
    }

    if (userSnap.exists()) {
      const existingProfile = userSnap.data() as UserProfile;

      // Upgrade PENDING accounts automatically once Admin registers their email in teachers/students
      if (existingProfile.role === 'PENDING') {
        const resolved = await resolveProfileFromRegistry(firebaseUser);
        if (resolved.role !== 'PENDING') {
          try {
            await updateDoc(userRef, {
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
      await setDoc(userRef, {
        ...cleanProfilePayload(resolvedProfile),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${firebaseUser.uid}`);
    }

    return resolvedProfile;
  };

  useEffect(() => {
    // Clean up any legacy local auth key from earlier sessions
    try {
      localStorage.removeItem('fgps_auth_user');
    } catch {
      // Ignore storage restrictions
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      setLoading(true);
      if (firebaseUser) {
        try {
          const profile = await syncSignedInUser(firebaseUser);
          setUser(profile);
          setAuthReady(true);
          store.setAuthContext(profile, true);
        } catch (err) {
          console.error('Auth state synchronization error:', err);
          setAccessError(err instanceof Error ? err.message : 'Failed to synchronize user profile.');
          setUser(null);
          setAuthReady(true);
          store.setAuthContext(null, true);
        }
      } else {
        setUser(null);
        setAuthReady(true);
        store.setAuthContext(null, true);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async (): Promise<UserProfile | null> => {
    setLoading(true);
    setAccessError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const profile = await syncSignedInUser(cred.user);
      setUser(profile);
      setAuthReady(true);
      store.setAuthContext(profile, true);
      return profile;
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      if (firebaseErr.code === 'auth/popup-closed-by-user') {
        throw new Error('Google sign-in popup was closed before completing authentication.');
      }
      if (firebaseErr.code === 'auth/popup-blocked') {
        throw new Error('Sign-in popup was blocked by your browser. Please allow popups for this site and try again.');
      }
      throw new Error(firebaseErr.message || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  const loginWithEmail = async (email: string, pass: string): Promise<void> => {
    setLoading(true);
    setAccessError(null);
    const lowerEmail = email.toLowerCase().trim();
    try {
      await signInWithEmailAndPassword(auth, lowerEmail, pass);
    } catch (err: unknown) {
      const firebaseErr = err as { code?: string; message?: string };
      if (firebaseErr.code === 'auth/operation-not-allowed') {
        throw new Error(
          'Email/Password sign-in is disabled in Firebase Authentication. Please click "Continue with Google" above, or enable Email/Password in Firebase Console -> Authentication -> Sign-in method.'
        );
      }
      if (firebaseErr.code === 'auth/invalid-credential' || firebaseErr.code === 'auth/wrong-password' || firebaseErr.code === 'auth/user-not-found') {
        throw new Error('Invalid email or password. If you sign in with Google, please use the "Continue with Google" button.');
      }
      throw new Error(firebaseErr.message || 'Failed to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const loginAsStudent = async (studentId: string, pass: string): Promise<void> => {
    const cleanId = studentId.trim().toLowerCase();
    const studentEmail = `${cleanId}@student.fgps.edu.pk`;
    await loginWithEmail(studentEmail, pass);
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

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        loading,
        loginWithGoogle,
        loginWithEmail,
        loginAsStudent,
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
