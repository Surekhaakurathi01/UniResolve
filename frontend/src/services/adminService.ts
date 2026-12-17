import type { ActivityLog, ManagedAccount, PlatformStats } from '../types';
import { api } from './api';

export async function fetchPlatformStats(): Promise<PlatformStats> {
  return api<PlatformStats>('/admin/stats');
}

export async function fetchActivityLogs(): Promise<ActivityLog[]> {
  const rows = await api<ActivityLog[]>('/admin/activity');
  return rows
    .map((r) => ({ ...r, entityId: String(r.entityId ?? '') }))
    .sort((a, b) => +new Date(b.timestamp) - +new Date(a.timestamp));
}

export async function fetchManagedAccounts(): Promise<ManagedAccount[]> {
  return api<ManagedAccount[]>('/admin/accounts');
}

export async function toggleAccountStatus(
  id: string,
  newStatus: 'active' | 'inactive' | 'suspended',
): Promise<ManagedAccount> {
  await api(`/admin/accounts/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status: newStatus } });
  const acc = (await fetchManagedAccounts()).find((a) => a.id === id);
  if (!acc) throw new Error('Account not found');
  return acc;
}
