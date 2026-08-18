import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: "AIzaSyAgrK8gWV9wl8q8pFPX75S9xIQXMbDQq7s",
  authDomain: "causal-transport-tk7s0.firebaseapp.com",
  projectId: "causal-transport-tk7s0",
  storageBucket: "causal-transport-tk7s0.firebasestorage.app",
  messagingSenderId: "848867227089",
  appId: "1:848867227089:web:d05ebe28dbd228d2b39cf0",
  firestoreDatabaseId: "ai-studio-fgpublicschoolma-0e559de7-a83b-4788-95aa-e6b8ab2d2b94"
};

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const rtdb = getDatabase(app);
export const googleProvider = new GoogleAuthProvider();

export const SCHOOL_NAME = "FG PUBLIC (BOYS) SCHOOL KHYBER ROAD PESHAWAR CANTT.";
