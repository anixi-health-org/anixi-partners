/**
 * The one HTTP hub for Anixi for Partners. Mirrors the doctor portal's djangoApiService:
 * JWT in localStorage, expiry check with a 30 second skew, a single in-flight refresh,
 * 401 -> refresh once -> retry, and envelope unwrapping that throws Error(message).
 */

export const ACCESS_KEY = 'anixi_partner_access';
export const REFRESH_KEY = 'anixi_partner_refresh';
export const CLIENT_ID = 'partner-web';
const DEV_API = 'http://127.0.0.1:8000';

export function apiBase(): string {
  const configured = (import.meta.env.VITE_ANIXI_API_URL || '').trim();
  const base = configured || (import.meta.env.DEV ? DEV_API : '');
  return base.replace(/\/+$/, '');
}

export interface Envelope<T> {
  success: boolean;
  data: T;
  error: unknown;
  metadata: Record<string, unknown> | null;
}

export interface ApiResult<T> {
  data: T;
  metadata: Record<string, unknown> | null;
}

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const NETWORK_MESSAGE = 'Could not reach Anixi. Check your connection and try again.';
export const SESSION_ENDED_MESSAGE = 'Your session has ended. Please sign in again.';

// ── Tokens ────────────────────────────────────────────────────────────────────

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_KEY);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(REFRESH_KEY);
  } catch {
    return null;
  }
}

export function setTokens(tokens: { access: string; refresh?: string | null }): void {
  localStorage.setItem(ACCESS_KEY, tokens.access);
  if (tokens.refresh) localStorage.setItem(REFRESH_KEY, tokens.refresh);
}

export function clearTokens(): void {
  try {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  } catch {
    // Storage blocked: nothing to clear.
  }
}

export function hasSession(): boolean {
  return Boolean(getAccessToken() || getRefreshToken());
}

type SignOutListener = () => void;
const signOutListeners = new Set<SignOutListener>();

/** Called when the server rejects our refresh token. Returns an unsubscribe function. */
export function onSignedOut(listener: SignOutListener): () => void {
  signOutListeners.add(listener);
  return () => {
    signOutListeners.delete(listener);
  };
}

function forceSignOut(): void {
  clearTokens();
  signOutListeners.forEach((listener) => listener());
}

export function isJwtExpired(token: string, skewSeconds = 30, now = Date.now()): boolean {
  try {
    const part = token.split('.')[1];
    if (!part) return true;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const payload = JSON.parse(json) as { exp?: number };
    if (!payload.exp) return false;
    return payload.exp * 1000 <= now + skewSeconds * 1000;
  } catch {
    return true;
  }
}

// ── Errors ────────────────────────────────────────────────────────────────────

/** Turns Django's error shapes (string, {detail}, {field: [msg]}) into one readable sentence. */
export function formatApiError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!error) return fallback;
  if (typeof error === 'string') return error.trim() || fallback;
  if (Array.isArray(error)) {
    const parts = error.map((item) => formatApiError(item, '')).filter(Boolean);
    return parts.length ? parts.join(' ') : fallback;
  }
  if (typeof error === 'object') {
    const record = error as Record<string, unknown>;
    if ('detail' in record) return formatApiError(record.detail, fallback);
    if ('message' in record && typeof record.message === 'string') return record.message;
    const parts: string[] = [];
    for (const [field, value] of Object.entries(record)) {
      const text = formatApiError(value, '');
      if (!text) continue;
      parts.push(field === 'non_field_errors' ? text : `${humaniseField(field)}: ${text}`);
    }
    return parts.length ? parts.join(' ') : fallback;
  }
  return fallback;
}

function humaniseField(field: string): string {
  const spaced = field.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

// ── Refresh ───────────────────────────────────────────────────────────────────

let refreshInFlight: Promise<string | null> | null = null;

/** Test hook: forget any refresh in progress. */
export function resetApiStateForTests(): void {
  refreshInFlight = null;
  signOutListeners.clear();
}

/** null means the server rejected the refresh token. Network and 5xx failures throw instead. */
function csrfToken(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|; )anixi_csrf=([^;]*)/);
  const value = match?.[1];
  return value ? decodeURIComponent(value) : '';
}

async function requestNewAccessToken(refresh: string): Promise<string | null> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'X-Client': CLIENT_ID };
  const csrf = csrfToken();
  if (csrf) headers['X-CSRF-Token'] = csrf;
  let res: Response;
  try {
    res = await fetch(`${apiBase()}/api/v1/auth/refresh/`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify(refresh ? { refresh } : {}),
    });
  } catch {
    throw new ApiError(NETWORK_MESSAGE, 0);
  }
  if (res.status >= 500) throw new ApiError(NETWORK_MESSAGE, res.status);
  if (!res.ok) return null;
  try {
    const json = (await res.json()) as Envelope<{ access?: string; refresh?: string }>;
    if (!json.success || !json.data?.access) return null;
    setTokens({ access: json.data.access, refresh: json.data.refresh });
    return json.data.access;
  } catch {
    return null;
  }
}

/** Shares one refresh between every caller that needs it at the same time. */
export function refreshSession(): Promise<string | null> {
  if (!refreshInFlight) {
    const refresh = getRefreshToken();
    if (!refresh && !csrfToken()) return Promise.resolve(null);
    refreshInFlight = requestNewAccessToken(refresh || '').finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

async function accessToken(force = false): Promise<string> {
  const stored = getAccessToken();
  if (stored && !force && !isJwtExpired(stored)) return stored;
  const refreshed = await refreshSession();
  if (refreshed) return refreshed;
  forceSignOut();
  throw new ApiError(SESSION_ENDED_MESSAGE, 401);
}

// ── Requests ──────────────────────────────────────────────────────────────────

export type Query = Record<string, string | number | boolean | null | undefined>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Query;
  /** Public endpoints (login, invite preview, catalog) skip the token. */
  auth?: boolean;
  signal?: AbortSignal;
}

export function buildUrl(path: string, query?: Query): string {
  const url = `${apiBase()}${path.startsWith('/') ? path : `/${path}`}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

async function send(path: string, options: RequestOptions, forceRefresh: boolean): Promise<Response> {
  const headers: Record<string, string> = { 'X-Client': CLIENT_ID, Accept: 'application/json' };
  const isForm = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (options.body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (options.auth !== false) headers.Authorization = `Bearer ${await accessToken(forceRefresh)}`;
  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method || 'GET',
      headers,
      body:
        options.body === undefined
          ? undefined
          : isForm
            ? (options.body as FormData)
            : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(NETWORK_MESSAGE, 0);
  }
}

/** Sends once; on 401 refreshes the token once and retries; a second 401 signs out. */
async function sendWithRetry(path: string, options: RequestOptions): Promise<Response> {
  const first = await send(path, options, false);
  if (first.status !== 401 || options.auth === false) return first;
  const second = await send(path, options, true);
  if (second.status === 401) {
    forceSignOut();
    throw new ApiError(SESSION_ENDED_MESSAGE, 401);
  }
  return second;
}

export async function unwrapEnvelope<T>(res: Response): Promise<ApiResult<T>> {
  let json: unknown;
  try {
    json = await res.json();
  } catch {
    if (res.status === 429) throw new ApiError('Too many requests. Please wait a moment and try again.', 429);
    throw new ApiError(
      res.ok ? 'Anixi sent a response we could not read.' : `Anixi could not complete this (error ${res.status}).`,
      res.status,
    );
  }
  if (!json || typeof json !== 'object' || !('success' in json)) {
    const message = formatApiError(json, `Anixi could not complete this (error ${res.status}).`);
    if (!res.ok) throw new ApiError(message, res.status);
    throw new ApiError('Anixi sent a response we could not read.', res.status);
  }
  const envelope = json as Envelope<T>;
  if (!envelope.success || !res.ok) {
    throw new ApiError(formatApiError(envelope.error), res.status);
  }
  return {
    data: envelope.data,
    metadata: envelope.metadata && typeof envelope.metadata === 'object' ? envelope.metadata : null,
  };
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const res = await sendWithRetry(path, options);
  return unwrapEnvelope<T>(res);
}

export async function apiGet<T>(path: string, query?: Query): Promise<T> {
  return (await apiRequest<T>(path, { query })).data;
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return (await apiRequest<T>(path, { method: 'POST', body: body ?? {} })).data;
}

export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  return (await apiRequest<T>(path, { method: 'PATCH', body })).data;
}

export async function apiDelete<T>(path: string): Promise<T> {
  return (await apiRequest<T>(path, { method: 'DELETE' })).data;
}

/** Authenticated file download (CSV). Errors still arrive as JSON envelopes. */
export async function apiDownload(path: string, query?: Query): Promise<{ blob: Blob; fileName: string | null }> {
  const res = await sendWithRetry(path, { query });
  if (!res.ok) {
    await unwrapEnvelope<unknown>(res);
    throw new ApiError(`Anixi could not complete this (error ${res.status}).`, res.status);
  }
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  return { blob: await res.blob(), fileName: match?.[1] ?? null };
}
