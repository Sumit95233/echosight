import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  demoLoginUser,
  fetchCurrentUser,
  getStoredToken,
  loginUser,
  logoutUser,
  setStoredToken,
  setUnauthorizedHandler,
  signupUser,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children, onNotify }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);

  const clearSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler((message) => {
      clearSession();
      onNotify?.({ type: 'warn', text: message || 'Session expired. Please sign in again.' });
    });
    return () => setUnauthorizedHandler(null);
  }, [clearSession, onNotify]);

  useEffect(() => {
    let active = true;
    const token = getStoredToken();
    if (!token) {
      setInitializing(false);
      return undefined;
    }
    fetchCurrentUser()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        if (active) clearSession();
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(
    async ({ email, password }) => {
      setAuthBusy(true);
      try {
        const res = await loginUser({ email, password });
        setStoredToken(res.access_token);
        setUser(res.user);
        onNotify?.({ type: 'success', text: `Welcome back, ${res.user.full_name}!` });
        return res.user;
      } finally {
        setAuthBusy(false);
      }
    },
    [onNotify]
  );

  const signup = useCallback(
    async ({ fullName, email, password }) => {
      setAuthBusy(true);
      try {
        const res = await signupUser({ fullName, email, password });
        setStoredToken(res.access_token);
        setUser(res.user);
        onNotify?.({ type: 'success', text: `Account created! Welcome, ${res.user.full_name}.` });
        return res.user;
      } finally {
        setAuthBusy(false);
      }
    },
    [onNotify]
  );

  const demoLogin = useCallback(async () => {
    setAuthBusy(true);
    try {
      const res = await demoLoginUser();
      setStoredToken(res.access_token);
      setUser(res.user);
      onNotify?.({
        type: 'success',
        text: 'Signed in to Demo Analyst sandbox with pre-loaded reports.',
      });
      return res.user;
    } finally {
      setAuthBusy(false);
    }
  }, [onNotify]);

  const logout = useCallback(async () => {
    await logoutUser();
    clearSession();
    onNotify?.({ type: 'info', text: 'You have been signed out safely.' });
  }, [clearSession, onNotify]);

  const value = useMemo(
    () => ({
      user,
      initializing,
      authBusy,
      isAuthenticated: Boolean(user),
      login,
      signup,
      demoLogin,
      logout,
    }),
    [user, initializing, authBusy, login, signup, demoLogin, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside an AuthProvider');
  return ctx;
}
