import { apiGet, apiPost } from './api';

export interface FitnessRow {
  employeeRef: string;
  displayName: string;
  outcome: string;
  restrictions: string;
  validUntil: string | null;
  site: string;
  certificateId: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface FitnessSummary {
  counts: Record<string, number | null>;
  suppressed: boolean;
  active: boolean;
  minCohortSize?: number;
}

export type SiteLinkStatus = 'pending' | 'accepted' | 'declined';

export interface OccupationalSite {
  id: string;
  practiceId: string;
  practiceName: string;
  name: string;
  active: boolean;
  linkStatus: SiteLinkStatus;
  decidedAt: string | null;
}

export interface ClinicOption {
  id: string;
  name: string;
  city: string;
  orgType: string;
}

export interface EmployeeRow {
  id: string;
  employeeNumber: string;
  displayName: string;
  site: string;
  jobTitle: string;
  exposureGroup: string;
  status: string;
  retainUntil: string | null;
}

/** Totals only. Buckets under the cohort floor come back as null. */
export interface CountSummary {
  counts: Record<string, number | null>;
  suppressed: boolean;
  minCohortSize: number;
  sinceDate?: string;
}

const base = (orgId: string) => `/api/v1/occupational/organizations/${orgId}`;

export function fetchFitnessSummary(orgId: string) {
  return apiGet<FitnessSummary>(`${base(orgId)}/fitness/summary/`);
}

export function fetchFitness(orgId: string, offset = 0) {
  return apiGet<Page<FitnessRow>>(`${base(orgId)}/fitness/`, { limit: 50, offset });
}

export function fetchSites(orgId: string) {
  return apiGet<OccupationalSite[]>(`${base(orgId)}/sites/`);
}

export function addSite(orgId: string, practiceId: string, name: string) {
  return apiPost<OccupationalSite>(`${base(orgId)}/sites/`, { practiceId, name });
}

export function fetchEmployees(orgId: string, offset = 0) {
  return apiGet<Page<EmployeeRow>>(`${base(orgId)}/employees/`, { limit: 50, offset });
}

export function importEmployees(orgId: string, file: File) {
  const body = new FormData();
  body.append('file', file);
  return apiPost<{ id: string; status: string; rowCount: number; created: number; updated: number; errorCount: number }>(
    `${base(orgId)}/employees/import/`,
    body,
  );
}

export function searchClinics(orgId: string, q: string) {
  return apiGet<ClinicOption[]>(`${base(orgId)}/clinic-search/`, { q });
}

export function fetchIncidentSummary(orgId: string) {
  return apiGet<CountSummary>(`${base(orgId)}/incidents/`);
}

export function fetchCaseSummary(orgId: string) {
  return apiGet<CountSummary>(`${base(orgId)}/cases/`);
}
