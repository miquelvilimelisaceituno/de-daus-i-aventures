import { InjectionToken } from '@angular/core';

export interface AuthUserInfo {
  uid: string;
  email: string | null;
}

export interface AuthGateway {
  onAuthStateChanged(callback: (user: AuthUserInfo | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  register(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  getIdToken(): Promise<string | null>;
}

export const AUTH_GATEWAY = new InjectionToken<AuthGateway>('AUTH_GATEWAY');
