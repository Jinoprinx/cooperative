export const INACTIVITY_TIMEOUT_MS = 20 * 60 * 1000;
export const LAST_ACTIVITY_KEY = 'lastActivityAt';

/**
 * Safely decode a JWT's payload and determine whether its `exp` claim is in the past.
 * Returns `false` if the token is missing `exp` or malformed.
 */
export function isJwtExpired(token: string | null | undefined): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    const payload = JSON.parse(json);
    return typeof payload?.exp === 'number' && payload.exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}

/**
 * Returns true if an Axios/HTTP error represents an expired or invalid auth session.
 */
export function isAuthExpiredError(error: any): boolean {
  const status = error?.response?.status;
  if (status === 401) return true;
  if (status === 403) {
    const code = error?.response?.data?.code;
    const message = String(error?.response?.data?.message || '');
    return (
      code === 'TOKEN_EXPIRED' ||
      code === 'INVALID_TOKEN' ||
      code === 'SESSION_INVALIDATED' ||
      /invalid or expired token/i.test(message)
    );
  }
  return false;
}

export function isInactivityExceeded(): boolean {
  if (typeof window === 'undefined') return false;
  const raw = localStorage.getItem(LAST_ACTIVITY_KEY);
  if (!raw) return false;
  const lastAt = Number(raw);
  if (!Number.isFinite(lastAt) || lastAt <= 0) return false;
  return Date.now() - lastAt >= INACTIVITY_TIMEOUT_MS;
}

export function touchLastActivity(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
}

export function clearSessionStorage(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem(LAST_ACTIVITY_KEY);
}
