'use client';

import { useCallback, useEffect, useMemo } from 'react';

import { useSetState } from 'src/hooks/use-set-state';
import axios, { endpoints } from 'src/utils/axios';

import type { AuthState } from '../../types';
import { AuthContext } from '../auth-context';
import { STORAGE_KEY } from './constant';
import { isValidToken, setSession } from './utils';

// ----------------------------------------------------------------------

/**
 * NOTE:
 * We only build demo at basic level.
 * Customer will need to do some extra handling yourself if you want to extend the logic and other features...
 */

type Props = {
  children: React.ReactNode;
};
export function AuthProvider({ children }: Props) {
  const { state, setState } = useSetState<AuthState>({
    user: null,
    loading: true,
    tokens: null,
    error: null,
  });

  const checkUserSession = useCallback(async () => {
    try {
      const accessToken = localStorage.getItem(STORAGE_KEY);

      if (accessToken && isValidToken(accessToken)) {
        setSession(accessToken); // Authorization header set etmeli
        const res = await axios.get(endpoints.user.me); // /user/me -> slash birebir olmalı
        if (res.data) {
          setState({ user: res.data, loading: false });
          return res.data;
        }
      }
      setState({ user: null, loading: false });
      return null;
    } catch (error: any) {
      setState({ user: null, loading: false });
      return null;
    }
  }, [setState]);
  useEffect(() => {
    (async () => {
      await checkUserSession();
    })();
  }, [checkUserSession]);

  // ----------------------------------------------------------------------

  const checkAuthenticated = state.user ? 'authenticated' : 'unauthenticated';

  const status = state.loading ? 'loading' : checkAuthenticated;

  const memoizedValue = useMemo(
    () => ({
      user: state.user
        ? {
            ...state.user,
          }
        : null,
      checkUserSession,
      loading: status === 'loading',
      authenticated: status === 'authenticated',
      unauthenticated: status === 'unauthenticated',
    }),
    [checkUserSession, state.user, status]
  );

  return <AuthContext.Provider value={memoizedValue}>{children}</AuthContext.Provider>;
}
