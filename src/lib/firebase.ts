import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  initializeAuth,
  browserLocalPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { getDatabase, ref, get } from 'firebase/database';

export const firebaseConfig = {
  apiKey: 'AIzaSyBsmRsiEoR026ntToCj17wK-NsmOW4uChc',
  authDomain: 'school-b3926.firebaseapp.com',
  databaseURL: 'https://school-b3926-default-rtdb.firebaseio.com',
  projectId: 'school-b3926',
  storageBucket: 'school-b3926.firebasestorage.app',
  messagingSenderId: '585495016482',
  appId: '1:585495016482:web:f7b56cb98b5b313f1f467b',
  measurementId: 'G-832HTX5H1Y',
};

function createResilientAuth(targetApp: FirebaseApp, memoryOnly = false): Auth {
  const deps = memoryOnly
    ? { persistence: inMemoryPersistence }
    : {
        persistence: [
          browserLocalPersistence,
          browserSessionPersistence,
          inMemoryPersistence,
        ],
      };

  try {
    return initializeAuth(targetApp, deps);
  } catch {
    return getAuth(targetApp);
  }
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Avoid IndexedDB auth persistence to prevent Safari/WebKit iframe "Database is closing/hidden" errors
export const auth = createResilientAuth(app, false);
export const rtdb = getDatabase(app);

export async function provisionUserAccount(
  name: string,
  email: string,
  password: string
): Promise<{ uid: string; email: string }> {
  const secondaryName = 'admin-account-provisioner';
  const existingSecondary = getApps().find((a) => a.name === secondaryName);
  const secondaryApp = existingSecondary || initializeApp(firebaseConfig, secondaryName);
  const secondaryAuth = createResilientAuth(secondaryApp, true);
  const cleanEmail = email.toLowerCase().trim();

  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    const uid = cred.user.uid;
    await firebaseSignOut(secondaryAuth);
    return { uid, email: cleanEmail };
  } catch (err) {
    try {
      await firebaseSignOut(secondaryAuth);
    } catch {
      // ignore secondary cleanup errors
    }
    throw err;
  }
}

export const SCHOOL_NAME = 'FG PUBLIC (BOYS) SCHOOL KHYBER ROAD PESHAWAR CANTT.';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface DatabaseErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleDatabaseError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: DatabaseErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Realtime Database Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatErrorMessage(err: unknown, fallback = 'Operation failed.'): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<DatabaseErrorInfo>;
    if (parsed && typeof parsed.error === 'string') {
      if (parsed.error.toLowerCase().includes('permission')) {
        return `Permission denied while accessing ${parsed.path || 'Realtime Database'}. Check your Firebase Realtime Database Rules in school-b3926.`;
      }
      return parsed.error;
    }
  } catch {
    // plain string error
  }
  if (raw.toLowerCase().includes('permission_denied') || raw.toLowerCase().includes('permission denied')) {
    return 'Permission denied by Firebase Realtime Database Rules. Ensure your authenticated user has access in school-b3926 Realtime Database -> Rules.';
  }
  return raw;
}

let connectionChecked = false;
export async function testConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await get(ref(rtdb, 'classes'));
  } catch (error) {
    console.warn('Realtime Database initial check:', error);
  }
}

void testConnection();
