import type {
  ApplicationStatus,
  EnrolmentMode,
  MemberRole,
  OrgKind,
  OrgStatus,
  OutreachChannel,
  OutreachOutcome,
  ProgrammeKind,
  ProgrammeStatus,
} from '../services/types';

export const KIND_LABELS: Record<OrgKind, string> = {
  insurer: 'Insurance partner',
  employer: 'Corporate partner',
};

export const KIND_SHORT: Record<OrgKind, string> = {
  insurer: 'Insurance',
  employer: 'Corporate',
};

export const ORG_STATUS_LABELS: Record<OrgStatus, string> = {
  active: 'Active',
  suspended: 'Suspended',
  offboarded: 'Offboarded',
};

export const ROLE_LABELS: Record<MemberRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  analyst: 'Analyst',
  care_manager: 'Care manager',
  occupational: 'Occupational health',
};

export const ROLE_DESCRIPTIONS: Record<MemberRole, string> = {
  owner: 'Everything, including organisation settings and care management.',
  admin: 'Programmes, eligibility lists, team and audit log. Cannot change owners.',
  analyst: 'Overview, outcomes and report exports.',
  care_manager: 'Follows up members who chose to share with your care team.',
  occupational: 'Fitness outcomes, restrictions, and incident totals. Not the clinical chart.',
};

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'Under review',
  approved: 'Approved',
  rejected: 'Not approved',
};

export const PROGRAMME_STATUS_LABELS: Record<ProgrammeStatus, string> = {
  draft: 'Draft',
  pending_activation: 'Waiting for Anixi',
  active: 'Active',
  closed: 'Closed',
};

export const PROGRAMME_KIND_LABELS: Record<ProgrammeKind, string> = {
  chronic_care: 'Chronic care',
  wellness: 'Wellness',
  mental_wellbeing: 'Mental wellbeing',
  screening: 'Screening',
  occupational_health: 'Occupational health',
};

export const ENROLMENT_MODE_LABELS: Record<EnrolmentMode, string> = {
  code: 'Join code only',
  eligibility: 'Eligibility list only',
  both: 'Join code and eligibility list',
};

/** apps/sponsors/services/organizations.py PROGRAMME_CONDITIONS */
export const CONDITIONS: { key: string; label: string }[] = [
  { key: 'diabetes', label: 'Diabetes' },
  { key: 'hypertension', label: 'High blood pressure' },
  { key: 'hiv', label: 'HIV' },
  { key: 'asthma_copd', label: 'Asthma or COPD' },
  { key: 'heart_disease', label: 'Heart disease' },
  { key: 'kidney_disease', label: 'Kidney disease' },
  { key: 'mental_health', label: 'Mental health' },
  { key: 'weight_management', label: 'Weight management' },
  { key: 'general_wellness', label: 'General wellness' },
];

export function conditionLabel(key: string): string {
  return CONDITIONS.find((item) => item.key === key)?.label ?? key.replace(/_/g, ' ');
}

export const CHANNEL_LABELS: Record<OutreachChannel, string> = {
  phone: 'Phone call',
  sms: 'SMS',
  email: 'Email',
  whatsapp: 'WhatsApp',
  in_person: 'In person',
};

export const OUTCOME_LABELS: Record<OutreachOutcome, string> = {
  reached: 'Reached them',
  no_answer: 'No answer',
  declined: 'Declined help',
  referred: 'Referred to their doctor',
  other: 'Other',
};

export const PROVINCES = [
  'Eastern Cape',
  'Free State',
  'Gauteng',
  'KwaZulu-Natal',
  'Limpopo',
  'Mpumalanga',
  'North West',
  'Northern Cape',
  'Western Cape',
];

export const INDUSTRIES = [
  'Agriculture',
  'Construction',
  'Education',
  'Energy and utilities',
  'Financial services',
  'Government',
  'Healthcare',
  'Manufacturing',
  'Mining',
  'Retail',
  'Technology',
  'Transport and logistics',
];
