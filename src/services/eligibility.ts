import { apiDelete, apiGet, apiRequest } from './api';
import type { EligibilityImport, EligibilityRecord, Page } from './types';

export async function fetchEligibility(
  orgId: string,
  params: { q?: string; page?: number; programmeId?: string },
): Promise<Page<EligibilityRecord>> {
  const { data, metadata } = await apiRequest<EligibilityRecord[]>(`/api/v1/sponsors/${orgId}/eligibility/`, {
    query: { q: params.q, page: params.page, programmeId: params.programmeId },
  });
  return {
    rows: data,
    page: Number(metadata?.page ?? params.page ?? 1),
    pageSize: Number(metadata?.pageSize ?? data.length),
    total: Number(metadata?.total ?? data.length),
  };
}

export async function uploadEligibility(orgId: string, file: File, programmeId?: string): Promise<EligibilityImport> {
  const form = new FormData();
  form.append('file', file);
  if (programmeId) form.append('programmeId', programmeId);
  const { data } = await apiRequest<EligibilityImport>(`/api/v1/sponsors/${orgId}/eligibility/import/`, {
    method: 'POST',
    body: form,
  });
  return data;
}

export function fetchImports(orgId: string): Promise<EligibilityImport[]> {
  return apiGet<EligibilityImport[]>(`/api/v1/sponsors/${orgId}/eligibility/imports/`);
}

export function removeEligibility(orgId: string, recordId: string): Promise<{ removed: boolean }> {
  return apiDelete<{ removed: boolean }>(`/api/v1/sponsors/${orgId}/eligibility/${recordId}/`);
}
