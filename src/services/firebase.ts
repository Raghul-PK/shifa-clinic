import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = Object.values(config).every(Boolean) ? initializeApp(config) : null;
export const firebaseAuth = app ? getAuth(app) : null;
export const firestore = app ? initializeFirestore(app, { ignoreUndefinedProperties: true }) : null;
export const localDemo = !app && import.meta.env.DEV && import.meta.env.VITE_ENABLE_LOCAL_DEMO === 'true';

export function clinicDb() {
  if (!firestore) throw new Error('Firebase is not configured.');
  return firestore;
}
