/**
 * Thin fetch wrapper for the UniResolve backend (FastAPI, /api/v1).
 * Handles the bearer token, JSON bodies and turns error responses into Error(message).
 */
import { clearStore, readStore, writeStore } from './storage';

export const API_BASE: string =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://127.0.0.1:8000/api/v1';

const TOKEN_KEY = 'token';

export const getToken = (): string | null => readStore<string | null>(TOKEN_KEY, null);
export const setToken = (token: string): void => writeStore(TOKEN_KEY, token);

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Do not treat a 401 as "session expired" (used by the login call itself). */
  skipAuthRedirect?: boolean;
}

function messageFrom(detail: unknown, status: number): string {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    // FastAPI validation errors: [{ loc: [...], msg: '...' }]
    return detail
      .map((d) => (d && typeof d === 'object' && 'msg' in d ? String((d as { msg: unknown }).msg) : ''))
      .filter(Boolean)
      .join('; ') || `Request failed (${status})`;
  }
  return `Request failed (${status})`;
}

export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new Error('Cannot reach the UniResolve server. Please check that the backend is running.');
  }

  if (res.status === 401 && !opts.skipAuthRedirect) {
    // Token missing/expired: drop the local session and send the user to sign in.
    clearStore();
    if (window.location.pathname !== '/login') window.location.assign('/login');
    throw new Error('Your session has expired. Please sign in again.');
  }

  if (!res.ok) {
    let detail: unknown;
    try {
      detail = (await res.json())?.detail;
    } catch {
      /* non-JSON error body */
    }
    throw new Error(messageFrom(detail, res.status));
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** GET that resolves to null on 404 instead of throwing. */
export async function apiOrNull<T>(path: string): Promise<T | null> {
  try {
    return await api<T>(path);
  } catch (e) {
    if (e instanceof Error && /not found/i.test(e.message)) return null;
    throw e;
  }
}
