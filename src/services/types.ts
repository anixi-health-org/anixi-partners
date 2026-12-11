/** Shapes returned by apps/sponsors (camelCase envelopes). Keep in step with services/serializers.py. */

export type OrgKind = 'insurer' | 'employer';
export type OrgStatus = 'active' | 'suspended' | 'offboarded';
export type MemberRole = 'owner' | 'admin' | 'analyst' | 'care_manager' | 'occupational';
export type MemberStatus = 'invited' | 'active' | 'removed';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';
export type ProgrammeStatus = 'draft' | 'pending_activation' | 'active' | 'closed';
export type ProgrammeKind = 'chronic_care' | 'wellness' | 'mental_wellbeing' | 'screening' | 'occupational_health';
export type EnrolmentMode = 'code' | 'eligibility' | 'both';

export const PERMISSION_KEYS = [
  'viewOutcomes',
  'exportReports',
  'manageProgrammes',
  'manageEligibility',
  'manageTeam',
  'manageOrganization',
  'careManagement',
  'viewAudit',
  'viewFitness',
  'manageOccupational',
] as const;
export type PermissionKey = (typeof PERMISSION_KEYS)[number];
export type Permissions = Record<PermissionKey, boolean>;

export interface User {
  id: string;
  email: string;
  display_name: string;
  role: string;
  joinIntent: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface Organization {
  id: string;
  kind: OrgKind;
  name: string;
  legalName: string | null;
  registrationNumber: string | null;
  medicalSchemeId: string | null;
  medicalSchemeName: string | null;
  industry: string | null;
  coveredLives: number | null;
  country: string;
  province: string | null;
  city: string | null;
  billingEmail: string | null;
  website: string | null;
  status: OrgStatus;
  minCohortSize: number;
  dpaSignedAt: string | null;
  dpaVersion: string | null;
  contractStart: string | null;
  contractEnd: string | null;
  roles: MemberRole[];
  plan?: Plan;
  createdAt: string | null;
  myRole: MemberRole;
  myPermissions: Permissions;
}

export type PlanFeature = 'clinicalOutcomes' | 'trendReporting' | 'screeningDays' | 'preventionReporting';

export interface CoverageBand {
  code: string;
  name: string;
}

/** What the organisation bought. Set by Anixi; `tier` null means a phase 1 partner with every feature. */
export interface Plan {
  tier: number | null;
  tierName: string | null;
  contractedEmployees: number | null;
  band: CoverageBand | null;
  eligibleCount: number;
  eligibleBand: CoverageBand | null;
  bandExceeded: boolean;
  isPilot: boolean;
  pilotEndsOn: string | null;
  headcountCap: number | null;
  serviceEndsOn: string | null;
  daysLeft: number | null;
  running: boolean;
  features: Record<PlanFeature, boolean>;
  programmeKinds: ProgrammeKind[];
}

export interface Application {
  id: string;
  kind: OrgKind;
  organizationName: string;
  legalName: string | null;
  registrationNumber: string | null;
  medicalSchemeId: string | null;
  medicalSchemeName: string | null;
  industry: string | null;
  coveredLives: number | null;
  country: string;
  province: string | null;
  city: string | null;
  contactName: string | null;
  contactEmail: string;
  contactPhone: string | null;
  website: string | null;
  interests: string[];
  notes: string | null;
  status: ApplicationStatus;
  rejectionReason: string | null;
  reviewedAt: string | null;
  organizationId: string | null;
  createdAt: string | null;
}

export interface ApplicationInput {
  kind: OrgKind;
  organizationName: string;
  legalName?: string;
  registrationNumber?: string;
  medicalSchemeId?: string;
  industry?: string;
  coveredLives?: number | null;
  country?: string;
  province?: string;
  city?: string;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  interests?: string[];
  notes?: string;
}

export interface MedicalScheme {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  category: string;
}

export interface TeamMember {
  id: string;
  userId: string | null;
  email: string;
  displayName: string | null;
  role: MemberRole;
  status: MemberStatus;
  inviteExpiresAt: string | null;
  createdAt: string | null;
}

export interface InvitePreview {
  organizationName: string;
  kind: OrgKind;
  role: MemberRole;
  email: string;
  expiresAt: string;
}

export type PatientTier = 'none' | 'plus' | 'premium';

export interface Benefits {
  ayahPremium?: boolean;
  patientTier?: 'plus' | 'premium';
  teleconsultsPerYear?: number;
  pharmacyDelivery?: boolean;
  screeningsPerYear?: number;
  mentalHealthSessionsPerYear?: number;
  notes?: string;
}

export interface Programme {
  id: string;
  organizationId: string;
  name: string;
  kind: ProgrammeKind;
  description: string | null;
  conditions: string[];
  benefits: Benefits;
  enrolmentMode: EnrolmentMode;
  offersCareManagement: boolean;
  consentVersion: number | string | null;
  status: ProgrammeStatus;
  startsOn: string | null;
  endsOn: string | null;
  activatedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  joinCode?: string | null;
  joinLink?: string | null;
}

export interface ProgrammeInput {
  name?: string;
  kind?: ProgrammeKind;
  description?: string;
  conditions?: string[];
  benefits?: Benefits;
  enrolmentMode?: EnrolmentMode;
  offersCareManagement?: boolean;
  startsOn?: string | null;
  endsOn?: string | null;
}

export interface EligibilityRecord {
  id: string;
  programmeId: string | null;
  externalRef: string | null;
  dependantCode: string | null;
  email: string | null;
  phone: string | null;
  hasIdNumber: boolean;
  displayName: string | null;
  status: 'eligible' | 'removed';
  createdAt: string | null;
}

export interface ImportError {
  line: number;
  error: string;
}

export interface EligibilityImport {
  id: string;
  programmeId: string | null;
  fileName: string | null;
  rowCount: number;
  createdCount: number;
  updatedCount: number;
  errorCount: number;
  errors: ImportError[];
  uploadedBy: string | null;
  createdAt: string | null;
}

export interface Page<T> {
  rows: T[];
  page: number;
  pageSize: number;
  total: number;
}

/** A number that may be hidden because it describes too few people. */
export interface MetricCell {
  value: number | null;
  suppressed: boolean;
  basedOn?: number | null;
}

export interface OutcomesReport {
  organizationId: string;
  programmeId: string | null;
  programmes: { id: string; name: string; status: ProgrammeStatus }[];
  days: number;
  minCohortSize: number;
  generatedAt: string;
  cohortSuppressed: boolean;
  enrolment: Record<string, MetricCell>;
  engagement: Record<string, MetricCell> | null;
  clinical: Record<string, MetricCell> | null;
  care: Record<string, MetricCell> | null;
  /** Health-check risk, screening, referral and care-gap totals (Tier 2). Null when the plan excludes it. */
  prevention?: Record<string, MetricCell> | null;
  trend: { month: string; active: MetricCell }[];
  /** Report sections the organisation's plan does not include. */
  notInPlan?: PlanFeature[];
}

export interface Overview {
  programmes: { active: number; waitingForAnixi: number; draft: number; closed: number };
  eligibleOnLists: number;
  uptakeFromListsRate: MetricCell;
  outcomes: OutcomesReport;
}

export type CareFlag =
  | 'urgent_escalation'
  | 'blood_pressure_high'
  | 'glucose_out_of_range'
  | 'missed_medication'
  | 'open_escalation'
  | 'inactive';

export interface CareSignals {
  flags: CareFlag[];
  riskScore: number;
  adherenceRate: number | null;
  missedDoses: number;
  latestBloodPressure: { systolic: number; diastolic: number; recordedAt: string; controlled: boolean } | null;
  latestGlucose: { mmolPerL: number; recordedAt: string; inRange: boolean } | null;
  openEscalations: number;
  lastActivityAt: string | null;
}

export type OutreachChannel = 'phone' | 'sms' | 'email' | 'whatsapp' | 'in_person';
export type OutreachOutcome = 'reached' | 'no_answer' | 'declined' | 'referred' | 'other';

export interface OutreachNote {
  id: string;
  channel: OutreachChannel;
  outcome: OutreachOutcome;
  note: string | null;
  authorName: string | null;
  createdAt: string | null;
}

export interface CareMember {
  enrolmentId: string;
  displayName: string;
  programme: { id: string; name: string };
  memberNumber: string | null;
  careManagementSince: string | null;
  signals: CareSignals;
  lastOutreachAt: string | null;
}

export interface CareMemberDetail extends CareMember {
  contact: { email: string | null; phone: string | null };
  outreach: OutreachNote[];
}

export interface AuditEntry {
  id: string;
  action: string;
  actorEmail: string | null;
  actorName: string | null;
  resourceType: string;
  resourceId: string;
  createdAt: string;
}

// ── Screening days (apps/prevention) ─────────────────────────────────────────

export type ScreeningTest = 'bloodPressure' | 'glucose' | 'cholesterol' | 'bmi';
export type ScreeningStatus = 'draft' | 'published' | 'cancelled';

/** What a sponsor sees about a screening day: totals only, each suppressed under the minimum group size. */
export interface ScreeningTotals {
  invited: MetricCell;
  accepted: MetricCell;
  attended: MetricCell;
  attendedRate: MetricCell;
  followUpNeededRate: MetricCell;
}

export interface ScreeningEvent {
  id: string;
  programmeId: string;
  organizationName: string;
  name: string;
  tests: ScreeningTest[];
  testLabels: string[];
  startsAt: string;
  endsAt: string | null;
  location: string;
  practiceId: string | null;
  practiceName: string | null;
  capacity: number | null;
  status: ScreeningStatus;
  publishedAt: string | null;
  totals: ScreeningTotals;
}

/** POST body; PATCH takes the same fields, minus tests and clinic once published. */
export interface ScreeningInput {
  programmeId?: string;
  name?: string;
  location?: string;
  tests?: ScreeningTest[];
  startsAt?: string;
  endsAt?: string | null;
  capacity?: number | null;
  practiceId?: string | null;
}

/** One row of the public clinic directory (GET /api/v1/practices/public/). */
export interface PublicClinic {
  id: string;
  name: string;
  slug: string;
  city: string;
  province: string;
  bhfPracticeNumber: string;
}
