import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { api, getToken, setToken, clearToken } from '../lib/api';
import type { AuthContextValue, RegisterPayload, Role, User } from '../lib/types';

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => {},
  register: async () => {},
  refreshUser: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(() => !!getToken());

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    api
      .get<{ user: User }>('/api/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => clearToken())
      .finally(() => setLoading(false));
  }, []);

  const login = async (identifier: string, password: string, role?: Role) => {
    const isEmail = identifier.includes('@');
    const body: Record<string, string> = { password };
    if (isEmail) body.email = identifier;
    else body.id = identifier;
    if (role) body.role = role;
    const res = await api.post<{ token: string; user: User }>('/api/auth/login', body);
    setToken(res.token);
    setUser(res.user);
  };

  const register = async (data: RegisterPayload) => {
    const res = await api.post<{ token: string; user: User }>('/api/auth/register', data);
    setToken(res.token);
    setUser(res.user);
  };

  const refreshUser = async () => {
    const res = await api.get<{ user: User }>('/api/auth/me');
    setUser(res.user);
  };

  const logout = () => {
    clearToken();
    setUser(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, refreshUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext);
}
