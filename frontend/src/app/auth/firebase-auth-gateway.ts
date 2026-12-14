import { Provider } from '@angular/core';
import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { environment } from '../../environments/environment';
import { AUTH_GATEWAY, type AuthGateway, type AuthUserInfo } from './auth-gateway';

function toUserInfo(user: User | null): AuthUserInfo | null {
  return user ? { uid: user.uid, email: user.email } : null;
}

function createFirebaseGateway(): AuthGateway {
  const auth = getAuth(initializeApp(environment.firebase));

  return {
    onAuthStateChanged: (callback) =>
      firebaseOnAuthStateChanged(auth, (user) => callback(toUserInfo(user))),

    signIn: async (email, password) => {
      await signInWithEmailAndPassword(auth, email, password);
    },

    register: async (email, password) => {
      await createUserWithEmailAndPassword(auth, email, password);
    },

    signOut: () => firebaseSignOut(auth),

    getIdToken: async () => {
      await auth.authStateReady();
      return auth.currentUser ? auth.currentUser.getIdToken() : null;
    },
  };
}

export function provideFirebaseAuth(): Provider {
  return { provide: AUTH_GATEWAY, useFactory: createFirebaseGateway };
}
