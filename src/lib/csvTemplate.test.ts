import { describe, expect, it } from 'vitest';
import { csvEscape, eligibilityTemplate, templateFileName, templateHeaders } from './csvTemplate';

// Header aliases the backend accepts (apps/sponsors/services/enrolment.py HEADER_ALIASES).
const ACCEPTED = new Set([
  'member_number', 'employee_number', 'dependant_code', 'email', 'phone', 'id_number', 'first_name', 'last_name', 'name',
]);

describe('eligibility CSV template', () => {
  it('uses member numbers for insurers and employee numbers for employers', () => {
    expect(templateHeaders('insurer')[0]).toBe('member_number');
    expect(templateHeaders('insurer')).toContain('dependant_code');
    expect(templateHeaders('employer')[0]).toBe('employee_number');
    expect(templateHeaders('employer')).not.toContain('dependant_code');
  });

  it('only uses headers the API recognises', () => {
    for (const header of [...templateHeaders('insurer'), ...templateHeaders('employer')]) {
      expect(ACCEPTED.has(header)).toBe(true);
    }
  });

  it('is header-only so nobody uploads example people', () => {
    const csv = eligibilityTemplate('employer');
    expect(csv.trim().split(/\r?\n/)).toHaveLength(1);
    expect(csv).toBe('employee_number,first_name,last_name,email,phone,id_number\r\n');
  });

  it('escapes commas and quotes', () => {
    expect(csvEscape('a,b')).toBe('"a,b"');
    expect(csvEscape('say "hi"')).toBe('"say ""hi"""');
    expect(csvEscape('plain')).toBe('plain');
  });

  it('names the file by partner kind', () => {
    expect(templateFileName('insurer')).toMatch(/member/);
    expect(templateFileName('employer')).toMatch(/employee/);
  });
});
