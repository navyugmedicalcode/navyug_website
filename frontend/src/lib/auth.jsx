import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then(setUser)
      // Only a rejected token logs you out; a network blip or server restart keeps the session.
      .catch((err) => {
        if (err.status === 401 || err.status === 403) setToken(null);
      })
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('navyug:logout', onLogout);
    return () => window.removeEventListener('navyug:logout', onLogout);
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user: u } = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(token);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const can = useCallback((...roles) => Boolean(user && roles.includes(user.role)), [user]);

  const value = useMemo(() => ({ user, ready, login, logout, can, setUser }), [user, ready, login, logout, can]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export const ROLE = {
  CONTENT: ['admin', 'staff'],
  INVENTORY: ['admin', 'pharmacist'],
  ADMIN: ['admin'],
  ALL: ['admin', 'pharmacist', 'staff'],
};
