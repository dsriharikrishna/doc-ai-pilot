import { useAuthStore } from '@/stores/auth-store';

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

let refreshPromise: Promise<string | null> | null = null;

export async function silentRefresh(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        if (!res.ok) return null;
        const data = await res.json();
        useAuthStore.getState().setSession(data.accessToken, data.user);
        return data.accessToken as string;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthRedirect?: boolean } = {},
): Promise<T> {
  const { skipAuthRedirect, headers, ...rest } = options;
  const state = useAuthStore.getState();

  const buildHeaders = (token: string | null) => ({
    'Content-Type': 'application/json',
    ...(state.activeOrgId ? { 'X-Organization-Id': state.activeOrgId } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers ?? {}),
  });

  let res = await fetch(`${API_BASE_URL}/api/v1${path}`, {
    ...rest,
    credentials: 'include',
    headers: buildHeaders(state.accessToken),
  });

  if (res.status === 401 && !path.startsWith('/auth/')) {
    const newToken = await silentRefresh();
    if (newToken) {
      res = await fetch(`${API_BASE_URL}/api/v1${path}`, {
        ...rest,
        credentials: 'include',
        headers: buildHeaders(newToken),
      });
    } else if (!skipAuthRedirect && typeof window !== 'undefined') {
      useAuthStore.getState().clearSession();
      const next = encodeURIComponent(window.location.pathname);
      window.location.href = `/login?next=${next}`;
      throw new Error('Session expired');
    }
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message ?? `Request failed (${res.status})`);
  }

  return res.json();
}
