import { apiGet, apiPatch, apiPost } from './api';
import type { PublicClinic, ScreeningEvent, ScreeningInput } from './types';

export type {
  PublicClinic,
  ScreeningEvent,
  ScreeningInput,
  ScreeningStatus,
  ScreeningTest,
  ScreeningTotals,
} from './types';

export function fetchScreenings(orgId: string, programmeId?: string): Promise<ScreeningEvent[]> {
  return apiGet<ScreeningEvent[]>(`/api/v1/sponsors/${orgId}/screenings/`, { programmeId });
}

export function createScreening(orgId: string, input: ScreeningInput): Promise<ScreeningEvent> {
  return apiPost<ScreeningEvent>(`/api/v1/sponsors/${orgId}/screenings/`, input);
}

export function updateScreening(orgId: string, eventId: string, input: ScreeningInput): Promise<ScreeningEvent> {
  return apiPatch<ScreeningEvent>(`/api/v1/sponsors/${orgId}/screenings/${eventId}/`, input);
}

/** Invites every Patient in the programme. Needs a clinic and a future start. */
export function publishScreening(orgId: string, eventId: string): Promise<ScreeningEvent> {
  return apiPost<ScreeningEvent>(`/api/v1/sponsors/${orgId}/screenings/${eventId}/publish/`);
}

export function cancelScreening(orgId: string, eventId: string): Promise<ScreeningEvent> {
  return apiPost<ScreeningEvent>(`/api/v1/sponsors/${orgId}/screenings/${eventId}/cancel/`);
}

/** The public clinic directory: practices with a published listing. Searching happens in the portal. */
export function fetchPublicClinics(): Promise<PublicClinic[]> {
  return apiGet<PublicClinic[]>('/api/v1/practices/public/');
}
