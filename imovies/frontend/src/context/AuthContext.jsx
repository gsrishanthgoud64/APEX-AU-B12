import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('imovies_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('imovies_token')));

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('imovies_token');
    if (!token) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/profile');
      setUser(data.user);
      localStorage.setItem('imovies_user', JSON.stringify(data.user));
      return data.user;
    } catch {
      localStorage.removeItem('imovies_token');
      localStorage.removeItem('imovies_user');
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('imovies_token', data.token);
    localStorage.setItem('imovies_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }

  async function register(payload) {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('imovies_token', data.token);
    localStorage.setItem('imovies_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem('imovies_token');
    localStorage.removeItem('imovies_user');
    setUser(null);
  }

  async function toggleSavedTheatre(theatreId) {
    const { data } = await api.post(`/auth/saved-theatres/${theatreId}`);
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, savedTheatres: data.savedTheatres };
      localStorage.setItem('imovies_user', JSON.stringify(updated));
      return updated;
    });
    return data.savedTheatres;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        refreshProfile,
        toggleSavedTheatre,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
