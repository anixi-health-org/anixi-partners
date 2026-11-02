import { describe, expect, it } from 'vitest';
import { countryCode, countryName, KENYA_COUNTIES, regionsFor, registrationLabel } from './country';

describe('country', () => {
  it('defaults to South Africa', () => {
    expect(countryCode(undefined)).toBe('ZA');
    expect(countryCode('ke')).toBe('KE');
    expect(countryName('KE')).toBe('Kenya');
  });

  it('uses counties for Kenya', () => {
    expect(KENYA_COUNTIES).toHaveLength(47);
    expect(new Set(KENYA_COUNTIES).size).toBe(47);
    expect(regionsFor('KE')).toMatchObject({ label: 'County' });
    expect(regionsFor('ZA').label).toBe('Province');
  });

  it('asks for the right registration', () => {
    expect(registrationLabel('employer', 'KE')).toBe('Business registration number (BRS)');
    expect(registrationLabel('employer', 'ZA')).toBe('CIPC registration number');
    expect(registrationLabel('insurer', 'KE')).toBe('IRA licence number');
  });
});
