import type { AIAnalysisResult, ParentCase } from '../types';

const daysAgo = (n: number, h = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(h, 24, 0, 0);
  return d.toISOString();
};

/** Returns a mock AI analysis result for a given scenario ID and answers. */
export function getMockAnalysis(
  scenarioId: string,
  originalConcern: string,
): AIAnalysisResult {
  const base: Record<string, AIAnalysisResult> = {
    scholarship: {
      originalConcern,
      aiSummary:
        'Student has not received an expected scholarship payment. The concern spans both financial disbursement (Bursary) and scholarship verification (Student Welfare / Scholarship Board). An award letter may exist but payment is unconfirmed or blocked.',
      confidence: 94,
      concerns: [
        {
          id: 'c1',
          title: 'Scholarship payment not disbursed',
          description:
            'The scholarship amount for the current semester has not been credited to the student\'s account despite prior approval.',
          department: 'Bursary',
          departmentCode: 'BU',
          routingReason:
            'Bursary manages all fee and scholarship payment disbursements and can verify whether a transfer was processed or is pending.',
          icon: '💰',
          priority: 'high',
        },
        {
          id: 'c2',
          title: 'Scholarship award verification',
          description:
            'It must be confirmed whether the scholarship renewal / award was processed for this academic year before a payment can be traced.',
          department: 'Scholarship Board',
          departmentCode: 'SB',
          routingReason:
            'Scholarship Board manages award letters, renewal confirmations and nominee lists supplied to Bursary.',
          icon: '🎓',
          priority: 'medium',
        },
      ],
      missingInfo: [
        { id: 'm1', label: 'Scholarship award letter or reference number', required: true },
        { id: 'm2', label: 'Bank account number on file', required: false },
        { id: 'm3', label: 'Previous semester payment confirmation', required: false },
      ],
    },
    attendance: {
      originalConcern,
      aiSummary:
        'Student\'s attendance records show a shortfall below the minimum threshold, potentially barring them from examinations. The root cause appears to be either a system recording error or absences requiring formal excuse. Academic Affairs and the relevant department head need to review.',
      confidence: 91,
      concerns: [
        {
          id: 'c1',
          title: 'Attendance record discrepancy',
          description:
            'Portal-recorded attendance does not reflect the student\'s actual presence in lectures, possibly due to a system error or unrecorded sign-ins.',
          department: 'Academic Affairs',
          departmentCode: 'AA',
          routingReason:
            'Academic Affairs oversees attendance policy, portal records and exam eligibility, and can authorise corrections or waivers.',
          icon: '📋',
          priority: 'urgent',
        },
        {
          id: 'c2',
          title: 'Exam eligibility review',
          description:
            'If the shortage is genuine, an exemption or medical waiver may be required to restore exam eligibility.',
          department: 'Registry & Records',
          departmentCode: 'RR',
          routingReason:
            'Registry formally updates exam eligibility lists and can process approved waivers from Academic Affairs.',
          icon: '📝',
          priority: 'urgent',
        },
      ],
      missingInfo: [
        { id: 'm1', label: 'Specific course codes with low attendance', required: true },
        { id: 'm2', label: 'Medical certificate (if health reason)', required: false },
        { id: 'm3', label: 'Exam timetable or start date', required: true },
      ],
    },
    exam_results: {
      originalConcern,
      aiSummary:
        'Student\'s examination results contain an error — either the score is wrong, the result is absent, or a carry-over is incorrectly recorded. This requires the Examinations Office to verify scripts and the Registry to correct the official record.',
      confidence: 92,
      concerns: [
        {
          id: 'c1',
          title: 'Incorrect or missing examination result',
          description:
            'The result displayed on the portal does not match the student\'s expected or earned score for the affected course(s).',
          department: 'Examinations',
          departmentCode: 'EX',
          routingReason:
            'The Examinations Office holds marked scripts and original score sheets and can compare against the portal entry.',
          icon: '📝',
          priority: 'high',
        },
        {
          id: 'c2',
          title: 'Academic record correction',
          description:
            'Once the correct score is confirmed, the official academic record and transcript need to be updated.',
          department: 'Registry & Records',
          departmentCode: 'RR',
          routingReason:
            'Registry maintains the official academic record and processes corrections authorised by the Examinations Office.',
          icon: '🗂️',
          priority: 'medium',
        },
      ],
      missingInfo: [
        { id: 'm1', label: 'Course code and semester affected', required: true },
        { id: 'm2', label: 'Student\'s marked script (if returned)', required: false },
      ],
    },
    hall_ticket: {
      originalConcern,
      aiSummary:
        'The student\'s examination hall ticket has not been generated. The most likely causes are an outstanding fee balance, incomplete course registration, or a system blockage. Bursary and ICT need to investigate in parallel.',
      confidence: 89,
      concerns: [
        {
          id: 'c1',
          title: 'Outstanding fee or registration block',
          description:
            'Hall ticket generation is blocked, possibly due to an unpaid fee balance or incomplete registration on the student\'s account.',
          department: 'Bursary',
          departmentCode: 'BU',
          routingReason:
            'Bursary can verify fee clearance and lift any financial hold that is blocking the hall ticket.',
          icon: '💳',
          priority: 'urgent',
        },
        {
          id: 'c2',
          title: 'Portal system blockage',
          description:
            'The student portal may have a technical issue preventing hall ticket generation even when fees are cleared.',
          department: 'ICT & Systems',
          departmentCode: 'ICT',
          routingReason:
            'ICT manages the student portal and can diagnose and resolve system-level blockages.',
          icon: '💻',
          priority: 'high',
        },
      ],
      missingInfo: [
        { id: 'm1', label: 'Fee payment receipt or reference', required: true },
        { id: 'm2', label: 'Examination start date', required: true },
        { id: 'm3', label: 'Portal error screenshot', required: false },
      ],
    },
    hostel: {
      originalConcern,
      aiSummary:
        'Student is experiencing a hostel accommodation problem. The issue involves both the Housing & Residence office (for allocation and policy) and Facilities Maintenance (for physical repair). The problem has been ongoing and may need urgent escalation if basic welfare is affected.',
      confidence: 96,
      concerns: [
        {
          id: 'c1',
          title: 'Hostel accommodation or allocation issue',
          description:
            'The student\'s accommodation situation requires administrative review and action from the Housing office.',
          department: 'Housing & Residence',
          departmentCode: 'HR',
          routingReason:
            'Housing & Residence manages all hostel allocations, room disputes, and accommodation policies.',
          icon: '🏠',
          priority: 'high',
        },
        {
          id: 'c2',
          title: 'Physical facility repair required',
          description:
            'If the issue involves a broken fixture, water supply, or electrical fault, Facilities Maintenance needs to dispatch a repair team.',
          department: 'Facilities Maintenance',
          departmentCode: 'FM',
          routingReason:
            'Facilities Maintenance handles all campus infrastructure repairs and utility issues.',
          icon: '🔧',
          priority: 'medium',
        },
      ],
      missingInfo: [
        { id: 'm1', label: 'Hostel block and room number', required: true },
        { id: 'm2', label: 'Photo or description of damage (if physical)', required: false },
      ],
    },
    fees: {
      originalConcern,
      aiSummary:
        'Student has a fee-related concern involving either an incorrect charge, an unprocessed refund, or a payment not reflected on the account. The Bursary needs to review the account ledger and the Student Affairs office may need to assist with any waiver.',
      confidence: 93,
      concerns: [
        {
          id: 'c1',
          title: 'Fee account discrepancy or payment issue',
          description:
            'The student\'s fee account does not reflect the correct balance, either due to an incorrect charge or a missing payment.',
          department: 'Bursary',
          departmentCode: 'BU',
          routingReason:
            'Bursary maintains the student fee ledger and processes all credits, refunds and corrections.',
          icon: '💳',
          priority: 'high',
        },
      ],
      missingInfo: [
        { id: 'm1', label: 'Payment receipt or bank transaction reference', required: true },
        { id: 'm2', label: 'Amount in dispute', required: true },
        { id: 'm3', label: 'Official fee schedule for this semester', required: false },
      ],
    },
    course_registration: {
      originalConcern,
      aiSummary:
        'Student cannot complete course registration due to a portal error or prerequisite check failure. Academic Affairs needs to override the system restriction and ICT may need to fix the underlying portal rule.',
      confidence: 90,
      concerns: [
        {
          id: 'c1',
          title: 'Course registration portal block',
          description:
            'The student is unable to register for a required course due to a portal restriction that does not reflect their actual academic standing.',
          department: 'Academic Affairs',
          departmentCode: 'AA',
          routingReason:
            'Academic Affairs manages course registration rules and can authorise manual overrides for eligible students.',
          icon: '📚',
          priority: 'medium',
        },
        {
          id: 'c2',
          title: 'Portal prerequisite rule error',
          description:
            'The registration portal may have a misconfigured prerequisite rule preventing eligible students from enrolling.',
          department: 'ICT & Systems',
          departmentCode: 'ICT',
          routingReason:
            'ICT can review and correct the portal rule configuration for the specific course.',
          icon: '⚙️',
          priority: 'low',
        },
      ],
      missingInfo: [
        { id: 'm1', label: 'Course code and course title', required: true },
        { id: 'm2', label: 'Proof of prerequisite completion (transcript excerpt)', required: false },
        { id: 'm3', label: 'Registration deadline date', required: false },
      ],
    },
  };

  return base[scenarioId] ?? {
    originalConcern,
    aiSummary:
      'The concern has been reviewed and routed to the most relevant department based on the information provided.',
    confidence: 82,
    concerns: [
      {
        id: 'c1',
        title: 'General student concern',
        description: originalConcern,
        department: 'Student Affairs',
        departmentCode: 'SA',
        routingReason: 'Student Affairs handles general student concerns not covered by a specific department.',
        icon: '🎓',
        priority: 'medium',
      },
    ],
    missingInfo: [],
  };
}

/** Builds a mock ParentCase from an analysis result and routing decisions. */
export function buildParentCase(
  studentId: string,
  analysis: AIAnalysisResult,
  approvedDeptCodes: string[],
): ParentCase {
  const now = new Date().toISOString();
  const caseNumber = `PC-2025-${String(Math.floor(1000 + Math.random() * 8999)).padStart(4, '0')}`;

  const childRequests = analysis.concerns
    .filter((c) => approvedDeptCodes.includes(c.departmentCode))
    .map((concern, i) => {
      const reqNumber = `RQ-2025-${String(Math.floor(1000 + Math.random() * 8999)).padStart(4, '0')}`;
      const baseTimeline = [
        {
          id: `t-${i}-1`,
          date: now,
          actor: 'UniResolve System',
          actorRole: 'system' as const,
          action: 'Request submitted',
          detail: `Routed to ${concern.department} based on AI analysis. ${concern.routingReason}`,
        },
      ];

      // Add pre-populated timelines for demo richness based on concern index
      const extraTimeline = i === 0
        ? [
            {
              id: `t-${i}-2`,
              date: new Date(Date.now() + 5 * 60000).toISOString(),
              actor: concern.department,
              actorRole: 'officer' as const,
              action: 'Request acknowledged',
              detail: 'Request received and assigned to a case officer. Initial review will begin within 2 working days.',
            },
          ]
        : [];

      return {
        id: `cr-${Date.now()}-${i}`,
        requestNumber: reqNumber,
        parentCaseId: caseNumber,
        parentCaseNumber: caseNumber,
        department: concern.department,
        departmentCode: concern.departmentCode,
        concernTitle: concern.title,
        concernDescription: concern.description,
        status: (i === 0 ? 'ACKNOWLEDGED' : 'SUBMITTED') as import('../types').ChildRequestStatus,
        priority: concern.priority,
        assignedOfficer: i === 0 ? 'Case Officer (pending assignment)' : undefined,
        submittedAt: now,
        updatedAt: i === 0 ? new Date(Date.now() + 5 * 60000).toISOString() : now,
        timeline: [...baseTimeline, ...extraTimeline],
        clarifications: [],
        resolutionSummary: undefined,
        studentConfirmedResolution: undefined,
      };
    });

  return {
    id: caseNumber,
    caseNumber,
    studentId,
    originalConcern: analysis.originalConcern,
    aiSummary: analysis.aiSummary,
    overallStatus: 'active',
    priority: analysis.concerns[0]?.priority ?? 'medium',
    createdAt: now,
    updatedAt: now,
    childRequests,
  };
}

/** Pre-built demo parent cases with rich timelines for the demo student. */
export const DEMO_PARENT_CASES: ParentCase[] = [
  {
    id: 'PC-2025-7841',
    caseNumber: 'PC-2025-7841',
    studentId: 'u-stu-1',
    originalConcern:
      "I have not received my federal government scholarship payment this semester and my hall ticket has also not been generated because the portal says I have an outstanding balance.",
    aiSummary:
      "Student has two related issues: a missing scholarship disbursement from the Scholarship Board / Bursary, and a blocked hall ticket likely caused by the same unpaid balance. Both require coordinated action from Bursary, Scholarship Board and ICT.",
    overallStatus: 'active',
    priority: 'urgent',
    createdAt: daysAgo(5),
    updatedAt: daysAgo(1),
    childRequests: [
      {
        id: 'cr-7841-1',
        requestNumber: 'RQ-2025-4412',
        parentCaseId: 'PC-2025-7841',
        parentCaseNumber: 'PC-2025-7841',
        department: 'Bursary',
        departmentCode: 'BU',
        concernTitle: 'Scholarship payment not disbursed',
        concernDescription:
          'Federal scholarship payment for 2024/2025 first semester has not been credited despite Scholarship Board approval.',
        status: 'IN_PROGRESS',
        priority: 'urgent',
        assignedOfficer: 'Mrs. Fatima Bello',
        submittedAt: daysAgo(5),
        updatedAt: daysAgo(1),
        timeline: [
          {
            id: 't1',
            date: daysAgo(5),
            actor: 'UniResolve System',
            actorRole: 'system',
            action: 'Request submitted',
            detail: 'Routed to Bursary based on AI analysis of scholarship payment issue.',
          },
          {
            id: 't2',
            date: daysAgo(4, 9),
            actor: 'Bursary',
            actorRole: 'officer',
            action: 'Request acknowledged',
            detail: 'Request received. Assigned to Mrs. Fatima Bello for review.',
          },
          {
            id: 't3',
            date: daysAgo(3),
            actor: 'Mrs. Fatima Bello',
            actorRole: 'officer',
            action: 'Status updated to In Progress',
            detail: 'Cross-referencing scholarship nominee list from the Board. Payment batch for Q1 is under review.',
          },
          {
            id: 't4',
            date: daysAgo(2),
            actor: 'Mrs. Fatima Bello',
            actorRole: 'officer',
            action: 'Clarification requested',
            detail: 'Please provide your bank account number and bank name as registered with the Scholarship Board.',
            isQuestion: true,
            questionAnswered: true,
          },
          {
            id: 't5',
            date: daysAgo(2, 15),
            actor: 'You',
            actorRole: 'student',
            action: 'Clarification submitted',
            detail: 'First Bank, Account: 3041xxxxxx (last 6 digits redacted for display).',
          },
          {
            id: 't6',
            date: daysAgo(1),
            actor: 'Mrs. Fatima Bello',
            actorRole: 'officer',
            action: 'Update posted',
            detail: 'Bank details verified. Payment order raised and pending approval from Finance Director. Expected to clear within 48 hours.',
          },
        ],
        clarifications: [
          {
            id: 'cl1',
            question: 'Please provide your bank account number and bank name as registered with the Scholarship Board.',
            questionDate: daysAgo(2),
            answer: 'First Bank, Account: 3041xxxxxx',
            answerDate: daysAgo(2, 15),
          },
        ],
      },
      {
        id: 'cr-7841-2',
        requestNumber: 'RQ-2025-4413',
        parentCaseId: 'PC-2025-7841',
        parentCaseNumber: 'PC-2025-7841',
        department: 'Scholarship Board',
        departmentCode: 'SB',
        concernTitle: 'Scholarship award verification',
        concernDescription:
          'Scholarship Board must confirm that the renewal for 2024/2025 is on the approved list.',
        status: 'ACKNOWLEDGED',
        priority: 'high',
        assignedOfficer: 'Mr. Emeka Obi',
        submittedAt: daysAgo(5),
        updatedAt: daysAgo(3, 11),
        timeline: [
          {
            id: 't1',
            date: daysAgo(5),
            actor: 'UniResolve System',
            actorRole: 'system',
            action: 'Request submitted',
            detail: 'Routed to Scholarship Board for award verification.',
          },
          {
            id: 't2',
            date: daysAgo(3, 11),
            actor: 'Mr. Emeka Obi',
            actorRole: 'officer',
            action: 'Request acknowledged',
            detail: 'Student name located on the 2024/2025 nominee list. Liaising with Bursary to confirm disbursement status.',
          },
        ],
        clarifications: [],
      },
      {
        id: 'cr-7841-3',
        requestNumber: 'RQ-2025-4414',
        parentCaseId: 'PC-2025-7841',
        parentCaseNumber: 'PC-2025-7841',
        department: 'ICT & Systems',
        departmentCode: 'ICT',
        concernTitle: 'Hall ticket generation blocked',
        concernDescription:
          'Portal is blocking hall ticket generation due to outstanding balance flag. Issue persists even though balance should be cleared once scholarship is disbursed.',
        status: 'NEEDS_INFORMATION',
        priority: 'urgent',
        assignedOfficer: 'ICT Help Desk',
        submittedAt: daysAgo(5),
        updatedAt: daysAgo(1, 8),
        timeline: [
          {
            id: 't1',
            date: daysAgo(5),
            actor: 'UniResolve System',
            actorRole: 'system',
            action: 'Request submitted',
            detail: 'Routed to ICT & Systems for portal blockage investigation.',
          },
          {
            id: 't2',
            date: daysAgo(4),
            actor: 'ICT Help Desk',
            actorRole: 'officer',
            action: 'Request acknowledged',
            detail: 'Investigating portal rule for hall ticket blocking.',
          },
          {
            id: 't3',
            date: daysAgo(1, 8),
            actor: 'ICT Help Desk',
            actorRole: 'officer',
            action: 'Information needed',
            detail: 'Please confirm: does the portal show a specific error code when you try to generate your hall ticket? A screenshot would help.',
            isQuestion: true,
            questionAnswered: false,
          },
        ],
        clarifications: [
          {
            id: 'cl1',
            question: 'Does the portal show a specific error code when you try to generate your hall ticket? A screenshot would help.',
            questionDate: daysAgo(1, 8),
          },
        ],
      },
    ],
  },
];
