
import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { User } from '../types';
import { getMe } from '../services/api';

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;
  login: (newToken: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('authToken'));
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUser = useCallback(async (currentToken: string) => {
    try {
      const userData = await getMe(currentToken);
      setUser(userData);
    } catch (error) {
      console.error("Failed to fetch user, logging out.", error);
      setToken(null);
      setUser(null);
      localStorage.removeItem('authToken');
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (token) {
        await fetchUser(token);
    }
  }, [token, fetchUser]);

  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        await fetchUser(token);
      }
      setIsLoading(false);
    };
    checkAuth();
  }, [token, fetchUser]);

  const login = async (newToken: string) => {
    setIsLoading(true);
    localStorage.setItem('authToken', newToken);
    setToken(newToken);
    await fetchUser(newToken);
    setIsLoading(false);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('authToken');
  };

  const value = {
    isAuthenticated: !!token && !!user,
    user,
    token,
    login,
    logout,
    isLoading,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
