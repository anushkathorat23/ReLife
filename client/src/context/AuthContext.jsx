import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../services/api';

const AuthContext = createContext(null);

function validateAuthResponse(data, action) {
  if (
    !data ||
    typeof data.token !== 'string' ||
    !data.token.trim() ||
    !data.user ||
    typeof data.user !== 'object' ||
    Array.isArray(data.user)
  ) {
    throw new Error(
      `${action} failed because the server returned an invalid session response. Please check the backend API configuration and try again.`
    );
  }
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthLoading, setIsAuthLoading] = useState(() => Boolean(getToken()));

  // Restore active session on page reload when a JWT token is stored
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setIsAuthLoading(false);
      return;
    }

    let isMounted = true;

    async function loadCurrentUser() {
      try {
        const data = await api.get('/auth/profile');
        if (isMounted && data?.user) {
          setUser(data.user);
        }
      } catch {
        clearToken();
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setIsAuthLoading(false);
        }
      }
    }

    loadCurrentUser();

    return () => {
      isMounted = false;
    };
  }, []);

  async function login({ email, password }) {
    const data = validateAuthResponse(
      await api.post('/auth/login', { email, password }),
      'Login'
    );
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  async function register({ name, email, password }) {
    const data = validateAuthResponse(
      await api.post('/auth/register', { name, email, password }),
      'Registration'
    );
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    clearToken();
    setUser(null);
  }

  const refreshProfile = useCallback(async () => {
    const data = await api.get('/auth/profile');
    if (data?.user) {
      setUser(data.user);
    }
    return data?.user || null;
  }, []);

  async function updateProfile({ name }) {
    const data = await api.put('/auth/profile', { name });
    if (data?.user) {
      setUser(data.user);
    }
    return data.user;
  }

  async function changePassword({ currentPassword, newPassword }) {
    const data = await api.put('/auth/profile', {
      currentPassword,
      newPassword
    });
    if (data?.token) {
      setToken(data.token);
    }
    if (data?.user) {
      setUser(data.user);
    }
    return data?.user;
  }

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isAuthLoading,
    login,
    register,
    logout,
    refreshProfile,
    updateProfile,
    changePassword
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
