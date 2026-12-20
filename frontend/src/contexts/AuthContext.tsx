// ============================================================
// Auth Context - global auth state for the whole app
// ============================================================
'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import type { User, LoginPayload, RegisterPayload, ApiResponse } from '@shared/types';
import { get, post } from '@/lib/api';
import { getErrorMessage } from '@/lib/errors';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<unknown>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const authCheckId = useRef(0);

  const fetchUser = useCallback(async () => {
    const checkId = ++authCheckId.current;
    try {
      const res = await get<{ user: User }>('/auth/me');
      if (checkId !== authCheckId.current) return;
      if (res.success && res.data) {
        setUser(res.data.user);
      } else {
        setUser(null);
      }
    } catch {
      if (checkId !== authCheckId.current) return;
      setUser(null);
    } finally {
      if (checkId === authCheckId.current) {
        setLoading(false);
        document.documentElement.style.visibility = '';
      }
    }
  }, []);

  // HttpOnly cookies are intentionally invisible to JavaScript. Ask the API
  // whether a session exists; it can refresh the access cookie if needed.
  useEffect(() => {
    fetchUser();

    // When the browser restores a page from the back/forward cache, re-check
    // the session. A logged-out user must not see a cached dashboard.
    const handlePageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      // Hide any DOM and React state restored from the browser snapshot until
      // the server confirms that this session is still valid.
      document.documentElement.style.visibility = 'hidden';
      authCheckId.current += 1;
      setUser(null);
      setLoading(true);
      void fetchUser();
    };
    const handlePageHide = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      document.documentElement.style.visibility = 'hidden';
      authCheckId.current += 1;
      setUser(null);
      setLoading(true);
    };
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [fetchUser]);

  const login = useCallback(async (payload: LoginPayload): Promise<User> => {
    try {
      const res = await post<{ user: User }>('/auth/login', payload);

      if (!res.success || !res.data) {
        throw new Error(res.message || 'Login failed');
      }

      setUser(res.data.user);
      return res.data.user;
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Invalid username or password'));
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    try {
      const res = await post<ApiResponse<unknown>>('/auth/register', payload);
      if (!res.success) {
        throw new Error(res.message || 'Registration failed');
      }
      return res;
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Registration failed'));
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      const res = await post('/auth/logout');
      if (!res.success) throw new Error(res.message || 'Sign out failed');
      // Invalidate in-flight /auth/me requests before changing auth state.
      authCheckId.current += 1;
      setUser(null);
      setLoading(true);
      // Replace the history entry so the Back button cannot return to the dashboard.
      window.location.replace('/login');
    } catch (err) {
      throw new Error(getErrorMessage(err, 'Could not sign out. Please try again.'));
    }
  }, []);

  const refreshUser = useCallback(async () => {
    await fetchUser();
  }, [fetchUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
