import { apiDownload, apiGet } from './api';
import type { OutcomesReport } from './types';

export interface OutcomesParams {
  programmeId?: string;
  days: number;
}

export function fetchOutcomes(orgId: string, params: OutcomesParams): Promise<OutcomesReport> {
  return apiGet<OutcomesReport>(`/api/v1/sponsors/${orgId}/outcomes/`, {
    programmeId: params.programmeId,
    days: params.days,
  });
}

export function downloadOutcomesCsv(orgId: string, params: OutcomesParams) {
  return apiDownload(`/api/v1/sponsors/${orgId}/reports/outcomes.csv`, {
    programmeId: params.programmeId,
    days: params.days,
  });
}
