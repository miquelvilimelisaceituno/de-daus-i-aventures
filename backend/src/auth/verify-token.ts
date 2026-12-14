import type { Auth } from 'firebase-admin/auth';
import { env } from '../config/env';

export interface AuthUser {
  uid: string;
  email?: string;
  name?: string;
}

type VerifyToken = (token: string) => Promise<AuthUser>;

const verifyTestToken: VerifyToken = async (token) => {
  const match = /^test:([\w-]{1,128})$/.exec(token);
  if (!match) throw new Error('Token de test no vàlid');
  const uid = match[1];
  return { uid, email: `${uid}@test.local` };
};

async function loadFirebaseAuth(): Promise<Auth> {
  const { cert, getApps, initializeApp } = await import('firebase-admin/app');
  const { getAuth } = await import('firebase-admin/auth');

  const app =
    getApps()[0] ??
    initializeApp({
      credential: cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey: env.FIREBASE_PRIVATE_KEY,
      }),
    });
  return getAuth(app);
}

function createFirebaseVerifier(): VerifyToken {
  const authReady = loadFirebaseAuth();

  return async (token) => {
    const auth = await authReady;
    const decoded = await auth.verifyIdToken(token);
    return { uid: decoded.uid, email: decoded.email, name: decoded.name };
  };
}

export const verifyToken: VerifyToken =
  env.NODE_ENV === 'test' ? verifyTestToken : createFirebaseVerifier();