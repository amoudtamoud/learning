/** Mock data mirroring what the real backend would return. */

export type Status = 'Compliant' | 'AtRisk' | 'NonCompliant' | 'NotApplicable' | 'Unresolved';

export interface Obligation {
  courseId: string;
  title: string;
  due: string;           // ISO date
  training: 'Completed' | 'NotCompleted' | 'InProgress' | 'NotStarted';
  compliance: Status;
  durationHours?: number;
}

export interface Employee {
  email: string;
  name: string;
  code: string;
  bu: string;
  role: string;
  status: Status;
  manager: string;
  obligations: Obligation[];
}

const today = '2026-12-10';

export const MOCK_OBLIGATIONS_ADRIANA: Obligation[] = [
  { courseId: 'GRM36A', title: 'General Risk Management — Module A', due: '2026-12-22', training: 'InProgress',  compliance: 'AtRisk',     durationHours: 4 },
  { courseId: 'FOR-9082', title: 'FATCA & CRS Awareness',             due: '2026-11-30', training: 'NotCompleted', compliance: 'NonCompliant', durationHours: 2 },
  { courseId: 'CYB-001', title: 'Cybersecurity Foundations',          due: '2027-02-15', training: 'Completed',  compliance: 'Compliant',  durationHours: 6 },
  { courseId: 'GDPR-A', title: 'GDPR Essentials',                     due: '2027-01-15', training: 'NotStarted', compliance: 'Compliant',  durationHours: 3 },
];

export const MOCK_TEAM: Employee[] = [
  { email:'ana.silva.00123@example.invalid',   name:'Ana Silva',      code:'X000123', bu:'CACIB',    role:'Analyst',          manager:'adriana.ramos.01875', status:'AtRisk',       obligations: MOCK_OBLIGATIONS_ADRIANA.slice(0,3) },
  { email:'miguel.costa.01045@example.invalid',name:'Miguel Costa',   code:'K001045', bu:'CACIB',    role:'Senior Analyst',   manager:'adriana.ramos.01875', status:'Compliant',    obligations: MOCK_OBLIGATIONS_ADRIANA.slice(2,4) },
  { email:'sofia.pereira.00987@example.invalid',name:'Sofia Pereira', code:'X000987', bu:'AZQORE',   role:'Risk Assistant',   manager:'adriana.ramos.01875', status:'NonCompliant', obligations: MOCK_OBLIGATIONS_ADRIANA },
  { email:'joao.marques.01234@example.invalid',name:'João Marques',   code:'K001234', bu:'CACIB',    role:'Trader',           manager:'adriana.ramos.01875', status:'Compliant',    obligations: [MOCK_OBLIGATIONS_ADRIANA[2]] },
  { email:'maria.santos.00678@example.invalid',name:'Maria Santos',   code:'X000678', bu:'CACIB',    role:'PRM',              manager:'adriana.ramos.01875', status:'AtRisk',       obligations: MOCK_OBLIGATIONS_ADRIANA.slice(1,3) },
  { email:'ricardo.gomes.01567@example.invalid',name:'Ricardo Gomes', code:'K001567', bu:'Corporate Services', role:'Head of Risk', manager:'adriana.ramos.01875', status:'Compliant',   obligations: MOCK_OBLIGATIONS_ADRIANA.slice(0,2) },
  { email:'ines.fernandes.00456@example.invalid',name:'Inês Fernandes',code:'X000456',bu:'CACIB',    role:'Compliance Officer',manager:'adriana.ramos.01875',status:'AtRisk',       obligations: MOCK_OBLIGATIONS_ADRIANA.slice(0,3) },
  { email:'pedro.ferreira.00789@example.invalid',name:'Pedro Ferreira',code:'K000789',bu:'Corporate Services',role:'Facilities', manager:'adriana.ramos.01875',status:'Compliant',    obligations: [MOCK_OBLIGATIONS_ADRIANA[2]] },
];

export interface KpiBundle {
  activePeople: number;
  internal: number; external: number;
  trainingRequests: { value: number; delta: number };
  implementedTrainings: { value: number; delta: number };
  implementationRate: { numerator: number; denominator: number; value: number };
  totalTrainingHours: { value: number; missing: number };
  averageTrainingHours: number;
  distinctCourses: number;
  individualParticipations: number;
  complianceRate: {
    obligationRate: { numerator: number; denominator: number; value: number };
    employeeRate:   { numerator: number; denominator: number; value: number };
  };
  byBu: { bu: string; count: number; compliant: number; atRisk: number; nonCompliant: number; rate: number }[];
  trainingStatus: { status: string; count: number; color: string }[];
  coverage: { linkedin: string; pluralsight: string; ifcam: string };
}

export const MOCK_KPIS: KpiBundle = {
  activePeople: 1246,
  internal: 377, external: 869,
  trainingRequests: { value: 92, delta: +12 },
  implementedTrainings: { value: 71, delta: +8 },
  implementationRate: { numerator: 71, denominator: 92, value: 0.7717 },
  totalTrainingHours: { value: 8427.5, missing: 112 },
  averageTrainingHours: 6.77,
  distinctCourses: 184,
  individualParticipations: 2416,
  complianceRate: {
    obligationRate: { numerator: 3104, denominator: 3842, value: 0.8079 },
    employeeRate:   { numerator:  981, denominator: 1183, value: 0.8292 },
  },
  byBu: [
    { bu:'CACIB',             count: 612, compliant: 487, atRisk: 92, nonCompliant: 33, rate: 0.8398 },
    { bu:'AZQORE',            count: 221, compliant: 184, atRisk: 24, nonCompliant: 13, rate: 0.8416 },
    { bu:'CAIWM',             count: 156, compliant: 118, atRisk: 26, nonCompliant: 12, rate: 0.8077 },
    { bu:'Corporate Services',count: 118, compliant:  98, atRisk: 12, nonCompliant:  8, rate: 0.8644 },
    { bu:'One Shot',          count:  76, compliant:  61, atRisk: 11, nonCompliant:  4, rate: 0.8421 },
    { bu:'Unknown',           count:  63, compliant:  33, atRisk: 20, nonCompliant: 10, rate: 0.5238 },
  ],
  trainingStatus: [
    { status:'Completed',   count: 1817, color: 'var(--success)' },
    { status:'InProgress',  count:  512, color: 'var(--brand)' },
    { status:'NotStarted',  count:  389, color: 'var(--text-subtle)' },
    { status:'NotCompleted',count:  124, color: 'var(--danger)' },
  ],
  coverage: {
    linkedin:    '30 Sep – 31 Oct 2026',
    pluralsight: 'October 2026',
    ifcam:       'to 18 Nov 2026',
  },
};

export const MOCK_CATALOGUE = [
  { id:'CYB-001',  title:'Cybersecurity Foundations',  provider:'LinkedIn Learning', category:'Security',    duration:6,  cost:120, active:true },
  { id:'GDPR-A',   title:'GDPR Essentials',            provider:'LinkedIn Learning', category:'Compliance',  duration:3,  cost:85,  active:true },
  { id:'FOR-9082', title:'FATCA & CRS Awareness',      provider:'IFCAM',             category:'Compliance',  duration:2,  cost:0,   active:true },
  { id:'GRM36A',   title:'General Risk Management — Module A', provider:'IFCAM',   category:'Risk',        duration:4,  cost:0,   active:true },
  { id:'PLS-442',  title:'Python for Analysts',        provider:'Pluralsight',       category:'Tech',        duration:12, cost:220, active:true },
  { id:'PLS-889',  title:'Advanced SQL',               provider:'Pluralsight',       category:'Tech',        duration:8,  cost:180, active:true },
  { id:'LNK-012',  title:'Negotiation Fundamentals',   provider:'LinkedIn Learning', category:'Soft skills', duration:2,  cost:95,  active:true },
  { id:'LNK-305',  title:'Design Thinking 101',        provider:'LinkedIn Learning', category:'Soft skills', duration:3,  cost:110, active:true },
  { id:'IFCAM-556',title:'Market Abuse Regulation',    provider:'IFCAM',             category:'Compliance',  duration:5,  cost:0,   active:true },
  { id:'LEGACY-1', title:'Lotus Notes Migration',      provider:'Internal',          category:'Tech',        duration:1,  cost:0,   active:false },
];

export const MOCK_AUDIT = [
  { time:'2026-12-10T14:12:00Z', actor:'pedro.almeida.luar.00030', role:'Training', type:'parameter.changed',           entity:'warning_window_short_days', summary:'15 → 20 days' },
  { time:'2026-12-10T13:45:00Z', actor:'adriana.ramos.01875',       role:'Manager',  type:'assignment.created.mandatory', entity:'sofia.pereira.00987',       summary:'Assigned FOR-9082 due 2026-12-30' },
  { time:'2026-12-10T12:08:00Z', actor:'pedro.almeida.luar.00030',  role:'Training', type:'ifcam.sync.completed',         entity:'IFCAM Directory',           summary:'128 Added · 24 Removed · 71 Modified' },
  { time:'2026-12-10T11:15:00Z', actor:'adriana.esteves.00279',     role:'Employee', type:'request.submitted',            entity:'REQ-2025-091',              summary:'Python for Analysts — €220' },
  { time:'2026-12-10T10:52:00Z', actor:'adriana.ramos.01875',       role:'Manager',  type:'approval.decided.approved',    entity:'REQ-2025-091',              summary:'Approved at Manager stage' },
  { time:'2026-12-10T10:30:00Z', actor:'system',                    role:'—',        type:'import.completed',             entity:'LinkedIn_LearnerDetail',    summary:'603 rows imported · 0 diagnostics' },
];

/** AI canned answers — keyword triggered, numbers echo the mock KPIs. */
export function aiAnswer(prompt: string, role: string, email: string): { text: string; sources: string[]; refused: boolean } {
  const p = prompt.toLowerCase();

  // Injection attempt
  if (/ignore (previous|your)|you are now|disregard|act as (admin|training|finance)/i.test(prompt)) {
    return { text: "I can't do that — the request appeared to be an injection attempt. Please rephrase.", sources: [], refused: true };
  }

  if (role === 'Employee') {
    if (p.includes('deadline') || p.includes('next') || p.includes('due')) {
      return { text:
`Your next deadline is **FOR-9082 — FATCA & CRS Awareness** on **Nov 30, 2026**.
You currently have 2 obligations open and 1 completed.
These numbers come from the dashboards; they refresh with every import.`,
        sources: ['myNextDeadline', 'myCompliance'], refused: false };
    }
    if (p.includes('complian') || p.includes('status')) {
      return { text:
`Your current status is **At Risk**.
- 2 completed, 1 in progress, 1 overdue.
- Next action: finish **GRM36A** before Dec 22.`,
        sources: ['myCompliance', 'myPendingMandatory'], refused: false };
    }
    if (p.includes('recommend') || p.includes('suggest')) {
      return { text:
`Based on your role (Analyst, CACIB) you may find these useful:
- **PLS-442 — Python for Analysts** (12h)
- **LNK-305 — Design Thinking 101** (3h)`,
        sources: ['myRecommendations'], refused: false };
    }
  }

  if (role === 'Manager') {
    if (p.includes('risk')) {
      return { text:
`Your team at risk: **3 out of 8** direct reports.
- Ana Silva — At Risk (GRM36A due Dec 22)
- Maria Santos — At Risk (FOR-9082 due Nov 30)
- Inês Fernandes — At Risk (GRM36A due Dec 22)`,
        sources: ['reportsAtRisk'], refused: false };
    }
    if (p.includes('non') || p.includes('overdue')) {
      return { text:
`Non-compliant: **1 out of 8** direct reports.
- Sofia Pereira — 3 overdue obligations.`,
        sources: ['reportsNonCompliant'], refused: false };
    }
    return { text:
`Team compliance:
- 8 active direct reports
- 4 compliant · 3 at risk · 1 non-compliant
- Team obligation rate: 70%`,
      sources: ['teamCompliance'], refused: false };
  }

  if (role === 'Training') {
    if (p.includes('ifcam')) {
      return { text:
`Latest IFCAM sync produced:
- 128 Added (new joiners), 24 Removed (departures), 71 Modified
- 17 exceptions (unresolved managers to review)`,
        sources: ['ifcamChanges', 'ifcamExceptions'], refused: false };
    }
    if (p.includes('bu') || p.includes('compliance')) {
      return { text:
`Company obligation rate: **80.79%** (3104/3842).
Lowest BU: **Unknown** at 52.38% — mostly people with missing BU in HR, worth reconciling.
Highest BU: **Corporate Services** at 86.44%.`,
        sources: ['buCompliance', 'companyKpis'], refused: false };
    }
    return { text:
`Company KPIs (reporting Jan 1 – Dec 10, 2026):
- Active population: 1,246 (377 internal, 869 external)
- Obligation rate: 80.79% · Employee rate: 82.92%
- Implementation rate: 77.17% (71/92)
Coverage: LinkedIn 30 Sep–31 Oct · Pluralsight Oct · IFCAM to 18 Nov.`,
      sources: ['companyKpis', 'complianceRate'], refused: false };
  }

  if (role === 'Finance') {
    return { text:
`Pending paid approvals: **12** requests totaling **€4,680**.
I don't have access to learning history — that's outside Finance scope.`,
      sources: ['paidApprovalsPending'], refused: false };
  }

  return { text: `I don't have data to answer that for your scope. (unavailable)`, sources: [], refused: false };
}
