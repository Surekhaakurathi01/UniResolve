import type { Notification, User } from '../types';
import { api } from './api';
import { mapNotification } from './mappers';

export async function fetchNotifications(_user?: User): Promise<Notification[]> {
  const rows = await api<unknown[]>('/notifications');
  return rows.map(mapNotification).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

export async function markAsRead(id: string): Promise<void> {
  await api(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
}

export async function markAllAsRead(_user?: User): Promise<void> {
  await api('/notifications/read-all', { method: 'POST' });
}

export async function unreadCount(_user?: User): Promise<number> {
  const res = await api<{ count: number }>('/notifications/unread-count');
  return res.count;
}
