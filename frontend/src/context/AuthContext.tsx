import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import api, { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '../services/api';
import type { TokenPair, User } from '../types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithTokens: (tokens: TokenPair) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!token) {
      setIsLoading(false);
      return;
    }
    api
      .get<User>('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => setUser(null))
      .finally(() => setIsLoading(false));
  }, []);

  const loginWithTokens = useCallback(async (tokens: TokenPair): Promise<void> => {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
    const me = await api.get<User>('/auth/me');
    setUser(me.data);
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<void> => {
      const { data } = await api.post<TokenPair>('/auth/login', { email, password });
      await loginWithTokens(data);
    },
    [loginWithTokens],
  );

  const logout = useCallback((): void => {
    const refresh = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (refresh) {
      api.post('/auth/logout', { refresh_token: refresh }).catch(() => undefined);
    }
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, login, loginWithTokens, logout, updateUser: setUser }),
    [user, isLoading, login, loginWithTokens, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
