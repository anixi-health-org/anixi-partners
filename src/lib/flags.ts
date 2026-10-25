import type { CareFlag } from '../services/types';

export const CARE_FLAGS: readonly CareFlag[] = [
  'urgent_escalation',
  'blood_pressure_high',
  'glucose_out_of_range',
  'missed_medication',
  'open_escalation',
  'inactive',
];

const LABELS: Record<CareFlag, string> = {
  urgent_escalation: 'Urgent alert open',
  blood_pressure_high: 'Blood pressure high',
  glucose_out_of_range: 'Glucose out of range',
  missed_medication: 'Missing medicine doses',
  open_escalation: 'Alert open',
  inactive: 'Not active for 30 days',
};

const DESCRIPTIONS: Record<CareFlag, string> = {
  urgent_escalation: 'Their care team has an open high or critical alert.',
  blood_pressure_high: 'Their latest blood pressure reading in the last 30 days was above target.',
  glucose_out_of_range: 'Their latest glucose reading in the last 30 days was outside the target range.',
  missed_medication: 'They missed more than 1 in 5 scheduled doses in the last 30 days.',
  open_escalation: 'Their care team has an open alert.',
  inactive: 'No readings, doses or check-ins logged in the last 30 days.',
};

export type FlagTone = 'danger' | 'warning' | 'neutral';

const TONES: Record<CareFlag, FlagTone> = {
  urgent_escalation: 'danger',
  blood_pressure_high: 'warning',
  glucose_out_of_range: 'warning',
  missed_medication: 'warning',
  open_escalation: 'warning',
  inactive: 'neutral',
};

function isKnown(flag: string): flag is CareFlag {
  return (CARE_FLAGS as readonly string[]).includes(flag);
}

export function flagLabel(flag: string): string {
  if (isKnown(flag)) return LABELS[flag];
  const words = flag.replace(/_/g, ' ').trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : 'Unknown';
}

export function flagDescription(flag: string): string | null {
  return isKnown(flag) ? DESCRIPTIONS[flag] : null;
}

export function flagTone(flag: string): FlagTone {
  return isKnown(flag) ? TONES[flag] : 'neutral';
}
