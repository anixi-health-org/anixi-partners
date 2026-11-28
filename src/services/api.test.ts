import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ACCESS_KEY,
  ApiError,
  REFRESH_KEY,
  apiDownload,
  apiGet,
  apiPost,
  formatApiError,
  isJwtExpired,
  onSignedOut,
  resetApiStateForTests,
  unwrapEnvelope,
} from './api';

function jwt(expSecondsFromNow: number): string {
  const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expSecondsFromNow }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `header.${payload}.sig`;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const ok = (data: unknown, metadata: unknown = null) => json({ success: true, data, error: null, metadata });

describe('isJwtExpired', () => {
  it('treats tokens inside the 30 second skew as expired', () => {
    expect(isJwtExpired(jwt(20))).toBe(true);
    expect(isJwtExpired(jwt(120))).toBe(false);
    expect(isJwtExpired(jwt(-5))).toBe(true);
  });

  it('treats malformed tokens as expired', () => {
    expect(isJwtExpired('nonsense')).toBe(true);
    expect(isJwtExpired('a.%%%.c')).toBe(true);
  });
});

describe('formatApiError', () => {
  it('reads strings, detail and field errors', () => {
    expect(formatApiError('Organisation not found')).toBe('Organisation not found');
    expect(formatApiError({ detail: 'Given token not valid' })).toBe('Given token not valid');
    expect(formatApiError({ password: ['Ensure this field has at least 10 characters.'] })).toBe(
      'Password: Ensure this field has at least 10 characters.',
    );
    expect(formatApiError({ non_field_errors: ['Nope'] })).toBe('Nope');
    expect(formatApiError(null)).toMatch(/Something went wrong/);
  });
});

describe('unwrapEnvelope', () => {
  it('returns data and metadata', async () => {
    const result = await unwrapEnvelope<number[]>(ok([1, 2], { page: 1, total: 2 }));
    expect(result.data).toEqual([1, 2]);
    expect(result.metadata).toEqual({ page: 1, total: 2 });
  });

  it('throws Error(message) for failed envelopes', async () => {
    const res = json({ success: false, data: null, error: 'Your role cannot do this', metadata: null }, 403);
    await expect(unwrapEnvelope(res)).rejects.toMatchObject({ message: 'Your role cannot do this', status: 403 });
  });

  it('throws a readable error for non JSON responses', async () => {
    const res = new Response('<!doctype html>', { status: 502 });
    await expect(unwrapEnvelope(res)).rejects.toBeInstanceOf(ApiError);
  });
});

describe('authenticated requests', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    resetApiStateForTests();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the bearer token and the partner-web client header', async () => {
    const access = jwt(600);
    localStorage.setItem(ACCESS_KEY, access);
    fetchMock.mockResolvedValueOnce(ok({ hello: 'world' }));

    await expect(apiGet('/api/v1/sponsors/mine/')).resolves.toEqual({ hello: 'world' });
    const [, init] = fetchMock.mock.calls[0]!;
    const headers = init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe(`Bearer ${access}`);
    expect(headers['X-Client']).toBe('partner-web');
  });

  it('refreshes an expired access token before sending', async () => {
    localStorage.setItem(ACCESS_KEY, jwt(10));
    localStorage.setItem(REFRESH_KEY, 'refresh-1');
    const fresh = jwt(600);
    fetchMock
      .mockResolvedValueOnce(ok({ access: fresh, refresh: 'refresh-2' }))
      .mockResolvedValueOnce(ok(['org']));

    await expect(apiGet('/api/v1/sponsors/mine/')).resolves.toEqual(['org']);
    expect(String(fetchMock.mock.calls[0]![0])).toContain('/api/v1/auth/refresh/');
    expect(localStorage.getItem(ACCESS_KEY)).toBe(fresh);
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-2');
  });

  it('shares one refresh between concurrent requests', async () => {
    localStorage.setItem(ACCESS_KEY, jwt(-60));
    localStorage.setItem(REFRESH_KEY, 'refresh-1');
    const fresh = jwt(600);
    fetchMock.mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/auth/refresh/')) {
        await new Promise((resolve) => setTimeout(resolve, 5));
        return ok({ access: fresh, refresh: 'refresh-2' });
      }
      return ok(url);
    });

    await Promise.all([apiGet('/a/'), apiGet('/b/'), apiGet('/c/')]);
    const refreshCalls = fetchMock.mock.calls.filter(([url]) => String(url).includes('/auth/refresh/'));
    expect(refreshCalls).toHaveLength(1);
  });

  it('on 401 refreshes once and retries', async () => {
    localStorage.setItem(ACCESS_KEY, jwt(600));
    localStorage.setItem(REFRESH_KEY, 'refresh-1');
    const fresh = jwt(900);
    fetchMock
      .mockResolvedValueOnce(json({ success: false, data: null, error: { detail: 'Token is invalid' }, metadata: null }, 401))
      .mockResolvedValueOnce(ok({ access: fresh, refresh: 'refresh-2' }))
      .mockResolvedValueOnce(ok({ done: true }, null));

    await expect(apiPost('/api/v1/sponsors/x/', { a: 1 })).resolves.toEqual({ done: true });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const retryHeaders = fetchMock.mock.calls[2]![1]?.headers as Record<string, string>;
    expect(retryHeaders.Authorization).toBe(`Bearer ${fresh}`);
  });

  it('signs out when the refresh token is rejected', async () => {
    localStorage.setItem(ACCESS_KEY, jwt(600));
    localStorage.setItem(REFRESH_KEY, 'refresh-1');
    const listener = vi.fn();
    onSignedOut(listener);
    fetchMock
      .mockResolvedValueOnce(json({ success: false, data: null, error: 'expired', metadata: null }, 401))
      .mockResolvedValueOnce(json({ success: false, data: null, error: { detail: 'Token is blacklisted' }, metadata: null }, 401));

    await expect(apiGet('/api/v1/sponsors/mine/')).rejects.toMatchObject({ status: 401 });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(ACCESS_KEY)).toBeNull();
    expect(localStorage.getItem(REFRESH_KEY)).toBeNull();
  });

  it('downloads CSV as a blob and reads the file name', async () => {
    localStorage.setItem(ACCESS_KEY, jwt(600));
    fetchMock.mockResolvedValueOnce(
      new Response('a,b\r\n1,2\r\n', {
        status: 200,
        headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="anixi-outcomes-90d.csv"' },
      }),
    );
    const { blob, fileName } = await apiDownload('/api/v1/sponsors/o/reports/outcomes.csv', { days: 90 });
    expect(fileName).toBe('anixi-outcomes-90d.csv');
    // Node and jsdom each ship a Blob class, so instanceof depends on the runner. Check the shape.
    expect(blob.type).toBe('text/csv');
    expect(typeof blob.text).toBe('function');
    expect(blob.size).toBe(10);
    expect(String(fetchMock.mock.calls[0]![0])).toContain('days=90');
  });

  it('turns a failed download envelope into an error', async () => {
    localStorage.setItem(ACCESS_KEY, jwt(600));
    fetchMock.mockResolvedValueOnce(json({ success: false, data: null, error: 'Your role cannot do this', metadata: null }, 403));
    await expect(apiDownload('/x.csv')).rejects.toMatchObject({ message: 'Your role cannot do this', status: 403 });
  });

  it('keeps the session when the network fails during refresh', async () => {
    localStorage.setItem(ACCESS_KEY, jwt(-60));
    localStorage.setItem(REFRESH_KEY, 'refresh-1');
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(apiGet('/a/')).rejects.toMatchObject({ status: 0 });
    expect(localStorage.getItem(REFRESH_KEY)).toBe('refresh-1');
  });
});
