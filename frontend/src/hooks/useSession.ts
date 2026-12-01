import { useCallback, useEffect, useState } from 'react';
import { setUnauthorizedHandler } from '../api/client';
import { fetchMe, login, logout } from '../api/endpoints';
import type { SessionUser } from '../api/types';

export type SessionState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; user: SessionUser };

export function useSession() {
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  useEffect(() => {
    setUnauthorizedHandler(() => setState({ status: 'anonymous' }));
    let cancelled = false;
    void fetchMe().then((user) => {
      if (!cancelled) setState(user === null ? { status: 'anonymous' } : { status: 'authenticated', user });
    });
    return () => { cancelled = true; };
  }, []);

  const signIn = useCallback(async (input: { username: string; password: string }) => {
    const user = await login(input);
    setState(user === null ? { status: 'anonymous' } : { status: 'authenticated', user });
  }, []);

  const signOut = useCallback(async () => {
    await logout();
    setState({ status: 'anonymous' });
  }, []);

  return { state, signIn, signOut };
}
