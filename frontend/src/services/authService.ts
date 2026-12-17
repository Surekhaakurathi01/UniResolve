import type { Role, User } from '../types';
import { api, getToken, setToken } from './api';
import { readStore, writeStore, clearStore } from './storage';

const SESSION_KEY = 'session';
const REMEMBER_KEY = 'remembered-email';

export interface AuthResult {
  user: User;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function toUser(u: any): User {
  return {
    id: String(u.id),
    fullName: u.fullName,
    email: u.email,
    role: u.role as Role,
    avatarInitials: u.avatarInitials,
    studentId: u.studentId ?? undefined,
    program: u.program ?? u.className ?? undefined,
    year: u.year ?? undefined,
    phone: u.phone ?? undefined,
    emailVerified: !!u.emailVerified,
    department: u.department ?? undefined,
    departmentCode: u.departmentCode ?? undefined,
    title: u.title ?? undefined,
  };
}

export async function login(email: string, password: string, remember: boolean): Promise<AuthResult> {
  const res = await api<{ access_token: string; user: any }>('/auth/login', {
    method: 'POST',
    body: { email: email.trim(), password },
    skipAuthRedirect: true,
  });
  const user = toUser(res.user);
  setToken(res.access_token);
  writeStore(SESSION_KEY, { user, remember, loginAt: new Date().toISOString() });
  if (remember) writeStore(REMEMBER_KEY, email);
  else localStorage.removeItem('uniresolve:remembered-email');
  return { user };
}

export async function register(input: { fullName: string; email: string; password: string }): Promise<AuthResult> {
  // Roles are always assigned by the institution; the API ignores any role from the client.
  const created = await api<any>('/auth/register', {
    method: 'POST',
    body: { fullName: input.fullName.trim(), email: input.email.trim(), password: input.password },
    skipAuthRedirect: true,
  });
  return { user: toUser(created) };
}

export async function requestPasswordReset(email: string): Promise<void> {
  await api('/auth/forgot-password', { method: 'POST', body: { email: email.trim() }, skipAuthRedirect: true });
}

export function getStoredEmail(): string | null {
  return readStore<string | null>(REMEMBER_KEY, null);
}

export function currentSession(): AuthResult | null {
  // A stored profile without a token is not a usable session.
  if (!getToken()) return null;
  return readStore<AuthResult | null>(SESSION_KEY, null);
}

export function updateSessionUser(user: User): void {
  const session = currentSession();
  if (session) writeStore(SESSION_KEY, { ...session, user });
}

export function logout(): void {
  // Best effort: the API is stateless (client discards the token), so there is nothing to wait for.
  void api('/auth/logout', { method: 'POST', skipAuthRedirect: true }).catch(() => undefined);
  const remembered = getStoredEmail();
  clearStore();
  if (remembered) writeStore(REMEMBER_KEY, remembered);
}

export const homeForRole = (role: Role): string =>
  role === 'student' ? '/dashboard' : role === 'officer' ? '/dept/dashboard' : '/admin/dashboard';
