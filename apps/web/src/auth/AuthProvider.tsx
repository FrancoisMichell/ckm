import {
  createContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { useNavigate } from '@tanstack/react-router';
import { setAccessToken, getAccessToken } from '@/api/client';
import type { AuthTokenResponse, AuthMeResponse } from '@ckm/contracts';
import {
  getRefreshToken,
  setRefreshToken,
  clearRefreshToken,
} from '@/auth/tokenStorage';

export interface AuthContextValue {
  user: AuthMeResponse | null;
  isAuthenticated: boolean;
  login: (registry: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthProviderProps {
  children: ReactNode;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

async function fetchMeRaw(): Promise<AuthMeResponse | null> {
  const token = getAccessToken();
  if (!token) return null;

  const response = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) return null;
  return response.json() as Promise<AuthMeResponse>;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthMeResponse | null>(null);
  const navigate = useNavigate();

  const clearAuthState = useCallback(async () => {
    setAccessToken(null);
    await clearRefreshToken();
    setUser(null);
  }, []);

  const login = useCallback(async (registry: string, password: string): Promise<void> => {
    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ registry, password }),
    });

    if (!response.ok) {
      let detail = 'Login failed';
      try {
        const body = (await response.json()) as { detail?: string };
        if (body.detail) detail = body.detail;
      } catch {
        // ignore parse error — keep default message
      }
      throw new Error(detail);
    }

    const data = (await response.json()) as AuthTokenResponse;
    setAccessToken(data.access_token);
    await setRefreshToken(data.refresh_token);

    const me = await fetchMeRaw();
    if (me) setUser(me);
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    const refreshToken = await getRefreshToken();

    if (refreshToken) {
      const token = getAccessToken();
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      }).catch(() => undefined);
    }

    await clearAuthState();
    void navigate({ to: '/login' });
  }, [clearAuthState, navigate]);

  // bootstrap() in main.tsx already ran the silent refresh and set the access
  // token before the router started — just load the user profile here.
  useEffect(() => {
    async function loadUser() {
      const me = await fetchMeRaw();
      if (me) setUser(me);
    }
    void loadUser();
  }, []);

  useEffect(() => {
    async function handleLoggedOut() {
      await clearAuthState();
      void navigate({ to: '/login' });
    }

    window.addEventListener('loggedOut', handleLoggedOut);
    return () => window.removeEventListener('loggedOut', handleLoggedOut);
  }, [clearAuthState, navigate]);

  const value: AuthContextValue = {
    user,
    isAuthenticated: user !== null,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
