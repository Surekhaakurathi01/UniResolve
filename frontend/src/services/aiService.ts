/**
 * AI + parent-case service. Talks to the backend, which in turn calls the AI service
 * (POST /ai/analyze) and persists cases (POST/GET /cases).
 */
import type { AIAnalysisResult, ConversationAnswers, ParentCase } from '../types';
import { SCENARIOS } from '../data/scenarios';
import { api, apiOrNull } from './api';
import { mapParentCase } from './mappers';
import { readStore, writeStore } from './storage';

const DRAFT_KEY = 'ai-conversation-draft';

/** Turn the guided conversation into one plain-English message for the AI. */
function composeConcernText(scenarioId: string, answers: ConversationAnswers, opening: string): string {
  const scenario = SCENARIOS.find((s) => s.id === scenarioId);
  if (!scenario) return opening;
  const lines = [opening];
  for (const q of scenario.questions) {
    const a = answers[q.id];
    if (a === undefined || a === '' || (Array.isArray(a) && a.length === 0)) continue;
    const labelOf = (v: string) => q.options?.find((o) => o.id === v)?.label ?? v;
    const value = Array.isArray(a) ? a.map(labelOf).join(', ') : labelOf(a);
    lines.push(`${q.text} ${value}.`);
  }
  return lines.join(' ');
}

export async function analyseConversation(
  scenarioId: string,
  answers: ConversationAnswers,
  originalConcern: string,
): Promise<AIAnalysisResult> {
  return api<AIAnalysisResult>('/ai/analyze', {
    method: 'POST',
    body: {
      scenarioId,
      answers,
      originalConcern: composeConcernText(scenarioId, answers, originalConcern),
    },
  });
}

/** Information the student approved for each department: { [deptCode]: { label: value } }. */
export type SharedInfoByDept = Record<string, Record<string, string>>;

/** Create the parent case + one request per approved department. */
export async function submitRoutedCase(
  _studentId: string,
  analysis: AIAnalysisResult,
  approvedDeptCodes: string[],
  sharedInfoByDept: SharedInfoByDept = {},
): Promise<ParentCase> {
  const consents = Object.fromEntries(approvedDeptCodes.map((c) => [c.toUpperCase(), true]));
  const raw = await api<unknown>('/cases', {
    method: 'POST',
    body: {
      analysis: { ...analysis, sharedInformationByDept: sharedInfoByDept },
      approvedDeptCodes,
      consents,
    },
  });
  return mapParentCase(raw);
}

export async function fetchParentCases(_studentId?: string): Promise<ParentCase[]> {
  const rows = await api<unknown[]>('/cases');
  return rows.map(mapParentCase);
}

export async function fetchParentCase(caseNumber: string, _studentId?: string): Promise<ParentCase | null> {
  const raw = await apiOrNull<unknown>(`/cases/${encodeURIComponent(caseNumber)}`);
  return raw ? mapParentCase(raw) : null;
}

export async function submitClarification(
  caseNumber: string,
  requestId: string,
  _studentId: string,
  answer: string,
  hasAttachment: boolean,
): Promise<ParentCase> {
  const raw = await api<unknown>(
    `/cases/${encodeURIComponent(caseNumber)}/requests/${encodeURIComponent(requestId)}/clarification-answer`,
    { method: 'POST', body: { answer, hasAttachment } },
  );
  return mapParentCase(raw);
}

export async function confirmResolution(
  caseNumber: string,
  requestId: string,
  _studentId: string,
  confirmed: boolean,
): Promise<ParentCase> {
  const raw = await api<unknown>(
    `/cases/${encodeURIComponent(caseNumber)}/requests/${encodeURIComponent(requestId)}/confirm-resolution`,
    { method: 'POST', body: { confirmed } },
  );
  return mapParentCase(raw);
}

// --- Draft persistence (browser-only by design: nothing is sent until the student submits) ---

export interface ConversationDraft {
  scenarioId: string;
  answers: ConversationAnswers;
  messages: import('../types').ConversationMessage[];
  currentStep: number;
  savedAt: string;
}

export function saveDraft(draft: ConversationDraft): void {
  writeStore(DRAFT_KEY, draft);
}

export function loadDraft(): ConversationDraft | null {
  return readStore<ConversationDraft | null>(DRAFT_KEY, null);
}

export function clearDraft(): void {
  localStorage.removeItem('uniresolve:ai-conversation-draft');
}
