'use client';

import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import {
  INACTIVITY_TIMEOUT_MS,
  LAST_ACTIVITY_KEY,
  isJwtExpired,
  isAuthExpiredError,
  isInactivityExceeded,
  touchLastActivity,
  clearSessionStorage,
} from '@/app/lib/session';

interface User {
  _id: string;
  id?: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  role: 'user' | 'member' | 'admin' | 'super-admin';
  isMainAdmin?: boolean;
  authProvider?: 'local' | 'google';
  hasPin?: boolean;
  accountNumber: string;
  accountBalance?: number;
  profileImage?: string;
  subdomain?: string;
  tenantName?: string;
  memberIdentifier?: string;
  isManual?: boolean;
  mustChangePassword?: boolean;
  /** Balance that existed before the passbook system was introduced (legacy balance). */
  prePassbookBalance?: number;
  ledgerBalances?: {
    shareCapital: number;
    thriftSavings: number;
    deposits: number;
    capitalMobilization: number;
  };
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (credential: string, password: string, tenantId?: string) => Promise<void>;
  handleGoogleAuthSuccess: (token: string, user: any) => void;
  register: (firstName: string, lastName: string, email: string, password: string, phoneNumber: string, tenantId?: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
  updateSession: (newToken: string, updatedUser: User) => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isMainAdmin: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const isExpiringRef = useRef(false);
  const tokenRef = useRef<string | null>(null);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  const expireSession = useCallback(
    (reason: 'inactivity' | 'session_expired') => {
      if (isExpiringRef.current) return;
      isExpiringRef.current = true;
      setToken(null);
      setUser(null);
      clearSessionStorage();
      delete axios.defaults.headers.common['Authorization'];
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/auth/')) {
        router.replace(`/auth/login?reason=${reason}`);
      }
    },
    [router]
  );

  // Check for token on initial load
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    // Check for token and user in URL (for cross-subdomain redirection)
    const urlParams = new URLSearchParams(window.location.search);
    const urlToken = urlParams.get('token');
    const urlUser = urlParams.get('user');

    if (urlToken && urlUser) {
      const decodedUser = JSON.parse(decodeURIComponent(urlUser));
      isExpiringRef.current = false;
      setToken(urlToken);
      setUser(decodedUser);
      localStorage.setItem('token', urlToken);
      localStorage.setItem('user', JSON.stringify(decodedUser));
      touchLastActivity();
      axios.defaults.headers.common['Authorization'] = `Bearer ${urlToken}`;

      // Clean up URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (storedToken && storedUser) {
      const expiredJwt = isJwtExpired(storedToken);
      const inactiveTooLong = isInactivityExceeded();
      if (expiredJwt || inactiveTooLong) {
        clearSessionStorage();
        delete axios.defaults.headers.common['Authorization'];
        const reason = inactiveTooLong ? 'inactivity' : 'session_expired';
        if (!window.location.pathname.startsWith('/auth/')) {
          router.replace(`/auth/login?reason=${reason}`);
        }
      } else {
        isExpiringRef.current = false;
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        touchLastActivity();
        axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
      }
    }
    setLoading(false);
  }, [router]);

  const login = async (credential: string, password: string, tenantId?: string) => {
    try {
      const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
        credential,
        password,
        tenantId,
      });
      const { token, user } = response.data;

      // Subdomain redirection logic
      const currentHost = window.location.hostname; // e.g., 'localhost' or 'coopa.localhost'

      let mainDomain = 'localhost';
      const parts = currentHost.split('.');

      if (currentHost.endsWith('localhost')) {
        mainDomain = 'localhost';
      } else if (currentHost.endsWith('.vercel.app')) {
        // Vercel apps are always project.vercel.app, so we want the last 3 parts
        // e.g. cooperative-kappa.vercel.app OR tenant.cooperative-kappa.vercel.app
        mainDomain = parts.slice(-3).join('.');
      } else {
        // Assume standard domain (example.com), take last 2 parts
        // e.g. example.com OR tenant.example.com
        mainDomain = parts.slice(-2).join('.');
      }
      const targetSubdomain = user.subdomain; // e.g., 'coopa' or null (for super-admin)

      if (targetSubdomain && !currentHost.startsWith(`${targetSubdomain}.`)) {
        // Redirect to subdomain with token and user data
        const protocol = window.location.protocol;
        const port = window.location.port ? `:${window.location.port}` : '';
        const encodedUser = encodeURIComponent(JSON.stringify(user));
        const redirectPath = 
          user.role === 'super-admin' ? '/super-admin/dashboard' : 
          user.role === 'admin' ? '/admin/dashboard' : 
          '/dashboard';
          
        const redirectUrl = `${protocol}//${targetSubdomain}.${mainDomain}${port}${redirectPath}?token=${token}&user=${encodedUser}`;

        window.location.href = redirectUrl;
        return; // Stop execution here as we are redirecting
      }

      isExpiringRef.current = false;
      setToken(token);
      setUser(user);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      touchLastActivity();
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      const redirectPath = 
        user.role === 'super-admin' ? '/super-admin/dashboard' : 
        user.role === 'admin' ? '/admin/dashboard' : 
        '/dashboard';
      router.push(redirectPath);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Login failed');
      } else {
        throw new Error('An unexpected error occurred');
      }
    }
  };

  const handleGoogleAuthSuccess = (token: string, user: any) => {
      // Subdomain redirection logic
      const currentHost = window.location.hostname; // e.g., 'localhost' or 'coopa.localhost'

      let mainDomain = 'localhost';
      const parts = currentHost.split('.');

      if (currentHost.endsWith('localhost')) {
        mainDomain = 'localhost';
      } else if (currentHost.endsWith('.vercel.app')) {
        mainDomain = parts.slice(-3).join('.');
      } else {
        mainDomain = parts.slice(-2).join('.');
      }
      const targetSubdomain = user.subdomain;

      if (targetSubdomain && !currentHost.startsWith(`${targetSubdomain}.`)) {
        // Redirect to subdomain with token and user data
        const protocol = window.location.protocol;
        const port = window.location.port ? `:${window.location.port}` : '';
        const encodedUser = encodeURIComponent(JSON.stringify(user));
        const redirectPath = 
          user.role === 'super-admin' ? '/super-admin/dashboard' : 
          user.role === 'admin' ? '/admin/dashboard' : 
          '/dashboard';
          
        const redirectUrl = `${protocol}//${targetSubdomain}.${mainDomain}${port}${redirectPath}?token=${token}&user=${encodedUser}`;

        window.location.href = redirectUrl;
        return; // Stop execution here as we are redirecting
      }

      isExpiringRef.current = false;
      setToken(token);
      setUser(user);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      touchLastActivity();
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

      const redirectPath = 
        user.role === 'super-admin' ? '/super-admin/dashboard' : 
        user.role === 'admin' ? '/admin/dashboard' : 
        '/dashboard';
      router.push(redirectPath);
  };

  const register = async (firstName: string, lastName: string, email: string, password: string, phoneNumber: string, tenantId?: string) => {
    try {
      const response = await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/auth/register`, {
        firstName,
        lastName,
        email,
        password,
        phoneNumber,
        tenantId,
      });
      const { token, user } = response.data;
      isExpiringRef.current = false;
      setToken(token);
      setUser(user);
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      touchLastActivity();
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`; // Set default header for axios
      router.push(user.role === 'admin' ? '/admin/dashboard' : '/dashboard'); // Redirect based on role
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(error.response?.data?.message || 'Registration failed');
      } else {
        throw new Error('An unexpected error occurred');
      }
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    clearSessionStorage();
    delete axios.defaults.headers.common['Authorization']; // Remove default header
    router.push('/');
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const updateSession = (newToken: string, updatedUser: User) => {
    isExpiringRef.current = false;
    setToken(newToken);
    setUser(updatedUser);
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(updatedUser));
    touchLastActivity();
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
  };

  // Global Axios response interceptor for expired / invalidated sessions
  useEffect(() => {
    const interceptorId = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const url = String(error?.config?.url || '');
        const isAuthAttempt =
          url.includes('/auth/login') ||
          url.includes('/auth/register') ||
          url.includes('/auth/google/login') ||
          url.includes('/auth/forgot-password') ||
          url.includes('/auth/reset-password');

        if (!isAuthAttempt && isAuthExpiredError(error)) {
          const hadToken = Boolean(localStorage.getItem('token') || tokenRef.current);
          if (hadToken) {
            expireSession('session_expired');
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptorId);
    };
  }, [expireSession]);

  // Sync profile data from backend to context / local storage
  useEffect(() => {
    const fetchFreshProfile = async () => {
      if (!token) return;
      try {
        const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        // Combine subdomain and tenantName from the active user session if they are not in /profile payload
        const mergedUser = {
          ...response.data,
          _id: response.data._id || response.data.id || user?._id,
          subdomain: user?.subdomain || response.data.subdomain,
          tenantName: user?.tenantName || response.data.tenantName,
        };
        updateUser(mergedUser);
      } catch (err) {
        if (isAuthExpiredError(err)) {
          expireSession('session_expired');
          return;
        }
        console.error('Failed to fetch fresh user profile:', err);
      }
    };
    fetchFreshProfile();
  }, [token]);

  const isAuthenticated = !!token && !!user;
  const isAdmin = isAuthenticated && user?.role === 'admin';
  const isMainAdmin = isAdmin && !!user?.isMainAdmin;

  // Wall-clock + sleep-resilient Inactivity Logout (20 minutes)
  useEffect(() => {
    if (!isAuthenticated) return;

    let idleTimer: NodeJS.Timeout | null = null;
    let lastTouchWrite = 0;

    const scheduleTimer = () => {
      if (idleTimer) clearTimeout(idleTimer);
      const raw = localStorage.getItem(LAST_ACTIVITY_KEY);
      const lastAt = raw ? Number(raw) : Date.now();
      const remaining = Math.max(0, INACTIVITY_TIMEOUT_MS - (Date.now() - lastAt));
      idleTimer = setTimeout(() => {
        expireSession('inactivity');
      }, remaining);
    };

    const checkSessionHealth = () => {
      if (isInactivityExceeded()) {
        expireSession('inactivity');
        return false;
      }
      if (isJwtExpired(localStorage.getItem('token'))) {
        expireSession('session_expired');
        return false;
      }
      return true;
    };

    const onUserActivity = () => {
      // Check wall-clock inactivity BEFORE touching timestamp so sleeping laptops log out
      if (!checkSessionHealth()) return;

      const now = Date.now();
      if (now - lastTouchWrite >= 5000) {
        touchLastActivity();
        lastTouchWrite = now;
      }
      scheduleTimer();
    };

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      if (checkSessionHealth()) {
        scheduleTimer();
      }
    };

    const onStorageChange = (e: StorageEvent) => {
      if (e.key === 'token' && !e.newValue) {
        expireSession('session_expired');
      }
    };

    const activityEvents: Array<keyof WindowEventMap> = [
      'mousedown',
      'mousemove',
      'keydown',
      'scroll',
      'touchstart',
    ];

    if (checkSessionHealth()) {
      scheduleTimer();
    }

    const heartbeat = setInterval(checkSessionHealth, 30 * 1000);
    activityEvents.forEach((event) => window.addEventListener(event, onUserActivity, { passive: true }));
    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);
    window.addEventListener('storage', onStorageChange);

    return () => {
      if (idleTimer) clearTimeout(idleTimer);
      clearInterval(heartbeat);
      activityEvents.forEach((event) => window.removeEventListener(event, onUserActivity));
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      window.removeEventListener('storage', onStorageChange);
    };
  }, [isAuthenticated, expireSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        handleGoogleAuthSuccess,
        register,
        logout,
        updateUser,
        updateSession,
        isAuthenticated: !!token,
        isAdmin: user?.role === 'admin' || user?.role === 'super-admin',
        isMainAdmin: user?.isMainAdmin || false,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};