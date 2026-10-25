import { apiGet, apiPost } from './api';
import type { Application, ApplicationInput, MedicalScheme } from './types';

export function fetchMyApplication(): Promise<Application | null> {
  return apiGet<Application | null>('/api/v1/sponsors/applications/me/');
}

export function submitApplication(input: ApplicationInput): Promise<Application> {
  return apiPost<Application>('/api/v1/sponsors/applications/', input);
}

export async function fetchMedicalSchemes(): Promise<MedicalScheme[]> {
  return apiGet<MedicalScheme[]>('/api/v1/catalog/medical-schemes/', { limit: 200 });
}
