import { describe, expect, it } from 'vitest';
import { landingPath, safeNext } from './routing';

const a = { id: 'org-a' };
const b = { id: 'org-b' };

describe('landingPath after sign in', () => {
  it('opens the only organisation', () => {
    expect(landingPath({ orgs: [a], application: null, lastOrgId: null })).toBe('/o/org-a');
  });

  it('reopens the last organisation used', () => {
    expect(landingPath({ orgs: [a, b], application: null, lastOrgId: 'org-b' })).toBe('/o/org-b');
  });

  it('shows the picker for several organisations and no valid memory', () => {
    expect(landingPath({ orgs: [a, b], application: null, lastOrgId: 'gone' })).toBe('/orgs');
    expect(landingPath({ orgs: [a, b], application: null, lastOrgId: null })).toBe('/orgs');
  });

  it('ignores a remembered organisation the user left', () => {
    expect(landingPath({ orgs: [a], application: null, lastOrgId: 'org-b' })).toBe('/o/org-a');
  });

  it('prefers organisations over an application', () => {
    expect(landingPath({ orgs: [a], application: { status: 'approved' }, lastOrgId: null })).toBe('/o/org-a');
  });

  it('sends applicants to their status page', () => {
    expect(landingPath({ orgs: [], application: { status: 'pending' }, lastOrgId: null })).toBe('/application');
    expect(landingPath({ orgs: [], application: { status: 'rejected' }, lastOrgId: null })).toBe('/application');
  });

  it('sends everyone else to the application form', () => {
    expect(landingPath({ orgs: [], application: null, lastOrgId: 'org-a' })).toBe('/apply');
  });
});

describe('safeNext', () => {
  it('accepts same-site paths only', () => {
    expect(safeNext('/invite/abc')).toBe('/invite/abc');
    expect(safeNext('https://evil.example')).toBeNull();
    expect(safeNext('//evil.example')).toBeNull();
    expect(safeNext('/\\evil')).toBeNull();
    expect(safeNext(null)).toBeNull();
  });
});
