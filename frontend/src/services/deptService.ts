import type { ChildRequestStatus, DeptRequest, OfficerNotification } from '../types';
import { api } from './api';
import { mapDeptRequest, mapOfficerNotification } from './mappers';

// The officer's department comes from their account on the server, so the `deptCode`
// arguments below are kept only to preserve the existing call signatures.

export async function fetchDeptRequests(_deptCode?: string): Promise<DeptRequest[]> {
  const rows = await api<unknown[]>('/department/requests');
  return rows.map(mapDeptRequest).sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt));
}

export async function fetchDeptRequest(_deptCode: string, reqId: string): Promise<DeptRequest | null> {
  if (/^\d+$/.test(reqId)) {
    try {
      return mapDeptRequest(await api<unknown>(`/department/requests/${reqId}`));
    } catch (e) {
      if (e instanceof Error && /not found/i.test(e.message)) return null;
      throw e;
    }
  }
  const all = await fetchDeptRequests();
  return all.find((r) => r.requestNumber === reqId) ?? null;
}

export async function updateRequestStatus(
  _deptCode: string,
  reqId: string,
  newStatus: ChildRequestStatus,
  remark: string,
  _officer?: string,
): Promise<DeptRequest> {
  return mapDeptRequest(
    await api<unknown>(`/department/requests/${reqId}/status`, { method: 'PATCH', body: { status: newStatus, remark } }),
  );
}

export async function addRemark(
  _deptCode: string,
  reqId: string,
  remark: string,
  _officer: string,
  isInternal: boolean,
): Promise<DeptRequest> {
  return mapDeptRequest(
    await api<unknown>(`/department/requests/${reqId}/remarks`, { method: 'POST', body: { remark, isInternal } }),
  );
}

export async function requestClarification(
  _deptCode: string,
  reqId: string,
  question: string,
  _officer?: string,
): Promise<DeptRequest> {
  return mapDeptRequest(
    await api<unknown>(`/department/requests/${reqId}/clarifications`, { method: 'POST', body: { question } }),
  );
}

/** Assign by officer name (the UI takes a typed name); resolved against the department's officers. */
export async function assignOfficer(_deptCode: string, reqId: string, officerName: string): Promise<DeptRequest> {
  const officers = await api<{ id: number; fullName: string }[]>('/department/officers');
  const wanted = officerName.trim().toLowerCase();
  const match =
    officers.find((o) => o.fullName.toLowerCase() === wanted) ??
    officers.find((o) => o.fullName.toLowerCase().includes(wanted));
  if (!wanted || !match) {
    const names = officers.map((o) => o.fullName).join(', ') || 'none';
    throw new Error(`No officer named "${officerName}" in your department. Available: ${names}`);
  }
  await api(`/department/requests/${reqId}/assign`, { method: 'POST', body: { officerId: match.id } });
  return mapDeptRequest(await api<unknown>(`/department/requests/${reqId}`));
}

// Officer notifications

export async function fetchOfficerNotifications(_officerId?: string): Promise<OfficerNotification[]> {
  const rows = await api<unknown[]>('/notifications');
  return rows.map(mapOfficerNotification).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

export async function markOfficerNotificationRead(_officerId: string, id: string): Promise<void> {
  await api(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
}
