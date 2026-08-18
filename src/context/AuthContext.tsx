import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole } from '../types';
import { auth } from '../lib/firebase';
import { signInWithEmailAndPassword, signOut as firebaseSignOut, onAuthStateChanged } from 'firebase/auth';
import { store } from '../lib/store';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  loginAsDemoAdmin: () => void;
  loginAsDemoTeacher: (teacherEmail?: string) => void;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  loginAsStudent: (studentId: string, pass: string) => Promise<void>;
  logout: () => void;
  accessError: string | null;
  setAccessError: (err: string | null) => void;
}

const DEFAULT_ADMIN: UserProfile = {
  uid: 'admin-001',
  email: 'admin@fgps.edu.pk',
  name: 'Principal / School Admin',
  role: 'ADMIN',
  designation: 'Headmaster / Admin'
};

const DEMO_TEACHERS: Record<string, UserProfile> = {
  'ali.math@fgps.edu.pk': {
    uid: 'tch-001',
    email: 'ali.math@fgps.edu.pk',
    name: 'Sir Muhammad Ali',
    role: 'TEACHER',
    assignedClasses: ['6-A', '6-B', '7-A'],
    assignedSubjects: ['Mathematics'],
    designation: 'Senior Math Teacher'
  },
  'shahzad.science@fgps.edu.pk': {
    uid: 'tch-002',
    email: 'shahzad.science@fgps.edu.pk',
    name: 'Sir Shahzad Khattak',
    role: 'TEACHER',
    assignedClasses: ['9-A', '9-B', '10-A'],
    assignedSubjects: ['Physics', 'Chemistry'],
    designation: 'Head of Science Dept'
  },
  'rashid.english@fgps.edu.pk': {
    uid: 'tch-003',
    email: 'rashid.english@fgps.edu.pk',
    name: 'Sir Rashid Khan',
    role: 'TEACHER',
    assignedClasses: ['7-A', '7-B', '8-A'],
    assignedSubjects: ['English'],
    designation: 'English Faculty'
  }
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('fgps_auth_user');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { console.error(e); }
    }
    return null; // Set default to null for proper security, requiring manual login
  });

  const [loading, setLoading] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      localStorage.setItem('fgps_auth_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('fgps_auth_user');
    }
  }, [user]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        // Map email or metadata
        const lowerEmail = firebaseUser.email?.toLowerCase().trim() || '';
        const isAdminEmail = 
          lowerEmail === 'hissansethi0@gmail.com' ||
          lowerEmail.includes('admin') ||
          lowerEmail.includes('principal') ||
          lowerEmail.includes('vp') ||
          lowerEmail.includes('vice') ||
          lowerEmail.includes('director');

        if (isAdminEmail) {
          const cleanName = lowerEmail.split('@')[0]
            .split('.')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
          setUser({
            uid: firebaseUser.uid,
            email: lowerEmail,
            name: lowerEmail === 'hissansethi0@gmail.com' ? 'Hissan Sethi' : (cleanName || 'School Administrator'),
            role: 'ADMIN',
            designation: (lowerEmail.includes('vice') || lowerEmail.includes('vp')) ? 'Vice Principal' : 'School Administrator'
          });
        } else if (firebaseUser.email && DEMO_TEACHERS[firebaseUser.email]) {
          setUser(DEMO_TEACHERS[firebaseUser.email]);
        } else {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || 'teacher@fgps.edu.pk',
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Teacher',
            role: 'TEACHER',
            assignedClasses: ['6-A'],
            assignedSubjects: ['Mathematics']
          });
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const loginAsDemoAdmin = () => {
    setUser(DEFAULT_ADMIN);
    setAccessError(null);
  };

  const loginAsDemoTeacher = (email = 'ali.math@fgps.edu.pk') => {
    const teacherProfile = DEMO_TEACHERS[email] || DEMO_TEACHERS['ali.math@fgps.edu.pk'];
    setUser(teacherProfile);
    setAccessError(null);
  };

  const loginWithEmail = async (email: string, pass: string) => {
    setLoading(true);
    setAccessError(null);
    try {
      const lowerEmail = email.toLowerCase().trim();
      
      // Strict credentials map for local demo accounts
      const DEMO_CREDENTIALS: Record<string, string> = {
        'abc1@gmail.com': 'abc12345',
        'hissansethi0@gmail.com': 'hissan786',
        'admin@fgps.edu.pk': 'admin786',
        'ali.math@fgps.edu.pk': 'ali786',
        'shahzad.science@fgps.edu.pk': 'shahzad786',
        'rashid.english@fgps.edu.pk': 'rashid786'
      };

      const isAdminEmail = 
        lowerEmail === 'hissansethi0@gmail.com' ||
        lowerEmail === 'abc1@gmail.com' ||
        lowerEmail.includes('admin') ||
        lowerEmail.includes('principal') ||
        lowerEmail.includes('vp') ||
        lowerEmail.includes('vice') ||
        lowerEmail.includes('director');

      const isStaffOrAdmin = isAdminEmail || lowerEmail.endsWith('@fgps.edu.pk');

      // Search for teacher in custom store
      const registeredTeachers = store.getTeachers({ uid: 'sys', email: 'admin@fgps.edu.pk', name: 'System', role: 'ADMIN' });
      const foundTeacher = registeredTeachers.find(t => t.email.toLowerCase().trim() === lowerEmail);

      if (DEMO_CREDENTIALS[lowerEmail]) {
        if (pass !== DEMO_CREDENTIALS[lowerEmail]) {
          throw new Error("Invalid password for this official staff account.");
        }
      } else if (foundTeacher) {
        const expectedPass = foundTeacher.password || 'teacher123';
        if (pass !== expectedPass) {
          throw new Error(`Incorrect password for teacher ${foundTeacher.name}.`);
        }
      } else if (isStaffOrAdmin) {
        if (pass !== 'fgps123' && pass !== 'admin786') {
          throw new Error("Access Denied. Incorrect password. (Hint: use 'fgps123' or 'admin786' for custom accounts)");
        }
      }

      if (lowerEmail === 'hissansethi0@gmail.com' || lowerEmail === 'abc1@gmail.com') {
        setUser({
          uid: lowerEmail === 'abc1@gmail.com' ? 'admin-abc1' : 'admin-hissan',
          email: lowerEmail,
          name: lowerEmail === 'abc1@gmail.com' ? 'Administrator' : 'Hissan Sethi',
          role: 'ADMIN',
          designation: 'School Principal & Administrator'
        });
      } else if (isAdminEmail) {
        const cleanName = lowerEmail.split('@')[0]
          .split('.')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
        
        setUser({
          uid: 'admin-' + Math.random().toString(36).substr(2, 9),
          email: lowerEmail,
          name: cleanName || 'School Administrator',
          role: 'ADMIN',
          designation: (lowerEmail.includes('vice') || lowerEmail.includes('vp')) ? 'Vice Principal' : 'School Administrator'
        });
      } else if (foundTeacher) {
        setUser({
          uid: foundTeacher.id,
          email: foundTeacher.email,
          name: foundTeacher.name,
          role: 'TEACHER',
          assignedClasses: foundTeacher.assignedClasses,
          assignedSubjects: foundTeacher.assignedSubjects,
          phone: foundTeacher.phone,
          designation: foundTeacher.qualification || 'Faculty Teacher'
        });
      } else if (DEMO_TEACHERS[lowerEmail]) {
        setUser(DEMO_TEACHERS[lowerEmail]);
      } else if (lowerEmail.endsWith('@fgps.edu.pk')) {
        const cleanName = lowerEmail.split('@')[0]
          .split('.')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
        setUser({
          uid: 'tch-' + Math.random().toString(36).substr(2, 9),
          email: lowerEmail,
          name: cleanName || 'Custom Teacher',
          role: 'TEACHER',
          assignedClasses: ['6-A'],
          assignedSubjects: ['General Education'],
          designation: 'Faculty Instructor'
        });
      } else {
        // Attempt Real Firebase Sign In
        await signInWithEmailAndPassword(auth, email, pass);
      }
    } catch (err: any) {
      throw new Error(err.message || "Failed to log in. Please check your email and password.");
    } finally {
      setLoading(false);
    }
  };

  const loginAsStudent = async (studentId: string, pass: string) => {
    setLoading(true);
    setAccessError(null);
    try {
      const cleanId = studentId.trim().toUpperCase();
      // Look up student in store
      const student = store.getStudentByUniqueId(cleanId);
      if (!student) {
        throw new Error("Student record not found with this Student ID.");
      }
      const actualPassword = student.password || 'student123';
      if (pass !== actualPassword) {
        throw new Error("Incorrect password. Please ask your administrator/teacher if you forgot your password.");
      }
      
      // Successfully authenticated
      setUser({
        uid: student.id,
        email: `${student.studentId.toLowerCase()}@student.fgps.edu.pk`,
        name: student.name,
        role: 'STUDENT',
        designation: `Student (Roll No: ${student.rollNumber})`
      });
    } catch (err: any) {
      throw new Error(err.message || "Failed to log in as student.");
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await firebaseSignOut(auth);
    } catch (e) {
      console.warn(e);
    }
    setUser(null);
    localStorage.removeItem('fgps_auth_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginAsDemoAdmin,
        loginAsDemoTeacher,
        loginWithEmail,
        loginAsStudent,
        logout,
        accessError,
        setAccessError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
