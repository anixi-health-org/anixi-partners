import type {
  ProgrammeStatus,
  PublicClinic,
  ScreeningEvent,
  ScreeningInput,
  ScreeningStatus,
  ScreeningTest,
} from '../services/types';

/** Mirrors TESTS in apps/prevention/services/screenings.py, in the same order. */
export const SCREENING_TESTS: readonly { key: ScreeningTest; label: string }[] = [
  { key: 'bloodPressure', label: 'Blood pressure' },
  { key: 'glucose', label: 'Blood sugar' },
  { key: 'cholesterol', label: 'Cholesterol' },
  { key: 'bmi', label: 'Weight and BMI' },
];

export const SCREENING_STATUS_LABELS: Record<ScreeningStatus, string> = {
  draft: 'Draft',
  published: 'Invitations sent',
  cancelled: 'Cancelled',
};

/** Screening times are entered and shown in South African time (UTC+2 all year, no daylight saving). */
const SA_OFFSET = '+02:00';
const SA_ZONE = 'Africa/Johannesburg';

export interface ScreeningFormState {
  name: string;
  location: string;
  tests: ScreeningTest[];
  /** `datetime-local` values (YYYY-MM-DDTHH:mm) in South African time. */
  startsAt: string;
  endsAt: string;
  capacity: string;
  practiceId: string;
  practiceName: string;
}

export function emptyScreeningForm(): ScreeningFormState {
  return { name: '', location: '', tests: [], startsAt: '', endsAt: '', capacity: '', practiceId: '', practiceName: '' };
}

/** ISO instant -> `datetime-local` value in South African time. Empty when there is no valid value. */
export function isoToLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SA_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

/** `datetime-local` value in South African time -> ISO string with the offset. Null when empty or malformed. */
export function localInputToIso(value: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})$/.exec(value.trim());
  if (!match) return null;
  const iso = `${match[1]}T${match[2]}:00${SA_OFFSET}`;
  return Number.isNaN(new Date(iso).getTime()) ? null : iso;
}

export function screeningToForm(event: ScreeningEvent): ScreeningFormState {
  return {
    name: event.name,
    location: event.location,
    tests: [...event.tests],
    startsAt: isoToLocalInput(event.startsAt),
    endsAt: isoToLocalInput(event.endsAt),
    capacity: typeof event.capacity === 'number' ? String(event.capacity) : '',
    practiceId: event.practiceId ?? '',
    practiceName: event.practiceName ?? '',
  };
}

export function toggleTest(tests: readonly ScreeningTest[], test: ScreeningTest): ScreeningTest[] {
  const next = tests.includes(test) ? tests.filter((t) => t !== test) : [...tests, test];
  // Keep the directory order so the payload is stable.
  return SCREENING_TESTS.map((t) => t.key).filter((key) => next.includes(key));
}

/** Client-side checks that match the API, so people see problems before sending. */
export function validateScreeningForm(form: ScreeningFormState): string | null {
  if (!form.name.trim()) return 'Give the screening day a name.';
  if (!form.location.trim()) return 'Say where the screening happens.';
  if (!form.tests.length) return 'Choose at least one test.';
  const starts = localInputToIso(form.startsAt);
  if (!starts) return 'Choose when it starts.';
  if (form.endsAt.trim()) {
    const ends = localInputToIso(form.endsAt);
    if (!ends) return 'The end must be a date and time.';
    if (new Date(ends).getTime() <= new Date(starts).getTime()) return 'It must end after it starts.';
  }
  const capacity = form.capacity.trim();
  if (capacity) {
    const value = Number(capacity);
    if (!Number.isInteger(value) || value < 1) return 'Capacity must be a whole number of 1 or more.';
  }
  return null;
}

/**
 * Builds the POST or PATCH body. Once invitations are out, tests and the clinic are locked,
 * so a published day never sends them (the API rejects the request if they are present).
 */
export function screeningFormToPayload(
  form: ScreeningFormState,
  options: { programmeId?: string; status: ScreeningStatus | null },
): ScreeningInput {
  const capacity = form.capacity.trim();
  const base: ScreeningInput = {
    name: form.name.trim(),
    location: form.location.trim(),
    startsAt: localInputToIso(form.startsAt) ?? undefined,
    endsAt: form.endsAt.trim() ? localInputToIso(form.endsAt) : null,
    capacity: capacity ? Number(capacity) : null,
  };
  const withProgramme = options.programmeId && options.status === null ? { programmeId: options.programmeId } : {};
  if (options.status === 'published') return { ...withProgramme, ...base };
  return { ...withProgramme, ...base, tests: [...form.tests], practiceId: form.practiceId || null };
}

/** Why a day cannot be published yet, or null when it can. Mirrors publish_event in the API. */
export function publishBlocker(
  event: Pick<ScreeningEvent, 'status' | 'practiceId' | 'startsAt'>,
  options: { programmeStatus?: ProgrammeStatus; now?: number } = {},
): string | null {
  if (event.status !== 'draft') return 'Only a draft can be published.';
  if (!event.practiceId) return 'Choose the clinic that will record results first.';
  const starts = new Date(event.startsAt).getTime();
  if (Number.isNaN(starts) || starts <= (options.now ?? Date.now())) return 'The screening day must be in the future.';
  if (options.programmeStatus && options.programmeStatus !== 'active') return 'The programme must be active first.';
  return null;
}

export function canEditScreening(event: Pick<ScreeningEvent, 'status'>): boolean {
  return event.status !== 'cancelled';
}

/** Every word must appear in the clinic's name, city, province or practice number. */
export function filterClinics(clinics: readonly PublicClinic[], query: string, limit = 20): PublicClinic[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = words.length
    ? clinics.filter((clinic) => {
        const haystack = [clinic.name, clinic.city, clinic.province, clinic.bhfPracticeNumber].join(' ').toLowerCase();
        return words.every((word) => haystack.includes(word));
      })
    : clinics;
  return matches.slice(0, limit);
}

export function clinicLabel(clinic: Pick<PublicClinic, 'name' | 'city' | 'province'>): string {
  const place = [clinic.city, clinic.province].filter(Boolean).join(', ');
  return place ? `${clinic.name}, ${place}` : clinic.name;
}
