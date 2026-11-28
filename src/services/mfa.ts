import { apiGet, apiPost } from './api';

export interface MfaStatus {
  enabled: boolean;
  canEnrol: boolean;
  required: boolean;
  recoveryCodesLeft: number;
}

export const fetchMfaStatus = () => apiGet<MfaStatus>('/api/v1/auth/mfa/');
export const startMfaSetup = () => apiPost<{ secret: string; otpauthUri: string }>('/api/v1/auth/mfa/setup/');
export const confirmMfaSetup = (code: string) =>
  apiPost<{ enabled: boolean; recoveryCodes: string[] }>('/api/v1/auth/mfa/confirm/', { code: code.trim() });
export const disableMfa = (code: string) => apiPost<{ enabled: boolean }>('/api/v1/auth/mfa/disable/', { code: code.trim() });
