import { describe, expect, it } from 'vitest';
import { CARE_FLAGS, flagDescription, flagLabel, flagTone } from './flags';

describe('care flags', () => {
  it('has a plain-English label for every flag the API sends', () => {
    expect(flagLabel('urgent_escalation')).toBe('Urgent alert open');
    expect(flagLabel('blood_pressure_high')).toBe('Blood pressure high');
    expect(flagLabel('glucose_out_of_range')).toBe('Glucose out of range');
    expect(flagLabel('missed_medication')).toBe('Missing medicine doses');
    expect(flagLabel('open_escalation')).toBe('Alert open');
    expect(flagLabel('inactive')).toBe('Not active for 30 days');
    for (const flag of CARE_FLAGS) {
      expect(flagLabel(flag)).not.toContain('_');
      expect(flagDescription(flag)).toBeTruthy();
    }
  });

  it('falls back to readable text for unknown flags', () => {
    expect(flagLabel('new_signal_type')).toBe('New signal type');
    expect(flagDescription('new_signal_type')).toBeNull();
    expect(flagTone('new_signal_type')).toBe('neutral');
  });

  it('marks urgent alerts as danger', () => {
    expect(flagTone('urgent_escalation')).toBe('danger');
    expect(flagTone('inactive')).toBe('neutral');
  });
});
