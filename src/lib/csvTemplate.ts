import type { OrgKind } from '../services/types';

/** Header names the backend recognises (apps/sponsors/services/enrolment.py HEADER_ALIASES). */
export function templateHeaders(kind: OrgKind): string[] {
  return kind === 'insurer'
    ? ['member_number', 'dependant_code', 'first_name', 'last_name', 'email', 'phone', 'id_number']
    : ['employee_number', 'first_name', 'last_name', 'email', 'phone', 'id_number'];
}

export function csvEscape(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** A header-only template: we never ship example people, so nobody uploads made-up rows. */
export function eligibilityTemplate(kind: OrgKind): string {
  return `${templateHeaders(kind).map(csvEscape).join(',')}\r\n`;
}

export function templateFileName(kind: OrgKind): string {
  return kind === 'insurer' ? 'anixi-member-list-template.csv' : 'anixi-employee-list-template.csv';
}
