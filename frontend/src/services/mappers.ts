/**
 * Maps backend (FastAPI) JSON onto the TypeScript contracts in ../types.
 * The backend already uses camelCase; what differs is enum casing and a few
 * status vocabularies, so everything is normalised here in one place.
 */
import type {
  Case,
  CasePriority,
  CaseStatus,
  CaseDepartment,
  ChildRequest,
  ChildRequestStatus,
  ChildRequestUpdate,
  ClarificationResponse,
  DeptRequest,
  Notification,
  OfficerNotification,
  ParentCase,
} from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Api = any;

const INTERNAL_PREFIX = '[INTERNAL] ';
const ANSWER_PREFIX = 'Student clarification answer: ';

export const titleCase = (s: string): string =>
  s.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export function mapPriority(p: unknown): CasePriority {
  const v = String(p ?? '').toLowerCase();
  return v === 'low' || v === 'medium' || v === 'high' || v === 'urgent' ? v : 'medium';
}

type Viewer = 'student' | 'officer';

function mapTimeline(items: Api[] | undefined, viewer: Viewer): ChildRequestUpdate[] {
  return (items ?? []).map((t) => {
    const role: string = t.actorRole ?? 'system';
    const actorRole: ChildRequestUpdate['actorRole'] =
      role === 'student' ? 'student' : role === 'officer' ? 'officer' : 'system';
    let detail: string | undefined = t.detail ?? undefined;
    let action = t.action && t.action !== 'UPDATE' ? titleCase(String(t.action)) : 'Update';
    if (detail?.startsWith(INTERNAL_PREFIX)) {
      detail = detail.slice(INTERNAL_PREFIX.length);
      action = 'Internal note added';
    } else if (detail?.startsWith(ANSWER_PREFIX)) {
      detail = detail.slice(ANSWER_PREFIX.length);
      action = 'Clarification submitted';
    } else if (t.action === 'UPDATE') {
      action = actorRole === 'officer' ? 'Department remark added' : 'Update';
    } else if (t.isQuestion) {
      action = 'Clarification requested from student';
    }
    return {
      id: String(t.id),
      date: t.date,
      actor: actorRole === 'student' && viewer === 'student' ? 'You' : t.actor ?? 'UniResolve System',
      actorRole,
      action,
      detail,
      isQuestion: !!t.isQuestion,
      questionAnswered: t.questionAnswered ?? undefined,
    };
  });
}

function mapClarifications(items: Api[] | undefined): ClarificationResponse[] {
  return (items ?? []).map((c) => ({
    id: String(c.id),
    question: c.question,
    questionDate: c.questionDate,
    answer: c.answer ?? undefined,
    answerDate: c.answerDate ?? undefined,
    hasAttachment: !!c.hasAttachment,
  }));
}

export function mapChildRequest(r: Api, viewer: Viewer = 'student'): ChildRequest {
  return {
    id: String(r.id),
    requestNumber: r.requestNumber,
    parentCaseId: String(r.parentCaseId),
    parentCaseNumber: r.parentCaseNumber ?? '',
    department: r.department ?? '',
    departmentCode: r.departmentCode ?? '',
    concernTitle: r.concernTitle ?? '',
    concernDescription: r.concernDescription ?? '',
    status: r.status as ChildRequestStatus,
    priority: mapPriority(r.priority),
    assignedOfficer: r.assignedOfficer ?? undefined,
    submittedAt: r.submittedAt,
    updatedAt: r.updatedAt ?? r.submittedAt,
    timeline: mapTimeline(r.timeline, viewer),
    clarifications: mapClarifications(r.clarifications),
    resolutionSummary: r.resolutionSummary ?? undefined,
    studentConfirmedResolution: r.studentConfirmedResolution ?? undefined,
  };
}

const PARENT_STATUS: Record<string, ParentCase['overallStatus']> = {
  SUBMITTED: 'active',
  UNDER_REVIEW: 'active',
  ACTION_REQUIRED: 'active',
  PARTIALLY_RESOLVED: 'partially_resolved',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
};

export function mapParentCase(pc: Api): ParentCase {
  return {
    id: String(pc.id),
    caseNumber: pc.caseNumber,
    studentId: String(pc.studentId),
    originalConcern: pc.originalConcern,
    aiSummary: pc.aiSummary ?? pc.originalConcern,
    overallStatus: PARENT_STATUS[String(pc.overallStatus).toUpperCase()] ?? 'active',
    priority: mapPriority(pc.priority),
    createdAt: pc.createdAt,
    updatedAt: pc.updatedAt ?? pc.createdAt,
    childRequests: (pc.childRequests ?? []).map((r: Api) => mapChildRequest(r, 'student')),
  };
}

/* ---- Phase 1 "Case" view, derived from the same parent case ---- */

const DEPT_STATUS: Record<string, CaseDepartment['status']> = {
  SUBMITTED: 'pending',
  ACKNOWLEDGED: 'pending',
  IN_PROGRESS: 'in_progress',
  NEEDS_INFORMATION: 'action_required',
  RESOLVED: 'responded',
  CLOSED: 'closed',
  REJECTED: 'closed',
};

export function mapCase(pc: Api): Case {
  const parent = mapParentCase(pc);
  const raw = String(pc.overallStatus).toUpperCase();
  const status: CaseStatus =
    raw === 'CLOSED' ? 'closed'
    : raw === 'RESOLVED' ? 'resolved'
    : raw === 'SUBMITTED' ? 'submitted'
    : raw === 'UNDER_REVIEW' ? 'in_review'
    : 'in_progress';
  const summary = parent.aiSummary.length > 140 ? parent.aiSummary.slice(0, 137).trimEnd() + '...' : parent.aiSummary;
  return {
    id: parent.id,
    reference: parent.caseNumber,
    studentId: parent.studentId,
    summary,
    category: parent.childRequests[0]?.department ?? 'General',
    status,
    priority: parent.priority,
    createdAt: parent.createdAt,
    updatedAt: parent.updatedAt,
    hasAttachment: false,
    departments: parent.childRequests.map((r) => ({
      name: r.department,
      code: r.departmentCode,
      status: DEPT_STATUS[r.status] ?? 'pending',
      note: r.concernTitle,
    })),
    updates: parent.childRequests
      .flatMap((r) => r.timeline.map((t) => ({ date: t.date, actor: t.actor, action: `${t.action} (${r.department})`, detail: t.detail })))
      .sort((a, b) => +new Date(a.date) - +new Date(b.date)),
  };
}

/* ---- Officer view ---- */

export function mapDeptRequest(r: Api): DeptRequest {
  const base = mapChildRequest(r, 'officer');
  return {
    id: base.id,
    requestNumber: base.requestNumber,
    parentCaseNumber: r.parentCaseNumber ?? base.parentCaseNumber,
    studentName: r.studentName ?? 'Student',
    studentId: r.studentId ?? '',
    concernTitle: base.concernTitle,
    concernSummary: r.concernSummary ?? base.concernDescription,
    approvedInfo: (r.approvedInfo ?? []).map((i: Api) => ({ label: String(i.label), value: String(i.value) })),
    hasAttachment: !!r.hasAttachment,
    status: base.status,
    priority: base.priority,
    assignedOfficer: base.assignedOfficer,
    submittedAt: base.submittedAt,
    updatedAt: base.updatedAt,
    targetDate: r.targetDate ?? base.submittedAt,
    timeline: base.timeline,
    clarifications: base.clarifications,
    resolutionSummary: base.resolutionSummary,
    internalNote: r.internalNote ?? undefined,
    departmentCode: base.departmentCode,
  };
}

/* ---- Notifications ---- */

const STUDENT_CATEGORIES = ['case', 'status', 'system', 'action'] as const;
const OFFICER_CATEGORIES = ['new_request', 'clarification_reply', 'reminder', 'overdue', 'assignment'] as const;

export function mapNotification(n: Api): Notification {
  const category = (STUDENT_CATEGORIES as readonly string[]).includes(n.category) ? n.category : 'system';
  return {
    id: String(n.id),
    userId: String(n.userId),
    title: n.title,
    body: n.body,
    category,
    caseReference: n.caseReference ?? undefined,
    read: !!n.read,
    createdAt: n.createdAt,
  };
}

export function mapOfficerNotification(n: Api): OfficerNotification {
  const category = (OFFICER_CATEGORIES as readonly string[]).includes(n.category) ? n.category : 'reminder';
  const match = /REQ-[\w-]+/.exec(`${n.body ?? ''}`);
  return {
    id: String(n.id),
    officerId: String(n.userId),
    title: n.title,
    body: n.body,
    category,
    requestNumber: match?.[0],
    read: !!n.read,
    createdAt: n.createdAt,
  };
}
