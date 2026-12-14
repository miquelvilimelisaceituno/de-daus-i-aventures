export interface Profile {
  id: string;
  name: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';