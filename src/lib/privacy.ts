/** Public POPIA privacy notice (doctor portal hosts the canonical notice). */
export function privacyNoticeUrl(): string {
  const fromEnv = import.meta.env.VITE_PRIVACY_NOTICE_URL;
  if (typeof fromEnv === 'string' && fromEnv.trim()) {
    return fromEnv.trim().replace(/\/$/, '');
  }
  return 'http://127.0.0.1:3000/privacy';
}
