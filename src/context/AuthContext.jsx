import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('civiclens_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('civiclens_token'))
      .finally(() => setLoading(false));
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      async login(phone, password) {
        const { data } = await api.post('/auth/login', { phone, password });
        localStorage.setItem('civiclens_token', data.token);
        setUser(data.user);
        return data.user;
      },
      async register({ name, phone, password, otp }) {
        const { data } = await api.post('/auth/register', {
          name,
          phone,
          password,
          otp,
        });
        localStorage.setItem('civiclens_token', data.token);
        setUser(data.user);
        return data.user;
      },
      async requestOtp(phone) {
        const { data } = await api.post('/auth/request-otp', { phone });
        return data;
      },
      logout() {
        localStorage.removeItem('civiclens_token');
        setUser(null);
      },
      isStaff: user?.role === 'admin' || user?.role === 'officer',
      isAdmin: user?.role === 'admin',
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
