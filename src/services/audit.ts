import { apiGet } from './api';
import type { AuditEntry } from './types';

export function fetchAudit(orgId: string): Promise<AuditEntry[]> {
  return apiGet<AuditEntry[]>(`/api/v1/sponsors/${orgId}/audit/`);
}
