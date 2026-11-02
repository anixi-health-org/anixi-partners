import { describe, expect, it } from 'vitest';
import {
  emptyScreeningForm,
  filterClinics,
  isoToLocalInput,
  localInputToIso,
  publishBlocker,
  screeningFormToPayload,
  screeningToForm,
  toggleTest,
  validateScreeningForm,
  type ScreeningFormState,
} from './screenings';
import type { PublicClinic, ScreeningEvent } from '../services/types';

const hidden = { value: null, suppressed: true };

function event(overrides: Partial<ScreeningEvent> = {}): ScreeningEvent {
  return {
    id: 'e1',
    programmeId: 'p1',
    organizationName: 'Acme',
    name: 'Head office day',
    tests: ['bloodPressure', 'glucose'],
    testLabels: ['Blood pressure', 'Blood sugar'],
    startsAt: '2026-11-20T07:00:00+00:00',
    endsAt: null,
    location: 'Floor 3',
    practiceId: 'c1',
    practiceName: 'Rosebank Clinic',
    capacity: 40,
    status: 'draft',
    publishedAt: null,
    totals: { invited: hidden, accepted: hidden, attended: hidden, attendedRate: hidden, followUpNeededRate: hidden },
    ...overrides,
  };
}

function form(overrides: Partial<ScreeningFormState> = {}): ScreeningFormState {
  return {
    ...emptyScreeningForm(),
    name: ' Head office day ',
    location: 'Floor 3',
    tests: ['glucose'],
    startsAt: '2026-11-20T09:00',
    ...overrides,
  };
}

describe('South African time', () => {
  it('turns an instant into a local input value', () => {
    expect(isoToLocalInput('2026-11-20T07:00:00+00:00')).toBe('2026-11-20T09:00');
    expect(isoToLocalInput('2026-11-20T23:30:00Z')).toBe('2026-11-21T01:30');
    expect(isoToLocalInput(null)).toBe('');
    expect(isoToLocalInput('nonsense')).toBe('');
  });

  it('sends local input with the +02:00 offset', () => {
    expect(localInputToIso('2026-11-20T09:00')).toBe('2026-11-20T09:00:00+02:00');
    expect(localInputToIso('')).toBeNull();
    expect(localInputToIso('2026-11-20')).toBeNull();
  });

  it('round-trips an event into the form', () => {
    const f = screeningToForm(event({ endsAt: '2026-11-20T13:00:00+00:00', capacity: null }));
    expect(f).toMatchObject({ startsAt: '2026-11-20T09:00', endsAt: '2026-11-20T15:00', capacity: '', practiceId: 'c1' });
  });
});

describe('validateScreeningForm', () => {
  it('accepts a complete form', () => {
    expect(validateScreeningForm(form())).toBeNull();
  });

  it('matches the API checks', () => {
    expect(validateScreeningForm(form({ name: ' ' }))).toMatch(/name/);
    expect(validateScreeningForm(form({ location: '' }))).toMatch(/where/i);
    expect(validateScreeningForm(form({ tests: [] }))).toMatch(/at least one test/);
    expect(validateScreeningForm(form({ startsAt: '' }))).toMatch(/starts/);
    expect(validateScreeningForm(form({ endsAt: '2026-11-20T09:00' }))).toMatch(/end after/);
    expect(validateScreeningForm(form({ capacity: '0' }))).toMatch(/Capacity/);
    expect(validateScreeningForm(form({ capacity: '2.5' }))).toMatch(/Capacity/);
  });
});

describe('screeningFormToPayload', () => {
  it('creates with the programme, tests and clinic', () => {
    const payload = screeningFormToPayload(form({ practiceId: 'c1', capacity: '30' }), { programmeId: 'p1', status: null });
    expect(payload).toEqual({
      programmeId: 'p1',
      name: 'Head office day',
      location: 'Floor 3',
      startsAt: '2026-11-20T09:00:00+02:00',
      endsAt: null,
      capacity: 30,
      tests: ['glucose'],
      practiceId: 'c1',
    });
  });

  it('never sends tests or clinic once invitations are out', () => {
    const payload = screeningFormToPayload(form({ practiceId: 'c1' }), { status: 'published' });
    expect(payload).not.toHaveProperty('tests');
    expect(payload).not.toHaveProperty('practiceId');
    expect(payload).not.toHaveProperty('programmeId');
  });

  it('does not change the form it was given', () => {
    const f = form();
    const payload = screeningFormToPayload(f, { status: 'draft' });
    expect(payload.tests).not.toBe(f.tests);
  });
});

describe('publishBlocker', () => {
  const now = Date.parse('2026-11-01T08:00:00Z');

  it('allows a future draft with a clinic', () => {
    expect(publishBlocker(event(), { now, programmeStatus: 'active' })).toBeNull();
  });

  it('explains what is missing', () => {
    expect(publishBlocker(event({ practiceId: null }), { now })).toMatch(/clinic/);
    expect(publishBlocker(event({ startsAt: '2026-10-01T08:00:00Z' }), { now })).toMatch(/future/);
    expect(publishBlocker(event({ status: 'published' }), { now })).toMatch(/draft/);
    expect(publishBlocker(event(), { now, programmeStatus: 'draft' })).toMatch(/programme must be active/);
  });
});

describe('toggleTest', () => {
  it('adds and removes in a fixed order without mutating', () => {
    const tests = ['bmi'] as const;
    expect(toggleTest(tests, 'bloodPressure')).toEqual(['bloodPressure', 'bmi']);
    expect(toggleTest(['bloodPressure', 'bmi'], 'bmi')).toEqual(['bloodPressure']);
    expect(tests).toEqual(['bmi']);
  });
});

describe('filterClinics', () => {
  const clinics: PublicClinic[] = [
    { id: '1', name: 'Rosebank Clinic', slug: 'r', city: 'Johannesburg', province: 'Gauteng', bhfPracticeNumber: '0123456' },
    { id: '2', name: 'Sea Point Medical', slug: 's', city: 'Cape Town', province: 'Western Cape', bhfPracticeNumber: '' },
  ];

  it('matches every word against name, place and practice number', () => {
    expect(filterClinics(clinics, 'cape').map((c) => c.id)).toEqual(['2']);
    expect(filterClinics(clinics, 'rosebank johannesburg').map((c) => c.id)).toEqual(['1']);
    expect(filterClinics(clinics, '0123').map((c) => c.id)).toEqual(['1']);
    expect(filterClinics(clinics, 'durban')).toEqual([]);
  });

  it('lists everything up to the limit when the search is empty', () => {
    expect(filterClinics(clinics, '  ')).toHaveLength(2);
    expect(filterClinics(clinics, '', 1)).toHaveLength(1);
  });
});
