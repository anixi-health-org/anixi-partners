import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { hasSession, onSignedOut } from '../services/api';
import { rememberPartnerKind } from '../lib/partnerKind';
import {
  fetchMe,
  isMfaChallenge,
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
  verifyMfa as apiVerifyMfa,
  type RegisterInput,
} from '../services/auth';
import type { User } from '../services/types';
import { AuthContext, type AuthStatus, type SignOutReason } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>(() => (hasSession() ? 'loading' : 'signedOut'));
  const [signOutReason, setSignOutReason] = useState<SignOutReason>(null);

  useEffect(() => {
    if (!hasSession()) return;
    let cancelled = false;
    fetchMe()
      .then((me) => {
        if (cancelled) return;
        setUser(me);
        setStatus('signedIn');
      })
      .catch(() => {
        if (cancelled) return;
        setUser(null);
        setStatus('signedOut');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () =>
      onSignedOut(() => {
        queryClient.clear();
        setUser(null);
        setSignOutReason('expired');
        setStatus('signedOut');
      }),
    [queryClient],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      queryClient.clear();
      const result = await apiLogin(email, password);
      if (isMfaChallenge(result)) return result;
      setSignOutReason(null);
      setUser(result);
      setStatus('signedIn');
      return result;
    },
    [queryClient],
  );

  const completeMfa = useCallback(async (mfaToken: string, code: string) => {
    const me: User = await apiVerifyMfa(mfaToken, code);
    setSignOutReason(null);
    setUser(me);
    setStatus('signedIn');
    return me;
  }, []);

  const signUp = useCallback(
    async (input: RegisterInput) => {
      queryClient.clear();
      const me = await apiRegister(input);
      rememberPartnerKind(input.kind);
      setSignOutReason(null);
      setUser(me);
      setStatus('signedIn');
      return me;
    },
    [queryClient],
  );

  const signOut = useCallback(async () => {
    await apiLogout();
    queryClient.clear();
    setUser(null);
    setSignOutReason('user');
    setStatus('signedOut');
  }, [queryClient]);

  const value = useMemo(
    () => ({ status, user, signOutReason, signIn, completeMfa, signUp, signOut }),
    [status, user, signOutReason, signIn, completeMfa, signUp, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
