// AuthContext: remembers WHO is logged in, for the whole app.
// Any screen can do:   const { user, login, logout } = useAuth();
//
// When the app opens it checks for a saved token and asks the backend
// (GET /api/auth/me) who it belongs to. While that happens, isLoading = true.
import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { saveToken, getToken, deleteToken } from '../services/tokenStorage';
import { unregisterPushNotifications } from '../services/push';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = not logged in
  const [isLoading, setIsLoading] = useState(true);

  // Runs once when the app starts.
  useEffect(() => {
    async function restoreSession() {
      try {
        const token = await getToken();
        if (token) {
          const res = await api.get('/auth/me');
          setUser(res.data.user);
        }
      } catch (err) {
        // Token expired, user blocked, or server unreachable: start logged out.
        // Only throw the token away if the server actually rejected it.
        if (err.response && (err.response.status === 401 || err.response.status === 403)) {
          await deleteToken();
        }
      } finally {
        setIsLoading(false);
      }
    }
    restoreSession();
  }, []);

  // FR-1.3: log in, save the token, remember the user.
  // If it fails, the error is passed on to the Login screen to show.
  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    await saveToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  // FR-1.2: check the emailed code. The server replies like /login does
  // (token + user), so the user is logged in straight away.
  async function verifyOtp(email, otp) {
    const res = await api.post('/auth/verify-otp', { email, otp });
    await saveToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  // FR-1.5 Forgot password: the emailed code + a new password.
  // The server replies like /login (token + user), so the user is logged in straight away.
  async function resetPassword(email, otp, password) {
    const res = await api.post('/auth/reset-password', { email, otp, password });
    await saveToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  async function logout() {
    // FR-6.5 This phone should stop getting this account's pushes.
    // (Done first: the server needs the login token to know whose push token to clear.)
    await unregisterPushNotifications();
    await deleteToken();
    setUser(null);
  }

  // FR-2.1 After saving the profile, every screen shows the new name / photo.
  function updateUser(newUser) {
    setUser(newUser);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, verifyOtp, resetPassword, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
