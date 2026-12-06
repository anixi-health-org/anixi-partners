const DEFAULT_PRIVACY_NOTICE_URL = 'https://portal.anixihealth.com/privacy';
const DEFAULT_TERMS_URL = 'https://anixihealth.com/terms-of-service';

function fromEnv(value: unknown, fallback: string): string {
  if (typeof value === 'string' && value.trim()) return value.trim().replace(/\/$/, '');
  return fallback;
}

/** Public POPIA privacy notice (doctor portal hosts the canonical notice). */
export function privacyNoticeUrl(): string {
  return fromEnv(import.meta.env.VITE_PRIVACY_NOTICE_URL, DEFAULT_PRIVACY_NOTICE_URL);
}

/** Terms of service, shared with the Patient app and the doctor portal. */
export function termsUrl(): string {
  return fromEnv(import.meta.env.VITE_TERMS_URL, DEFAULT_TERMS_URL);
}
