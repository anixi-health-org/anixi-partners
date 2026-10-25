import { apiGet, apiPost } from './api';
import type { CareFlag, CareMember, CareMemberDetail, OutreachChannel, OutreachNote, OutreachOutcome } from './types';

export function fetchCareMembers(
  orgId: string,
  filters: { flag?: CareFlag | ''; programmeId?: string },
): Promise<CareMember[]> {
  return apiGet<CareMember[]>(`/api/v1/sponsors/${orgId}/care-management/members/`, {
    flag: filters.flag || undefined,
    programmeId: filters.programmeId,
  });
}

export function fetchCareMember(orgId: string, enrolmentId: string): Promise<CareMemberDetail> {
  return apiGet<CareMemberDetail>(`/api/v1/sponsors/${orgId}/care-management/members/${enrolmentId}/`);
}

export interface OutreachInput {
  channel: OutreachChannel;
  outcome: OutreachOutcome;
  note?: string;
}

export function logOutreach(orgId: string, enrolmentId: string, input: OutreachInput): Promise<OutreachNote> {
  return apiPost<OutreachNote>(`/api/v1/sponsors/${orgId}/care-management/members/${enrolmentId}/outreach/`, input);
}
