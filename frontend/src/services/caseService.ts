import type { Case, CaseStatus, User } from '../types';
import { api, apiOrNull } from './api';
import { mapCase } from './mappers';

export interface CreateCaseInput {
  description: string;
  hasAttachment: boolean;
}

/**
 * Quick-submit path: the AI analyses the free-text concern and every department it
 * suggests receives a request. (The guided flow under /new-concern-ai lets the student
 * review and approve each department first.)
 */
export async function createCase(_student: User, input: CreateCaseInput): Promise<Case> {
  const analysis = await api<{ concerns: { departmentCode: string }[] }>('/ai/analyze', {
    method: 'POST',
    body: { scenarioId: 'general', answers: {}, originalConcern: input.description },
  });
  const codes = [...new Set(analysis.concerns.map((c) => c.departmentCode))];
  const raw = await api<unknown>('/cases', {
    method: 'POST',
    body: {
      analysis,
      approvedDeptCodes: codes,
      consents: Object.fromEntries(codes.map((c) => [c, true])),
    },
  });
  return mapCase(raw);
}

export async function fetchCases(_student?: User): Promise<Case[]> {
  const rows = await api<unknown[]>('/cases');
  return rows.map(mapCase).sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

export async function fetchCase(reference: string, _student?: User): Promise<Case | null> {
  const raw = await apiOrNull<unknown>(`/cases/${encodeURIComponent(reference)}`);
  return raw ? mapCase(raw) : null;
}

export interface CaseFilters {
  query?: string;
  status?: CaseStatus | 'all';
  from?: string; // yyyy-mm-dd
  to?: string;
}

export async function fetchFilteredCases(student: User, f: CaseFilters): Promise<Case[]> {
  let list = await fetchCases(student);
  if (f.query) {
    const q = f.query.toLowerCase();
    list = list.filter(
      (c) => c.reference.toLowerCase().includes(q) || c.summary.toLowerCase().includes(q) || c.category.toLowerCase().includes(q),
    );
  }
  if (f.status && f.status !== 'all') list = list.filter((c) => c.status === f.status);
  if (f.from) list = list.filter((c) => c.createdAt >= new Date(f.from!).toISOString());
  if (f.to) {
    const end = new Date(f.to);
    end.setHours(23, 59, 59);
    list = list.filter((c) => c.createdAt <= end.toISOString());
  }
  return list;
}
