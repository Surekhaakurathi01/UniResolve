export type Role = 'student' | 'officer' | 'admin';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  avatarInitials: string;
  studentId?: string;
  program?: string;
  year?: string;
  phone?: string;
  emailVerified?: boolean;
  department?: string;
  departmentCode?: string;
  title?: string;
}

export type CaseStatus =
  | 'submitted'
  | 'in_review'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'closed';

export type CasePriority = 'low' | 'medium' | 'high' | 'urgent';

export interface CaseDepartment {
  name: string;
  code: string;
  status: 'pending' | 'action_required' | 'in_progress' | 'responded' | 'closed';
  note?: string;
}

export interface CaseUpdate {
  date: string;
  actor: string;
  action: string;
  detail?: string;
}

export interface Case {
  id: string;
  reference: string;
  studentId: string;
  summary: string;
  category: string;
  status: CaseStatus;
  priority: CasePriority;
  createdAt: string;
  updatedAt: string;
  departments: CaseDepartment[];
  updates: CaseUpdate[];
  hasAttachment: boolean;
  // Phase 2: link to parent case
  parentCaseId?: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  category: 'case' | 'status' | 'system' | 'action';
  caseReference?: string;
  read: boolean;
  createdAt: string;
}

export interface Session {
  user: User;
  remember: boolean;
  loginAt: string;
}

// ─── Phase 2 AI Conversation ───────────────────────────────────────────────

export type QuestionType =
  | 'text'
  | 'single_choice'
  | 'multi_choice'
  | 'date';

export interface ConversationOption {
  id: string;
  label: string;
}

export interface ConversationQuestion {
  id: string;
  text: string;
  type: QuestionType;
  options?: ConversationOption[];
  placeholder?: string;
  hint?: string;
}

export interface ConversationMessage {
  id: string;
  role: 'ai' | 'student';
  text: string;
  timestamp: string;
  questionId?: string;
}

export interface ConversationScenario {
  id: string;
  title: string;
  icon: string;
  opening: string;
  questions: ConversationQuestion[];
}

export type ConversationAnswers = Record<string, string | string[]>;

// ─── Phase 2 AI Analysis ──────────────────────────────────────────────────

export interface IdentifiedConcern {
  id: string;
  title: string;
  description: string;
  department: string;
  departmentCode: string;
  routingReason: string;
  icon: string;
  priority: CasePriority;
}

export interface MissingInformation {
  id: string;
  label: string;
  required: boolean;
}

export interface AIAnalysisResult {
  originalConcern: string;
  aiSummary: string;
  concerns: IdentifiedConcern[];
  missingInfo: MissingInformation[];
  confidence: number; // 0-100
}

// ─── Phase 2 Department Routing ───────────────────────────────────────────

export interface RoutingInfoItem {
  id: string;
  label: string;
  value: string;
  required: boolean;
  removable: boolean;
  removed?: boolean;
}

export interface DepartmentRoutingCard {
  concernId: string;
  concernTitle: string;
  department: string;
  departmentCode: string;
  routingReason: string;
  infoItems: RoutingInfoItem[];
  approved: boolean;
}

// ─── Phase 2 Parent / Child Cases ────────────────────────────────────────

export type ChildRequestStatus =
  | 'SUBMITTED'
  | 'ACKNOWLEDGED'
  | 'IN_PROGRESS'
  | 'NEEDS_INFORMATION'
  | 'RESOLVED'
  | 'REJECTED'
  | 'CLOSED';

export interface ChildRequestUpdate {
  id: string;
  date: string;
  actor: string;
  actorRole: 'student' | 'officer' | 'system';
  action: string;
  detail?: string;
  isQuestion?: boolean;
  questionAnswered?: boolean;
}

export interface ClarificationResponse {
  id: string;
  question: string;
  questionDate: string;
  answer?: string;
  answerDate?: string;
  hasAttachment?: boolean;
}

export interface ChildRequest {
  id: string;
  requestNumber: string;
  parentCaseId: string;
  parentCaseNumber: string;
  department: string;
  departmentCode: string;
  concernTitle: string;
  concernDescription: string;
  status: ChildRequestStatus;
  priority: CasePriority;
  assignedOfficer?: string;
  submittedAt: string;
  updatedAt: string;
  timeline: ChildRequestUpdate[];
  clarifications: ClarificationResponse[];
  resolutionSummary?: string;
  studentConfirmedResolution?: boolean;
}

export interface ParentCase {
  id: string;
  caseNumber: string;
  studentId: string;
  originalConcern: string;
  aiSummary: string;
  overallStatus: 'active' | 'partially_resolved' | 'resolved' | 'closed';
  priority: CasePriority;
  createdAt: string;
  updatedAt: string;
  childRequests: ChildRequest[];
}

// --- Phase 3 Department Officer --------------------------------------------

export interface DeptRequest {
  id: string;
  requestNumber: string;
  parentCaseNumber: string;
  studentName: string;
  studentId: string;
  concernTitle: string;
  concernSummary: string;
  approvedInfo: { label: string; value: string }[];
  hasAttachment: boolean;
  attachmentLabel?: string;
  status: ChildRequestStatus;
  priority: CasePriority;
  assignedOfficer?: string;
  submittedAt: string;
  updatedAt: string;
  targetDate: string;          // ISO � expected resolution date
  timeline: ChildRequestUpdate[];
  clarifications: ClarificationResponse[];
  resolutionSummary?: string;
  internalNote?: string;
  departmentCode: string;
}

// --- Phase 3 Admin --------------------------------------------------------

export interface DeptStats {
  code: string;
  name: string;
  total: number;
  submitted: number;
  acknowledged: number;
  inProgress: number;
  needsInfo: number;
  resolved: number;
  rejected: number;
  overdue: number;
  avgResolutionDays: number;
  resolutionRate: number; // 0-100
}

export interface PlatformStats {
  totalStudents: number;
  totalOfficers: number;
  totalCases: number;
  totalRequests: number;
  resolvedCases: number;
  pendingCases: number;
  overdueRequests: number;
  departments: DeptStats[];
  monthlyTrend: { month: string; cases: number; resolved: number }[];
  statusBreakdown: { status: string; count: number; color: string }[];
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: Role;
  action: string;
  entity: string;
  entityId: string;
}

export interface ManagedAccount {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  department?: string;
  status: 'active' | 'inactive' | 'suspended';
  createdAt: string;
  lastLogin?: string;
}

export interface OfficerNotification {
  id: string;
  officerId: string;
  title: string;
  body: string;
  category: 'new_request' | 'clarification_reply' | 'reminder' | 'overdue' | 'assignment';
  requestNumber?: string;
  read: boolean;
  createdAt: string;
}
