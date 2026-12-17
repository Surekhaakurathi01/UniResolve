import type { ConversationScenario } from '../types';

export const SCENARIOS: ConversationScenario[] = [
  {
    id: 'scholarship',
    title: 'Scholarship not received',
    icon: '🎓',
    opening: "I haven't received my scholarship payment this semester.",
    questions: [
      {
        id: 'scholarship_type',
        text: 'Which scholarship are you referring to?',
        type: 'single_choice',
        options: [
          { id: 'federal', label: 'Federal Government Scholarship' },
          { id: 'state', label: 'State Government Scholarship' },
          { id: 'university', label: 'University Merit Award' },
          { id: 'external', label: 'External / Corporate Scholarship' },
        ],
      },
      {
        id: 'application_date',
        text: 'When did you submit your scholarship application or renewal for this academic year?',
        type: 'date',
        hint: 'Approximate date is fine if you do not remember exactly.',
      },
      {
        id: 'award_letter',
        text: 'Have you received an official award letter or approval notification for this semester?',
        type: 'single_choice',
        options: [
          { id: 'yes', label: 'Yes, I have the award letter' },
          { id: 'no', label: 'No, I have not received any letter' },
          { id: 'prev', label: 'I received one last semester but nothing new this semester' },
        ],
      },
      {
        id: 'departments_contacted',
        text: 'Have you already contacted any department about this issue?',
        type: 'multi_choice',
        options: [
          { id: 'bursary', label: 'Bursary / Finance Office' },
          { id: 'welfare', label: 'Student Welfare Office' },
          { id: 'scholarship_board', label: 'Scholarship Board' },
          { id: 'none', label: 'None of the above' },
        ],
      },
      {
        id: 'amount_shortfall',
        text: 'Is the payment completely missing or is there a shortfall (partial payment received)?',
        type: 'single_choice',
        options: [
          { id: 'missing', label: 'No payment at all' },
          { id: 'partial', label: 'Partial payment received' },
          { id: 'blocked', label: 'Portal shows payment blocked' },
          { id: 'unsure', label: 'I am not sure' },
        ],
      },
      {
        id: 'additional_info',
        text: 'Is there anything else you would like us to know? For example, deadlines, dependent payments, or prior correspondence.',
        type: 'text',
        placeholder: 'Add any additional context here…',
        hint: 'Optional — skip if nothing to add.',
      },
    ],
  },
  {
    id: 'attendance',
    title: 'Attendance shortage',
    icon: '📋',
    opening: "My attendance has been marked below the required threshold and I may be barred from exams.",
    questions: [
      {
        id: 'course_code',
        text: 'Which course or courses are showing the attendance shortage?',
        type: 'text',
        placeholder: 'e.g. CSC 305, MTH 201',
        hint: 'Enter all course codes separated by commas.',
      },
      {
        id: 'attendance_reason',
        text: 'What is the main reason for the shortage?',
        type: 'single_choice',
        options: [
          { id: 'medical', label: 'Medical / health issues' },
          { id: 'portal_error', label: 'Portal recording error — I was present' },
          { id: 'family', label: 'Family emergency' },
          { id: 'clash', label: 'Lecture time clash with another approved activity' },
          { id: 'other', label: 'Other' },
        ],
      },
      {
        id: 'evidence',
        text: 'Do you have any supporting evidence (medical certificate, excuse letter, portal screenshots)?',
        type: 'multi_choice',
        options: [
          { id: 'medical_cert', label: 'Medical certificate' },
          { id: 'excuse_letter', label: 'Signed excuse letter from HOD / Dean' },
          { id: 'screenshot', label: 'Portal screenshot showing discrepancy' },
          { id: 'none', label: 'No evidence available yet' },
        ],
      },
      {
        id: 'exam_date',
        text: 'When is the first affected examination?',
        type: 'date',
        hint: 'This helps us flag urgency.',
      },
      {
        id: 'lecturer_contacted',
        text: 'Have you spoken to the course lecturer or the department about this?',
        type: 'single_choice',
        options: [
          { id: 'yes_resolved', label: 'Yes, and they agreed to correct it' },
          { id: 'yes_refused', label: 'Yes, but they refused or did not respond' },
          { id: 'no', label: 'Not yet' },
        ],
      },
    ],
  },
  {
    id: 'exam_results',
    title: 'Incorrect examination results',
    icon: '📝',
    opening: "My examination results are incorrect or missing from the portal.",
    questions: [
      {
        id: 'result_issue',
        text: 'What is the nature of the results issue?',
        type: 'single_choice',
        options: [
          { id: 'missing', label: 'Result is completely missing from the portal' },
          { id: 'wrong_score', label: 'Score is incorrect — different from my script' },
          { id: 'name_error', label: 'My name or matric number is wrong' },
          { id: 'grade_error', label: 'Grade is different from what the score should give' },
          { id: 'carry_over', label: 'Carry-over shows even though I passed' },
        ],
      },
      {
        id: 'course_semester',
        text: 'Which course(s) and semester are affected?',
        type: 'text',
        placeholder: 'e.g. STA 310 — 2024/2025 First Semester',
      },
      {
        id: 'scripts_returned',
        text: 'Have the marked scripts been returned to students?',
        type: 'single_choice',
        options: [
          { id: 'yes', label: 'Yes — I have my script' },
          { id: 'no', label: 'No — scripts not returned yet' },
          { id: 'partial', label: 'Returned for some courses but not all' },
        ],
      },
      {
        id: 'cgpa_impact',
        text: 'Is this error affecting your CGPA, scholarship standing, or progression to the next level?',
        type: 'multi_choice',
        options: [
          { id: 'cgpa', label: 'CGPA / GPA standing' },
          { id: 'scholarship', label: 'Scholarship continuation' },
          { id: 'progression', label: 'Academic progression / year repeat' },
          { id: 'none', label: 'No immediate impact known' },
        ],
      },
    ],
  },
  {
    id: 'hall_ticket',
    title: 'Hall ticket not generated',
    icon: '🎫',
    opening: "My examination hall ticket has not been generated and exams are approaching.",
    questions: [
      {
        id: 'fees_cleared',
        text: 'Have all required fees for this semester been fully paid and cleared?',
        type: 'single_choice',
        options: [
          { id: 'yes', label: 'Yes — payment confirmed and receipt obtained' },
          { id: 'no', label: 'No — payment pending or in progress' },
          { id: 'partial', label: 'Partial payment made' },
          { id: 'unsure', label: 'I am not sure of the status' },
        ],
      },
      {
        id: 'registration_complete',
        text: 'Have you completed course registration for this semester?',
        type: 'single_choice',
        options: [
          { id: 'yes', label: 'Yes — fully registered' },
          { id: 'partial', label: 'Partially registered' },
          { id: 'no', label: 'Not yet registered' },
        ],
      },
      {
        id: 'blockage_reason',
        text: 'Does the portal show any reason for the blockage?',
        type: 'multi_choice',
        options: [
          { id: 'fee_debt', label: 'Outstanding fee debt' },
          { id: 'carry_over', label: 'Unresolved carry-over' },
          { id: 'attendance', label: 'Attendance below threshold' },
          { id: 'no_message', label: 'No message shown — just not generated' },
        ],
      },
      {
        id: 'exam_start',
        text: 'When do your examinations begin?',
        type: 'date',
      },
    ],
  },
  {
    id: 'hostel',
    title: 'Hostel accommodation issue',
    icon: '🏠',
    opening: "I have an issue with my hostel accommodation on campus.",
    questions: [
      {
        id: 'hostel_issue_type',
        text: 'What is the nature of your accommodation issue?',
        type: 'single_choice',
        options: [
          { id: 'allocation', label: 'Allocation not given despite successful application' },
          { id: 'room_condition', label: 'Room condition — damaged facilities or infrastructure' },
          { id: 'water', label: 'Water supply problem' },
          { id: 'electricity', label: 'Electricity / power supply problem' },
          { id: 'safety', label: 'Safety or security concern' },
          { id: 'eviction', label: 'Unlawful or disputed eviction' },
          { id: 'other', label: 'Other' },
        ],
      },
      {
        id: 'hostel_block',
        text: 'Which hostel block and room number are you in (or were allocated)?',
        type: 'text',
        placeholder: 'e.g. Block C, Room 12B',
      },
      {
        id: 'duration',
        text: 'How long has this problem been going on?',
        type: 'single_choice',
        options: [
          { id: 'today', label: 'Started today' },
          { id: 'days', label: '2 – 7 days' },
          { id: 'week', label: '1 – 2 weeks' },
          { id: 'longer', label: 'More than 2 weeks' },
        ],
      },
      {
        id: 'others_affected',
        text: 'Are other students in the same block or floor affected?',
        type: 'single_choice',
        options: [
          { id: 'yes', label: 'Yes — multiple students affected' },
          { id: 'no', label: 'No — only my room' },
          { id: 'unsure', label: 'I am not sure' },
        ],
      },
      {
        id: 'porter_reported',
        text: 'Have you reported this to the hostel porter or warden?',
        type: 'single_choice',
        options: [
          { id: 'yes_resolved', label: 'Yes — they said they will fix it but haven\'t' },
          { id: 'yes_no_action', label: 'Yes — no response received' },
          { id: 'no', label: 'Not yet' },
        ],
      },
    ],
  },
  {
    id: 'fees',
    title: 'Fee-related concern',
    icon: '💳',
    opening: "I have a concern about fees, charges, or payments on my student account.",
    questions: [
      {
        id: 'fee_issue_type',
        text: 'What is the nature of your fee concern?',
        type: 'single_choice',
        options: [
          { id: 'incorrect_charge', label: 'Incorrect or unexpected charge on my account' },
          { id: 'refund_pending', label: 'Approved refund not credited' },
          { id: 'payment_not_reflected', label: 'I paid but my account still shows outstanding balance' },
          { id: 'waiver', label: 'Requesting fee waiver or extension' },
          { id: 'statement', label: 'Need official fee statement or receipt' },
        ],
      },
      {
        id: 'amount',
        text: 'What is the amount involved (approximate is fine)?',
        type: 'text',
        placeholder: 'e.g. ₦45,000',
        hint: 'Enter currency and amount.',
      },
      {
        id: 'payment_proof',
        text: 'Do you have proof of payment or the relevant transaction reference?',
        type: 'single_choice',
        options: [
          { id: 'yes', label: 'Yes — I have receipt or bank statement' },
          { id: 'partial', label: 'Partial — I have the reference number only' },
          { id: 'no', label: 'No — I cannot locate the receipt' },
        ],
      },
      {
        id: 'urgency',
        text: 'Is this blocking any other process (registration, hall ticket, transcript)?',
        type: 'multi_choice',
        options: [
          { id: 'registration', label: 'Course registration' },
          { id: 'hall_ticket', label: 'Examination hall ticket' },
          { id: 'transcript', label: 'Transcript or certificate release' },
          { id: 'scholarship', label: 'Scholarship disbursement' },
          { id: 'none', label: 'Not blocking anything immediately' },
        ],
      },
    ],
  },
  {
    id: 'course_registration',
    title: 'Course registration problem',
    icon: '📚',
    opening: "I am having difficulty registering for a course or elective this semester.",
    questions: [
      {
        id: 'registration_issue',
        text: 'What is the specific registration problem?',
        type: 'single_choice',
        options: [
          { id: 'portal_error', label: 'Portal shows an error when I try to register' },
          { id: 'prerequisite', label: 'Prerequisite check failing even though I have passed the course' },
          { id: 'course_full', label: 'Course shows as full but I need it for my program' },
          { id: 'missing', label: 'Required course is not listed in my available options' },
          { id: 'clash', label: 'Time clash with another compulsory course' },
        ],
      },
      {
        id: 'course_details',
        text: 'What is the course code and title you are trying to register?',
        type: 'text',
        placeholder: 'e.g. STA 310 — Statistical Inference',
      },
      {
        id: 'advisor_consulted',
        text: 'Have you consulted your academic advisor or the course lecturer?',
        type: 'single_choice',
        options: [
          { id: 'yes_approved', label: 'Yes — they approved it but portal still blocks me' },
          { id: 'yes_pending', label: 'Yes — waiting for their response' },
          { id: 'no', label: 'Not yet' },
        ],
      },
      {
        id: 'deadline',
        text: 'Is there a registration deadline you are concerned about?',
        type: 'date',
        hint: 'If no specific deadline, choose the last day of the add/drop period.',
      },
    ],
  },
];

export function findScenario(id: string): ConversationScenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}
