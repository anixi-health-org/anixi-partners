import { apiGet, apiPatch, apiPost } from './api';
import type { Programme, ProgrammeInput } from './types';

export function fetchProgrammes(orgId: string): Promise<Programme[]> {
  return apiGet<Programme[]>(`/api/v1/sponsors/${orgId}/programmes/`);
}

export function fetchProgramme(orgId: string, programmeId: string): Promise<Programme> {
  return apiGet<Programme>(`/api/v1/sponsors/${orgId}/programmes/${programmeId}/`);
}

export function createProgramme(orgId: string, input: ProgrammeInput): Promise<Programme> {
  return apiPost<Programme>(`/api/v1/sponsors/${orgId}/programmes/`, input);
}

export function updateProgramme(orgId: string, programmeId: string, input: ProgrammeInput): Promise<Programme> {
  return apiPatch<Programme>(`/api/v1/sponsors/${orgId}/programmes/${programmeId}/`, input);
}

export function submitProgramme(orgId: string, programmeId: string): Promise<Programme> {
  return apiPost<Programme>(`/api/v1/sponsors/${orgId}/programmes/${programmeId}/submit/`);
}
