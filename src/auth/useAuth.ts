import { createContext, useContext } from 'react';
import type { MfaChallenge, RegisterInput } from '../services/auth';
import type { User } from '../services/types';

export type AuthStatus = 'loading' | 'signedIn' | 'signedOut';
/** Why the person is signed out: they chose to, or the server ended the session. */
export type SignOutReason = 'user' | 'expired' | null;

export interface AuthValue {
  status: AuthStatus;
  user: User | null;
  signOutReason: SignOutReason;
  signIn: (email: string, password: string) => Promise<User | MfaChallenge>;
  completeMfa: (mfaToken: string, code: string) => Promise<User>;
  signUp: (input: RegisterInput) => Promise<User>;
  signOut: () => Promise<void>;
}

/** Lives outside the provider file so hot reloads of the provider keep the same context. */
export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
