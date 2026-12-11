import { describe, expect, it } from 'vitest';
import { emptyProgrammeForm, formToPayload, validateProgrammeForm } from './programmeForm';

describe('programme form', () => {
  it('leaves unticked benefits out so an empty programme cannot be submitted as covered', () => {
    const payload = formToPayload({ ...emptyProgrammeForm(), name: 'Care' }, 'insurer', null);
    expect(payload.benefits).toEqual({});
  });

  it('writes Plus without the old Premium flag', () => {
    const payload = formToPayload({ ...emptyProgrammeForm(), name: 'Care', patientTier: 'plus' }, 'employer', null);
    expect(payload.benefits).toEqual({ patientTier: 'plus' });
  });

  it('sends whole numbers for yearly benefits', () => {
    const payload = formToPayload(
      { ...emptyProgrammeForm(), name: 'Care', teleconsultsPerYear: '4', ayahPremium: true },
      'insurer',
      'draft',
    );
    expect(payload.benefits).toEqual({ ayahPremium: true, patientTier: 'premium', teleconsultsPerYear: 4 });
  });

  it('only sends description and end date for an active programme', () => {
    const payload = formToPayload(
      { ...emptyProgrammeForm(), name: 'Changed', description: ' New words ', endsOn: '2027-12-31' },
      'insurer',
      'active',
    );
    expect(payload).toEqual({ description: 'New words', endsOn: '2027-12-31' });
  });

  it('never offers care management for employers', () => {
    const payload = formToPayload({ ...emptyProgrammeForm(), name: 'W', offersCareManagement: true }, 'employer', null);
    expect(payload.offersCareManagement).toBe(false);
  });

  it('validates like the API', () => {
    expect(validateProgrammeForm(emptyProgrammeForm())).toMatch(/name/);
    expect(validateProgrammeForm({ ...emptyProgrammeForm(), name: 'x', screeningsPerYear: '400' })).toMatch(/365/);
    expect(validateProgrammeForm({ ...emptyProgrammeForm(), name: 'x', startsOn: '2027-01-02', endsOn: '2027-01-01' })).toMatch(/before/);
    expect(validateProgrammeForm({ ...emptyProgrammeForm(), name: 'x', teleconsultsPerYear: '4' })).toBeNull();
  });
});
