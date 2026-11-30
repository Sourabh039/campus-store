// AuthContext: who is logged in to the admin panel.
// FR-8.1 Only accounts with role = admin may use the panel.
// The server checks this again on every /api/admin request (NFR-6), so hiding pages is not the only guard.
import { createContext, useContext, useEffect, useState } from 'react';
import api, { tokenStorage } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  // On page load: is there a saved token, and is it still a valid admin?
  useEffect(() => {
    async function restore() {
      if (!tokenStorage.get()) return setLoading(false);
      try {
        const res = await api.get('/auth/me');
        if (res.data.user.role === 'admin') setAdmin(res.data.user);
        else tokenStorage.remove();
      } catch {
        tokenStorage.remove();
      } finally {
        setLoading(false);
      }
      return undefined;
    }
    restore();
  }, []);

  // Same login as the app (POST /api/auth/login), then check the role.
  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.user.role !== 'admin') {
      throw new Error('This account is not an admin. Use the Campus Store app instead.');
    }
    tokenStorage.save(res.data.token);
    setAdmin(res.data.user);
  }

  function logout() {
    tokenStorage.remove();
    setAdmin(null);
  }

  return <AuthContext.Provider value={{ admin, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
