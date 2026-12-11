import type { Benefits, EnrolmentMode, OrgKind, Programme, ProgrammeInput, ProgrammeKind } from '../services/types';

export interface ProgrammeFormState {
  name: string;
  kind: ProgrammeKind;
  description: string;
  conditions: string[];
  patientTier: 'none' | 'plus' | 'premium';
  ayahPremium: boolean;
  pharmacyDelivery: boolean;
  teleconsultsPerYear: string;
  screeningsPerYear: string;
  mentalHealthSessionsPerYear: string;
  benefitNotes: string;
  enrolmentMode: EnrolmentMode;
  offersCareManagement: boolean;
  startsOn: string;
  endsOn: string;
}

export const COUNT_BENEFITS = ['teleconsultsPerYear', 'screeningsPerYear', 'mentalHealthSessionsPerYear'] as const;

export function emptyProgrammeForm(): ProgrammeFormState {
  return {
    name: '',
    kind: 'chronic_care',
    description: '',
    conditions: [],
    patientTier: 'none',
    ayahPremium: false,
    pharmacyDelivery: false,
    teleconsultsPerYear: '',
    screeningsPerYear: '',
    mentalHealthSessionsPerYear: '',
    benefitNotes: '',
    enrolmentMode: 'both',
    offersCareManagement: false,
    startsOn: '',
    endsOn: '',
  };
}

const asText = (value: number | undefined) => (typeof value === 'number' ? String(value) : '');

export function programmeToForm(programme: Programme): ProgrammeFormState {
  const b = programme.benefits ?? {};
  return {
    name: programme.name,
    kind: programme.kind,
    description: programme.description ?? '',
    conditions: [...programme.conditions],
    patientTier: b.patientTier === 'plus' ? 'plus' : b.patientTier === 'premium' || b.ayahPremium ? 'premium' : 'none',
    ayahPremium: Boolean(b.ayahPremium) || b.patientTier === 'premium',
    pharmacyDelivery: Boolean(b.pharmacyDelivery),
    teleconsultsPerYear: asText(b.teleconsultsPerYear),
    screeningsPerYear: asText(b.screeningsPerYear),
    mentalHealthSessionsPerYear: asText(b.mentalHealthSessionsPerYear),
    benefitNotes: b.notes ?? '',
    enrolmentMode: programme.enrolmentMode,
    offersCareManagement: programme.offersCareManagement,
    startsOn: programme.startsOn ?? '',
    endsOn: programme.endsOn ?? '',
  };
}

/** Client-side checks that match the API, so people see problems before sending. */
export function validateProgrammeForm(form: ProgrammeFormState): string | null {
  if (!form.name.trim()) return 'Give the programme a name.';
  for (const key of COUNT_BENEFITS) {
    const raw = form[key].trim();
    if (!raw) continue;
    const value = Number(raw);
    if (!Number.isInteger(value) || value < 0 || value > 365) return 'Yearly numbers must be whole numbers from 0 to 365.';
  }
  if (form.startsOn && form.endsOn && form.endsOn < form.startsOn) return 'The end date is before the start date.';
  return null;
}

export function formToBenefits(form: ProgrammeFormState): Benefits {
  const benefits: Benefits = {};
  // Unticked boxes are left out, so an empty form really is "nothing covered yet".
  if (form.patientTier === 'plus') benefits.patientTier = 'plus';
  if (form.patientTier === 'premium' || form.ayahPremium) {
    benefits.patientTier = 'premium';
    benefits.ayahPremium = true;
  }
  if (form.pharmacyDelivery) benefits.pharmacyDelivery = true;
  for (const key of COUNT_BENEFITS) {
    const raw = form[key].trim();
    if (raw) benefits[key] = Number(raw);
  }
  if (form.benefitNotes.trim()) benefits.notes = form.benefitNotes.trim();
  return benefits;
}

export function formToPayload(form: ProgrammeFormState, orgKind: OrgKind, status: Programme['status'] | null): ProgrammeInput {
  if (status === 'active') {
    // Patients agreed to these terms: only the wording and end date may change.
    return { description: form.description.trim(), endsOn: form.endsOn || null };
  }
  return {
    name: form.name.trim(),
    kind: form.kind,
    description: form.description.trim(),
    conditions: form.conditions,
    benefits: formToBenefits(form),
    enrolmentMode: form.enrolmentMode,
    offersCareManagement: orgKind === 'insurer' ? form.offersCareManagement : false,
    startsOn: form.startsOn || null,
    endsOn: form.endsOn || null,
  };
}

export function benefitLines(benefits: Benefits): string[] {
  const lines: string[] = [];
  if (benefits.patientTier === 'plus') lines.push('Ayah Plus, the AI health companion');
  if (benefits.patientTier === 'premium' || benefits.ayahPremium) lines.push('Ayah Premium, the AI health companion');
  if (typeof benefits.teleconsultsPerYear === 'number') lines.push(`${benefits.teleconsultsPerYear} teleconsults a year`);
  if (benefits.pharmacyDelivery) lines.push('Pharmacy delivery');
  if (typeof benefits.screeningsPerYear === 'number') lines.push(`${benefits.screeningsPerYear} screenings a year`);
  if (typeof benefits.mentalHealthSessionsPerYear === 'number')
    lines.push(`${benefits.mentalHealthSessionsPerYear} mental health sessions a year`);
  if (benefits.notes) lines.push(benefits.notes);
  return lines;
}
