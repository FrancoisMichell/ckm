import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { http, HttpResponse } from 'msw';
import { server } from '@/test/msw/server';
import {
  setAccessToken,
  getAccessToken,
  createApiClient,
} from './client';
import { setRefreshToken, clearRefreshToken } from '@/auth/tokenStorage';

const API_BASE = 'http://localhost:3000';

beforeEach(async () => {
  setAccessToken(null);
  await clearRefreshToken();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('setAccessToken / getAccessToken', () => {
  it('stores and retrieves the access token in memory', () => {
    setAccessToken('token-abc');
    expect(getAccessToken()).toBe('token-abc');
  });

  it('clears the token when set to null', () => {
    setAccessToken('token-abc');
    setAccessToken(null);
    expect(getAccessToken()).toBeNull();
  });
});

describe('401 → refresh → retry (happy path)', () => {
  it('retries the original request once after a successful refresh and returns 200', async () => {
    await setRefreshToken('valid-refresh-token');
    setAccessToken('expired-token');

    server.use(
      http.get(`${API_BASE}/auth/me`, ({ request }) => {
        const isRetry = request.headers.get('X-Auth-Retry') === '1';
        if (isRetry) {
          return HttpResponse.json(
            { id: 'u1', registry: '0001', name: 'Prof', role: 'teacher' },
            { status: 200 },
          );
        }
        return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 });
      }),

      http.post(`${API_BASE}/auth/refresh`, () => {
        return HttpResponse.json({
          access_token: 'new-access-token',
          refresh_token: 'new-refresh-token',
        });
      }),
    );

    const client = createApiClient();
    const { response } = await client.GET('/auth/me' as Parameters<typeof client.GET>[0]);
    expect(response.status).toBe(200);
    expect(getAccessToken()).toBe('new-access-token');
  });
});

describe('401 → refresh failure → loggedOut event emitted', () => {
  it('emits a single loggedOut event and does not retry when refresh returns 401', async () => {
    await setRefreshToken('expired-refresh-token');
    setAccessToken('expired-token');

    const events: string[] = [];
    const listener = () => events.push('loggedOut');
    window.addEventListener('loggedOut', listener);

    server.use(
      http.get(`${API_BASE}/auth/me`, () => {
        return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 });
      }),
      http.post(`${API_BASE}/auth/refresh`, () => {
        return HttpResponse.json({ message: 'Revoked' }, { status: 401 });
      }),
    );

    const client = createApiClient();
    const { response } = await client.GET('/auth/me' as Parameters<typeof client.GET>[0]);

    window.removeEventListener('loggedOut', listener);

    expect(response.status).toBe(401);
    expect(events).toHaveLength(1);
    expect(events[0]).toBe('loggedOut');
  });
});

describe('double-401 guard (infinite loop prevention)', () => {
  it('does not retry when the retried request also returns 401, and emits loggedOut once', async () => {
    await setRefreshToken('valid-refresh-token');
    setAccessToken('expired-token');

    let requestCount = 0;
    const events: string[] = [];
    const listener = () => events.push('loggedOut');
    window.addEventListener('loggedOut', listener);

    server.use(
      http.get(`${API_BASE}/auth/me`, () => {
        requestCount += 1;
        return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 });
      }),
      http.post(`${API_BASE}/auth/refresh`, () => {
        return HttpResponse.json({
          access_token: 'new-access-token',
          refresh_token: 'new-refresh-token',
        });
      }),
    );

    const client = createApiClient();
    const { response } = await client.GET('/auth/me' as Parameters<typeof client.GET>[0]);

    window.removeEventListener('loggedOut', listener);

    expect(response.status).toBe(401);
    expect(requestCount).toBeLessThanOrEqual(2);
    expect(events).toHaveLength(1);
  });
});

describe('401 with no refresh token → immediate loggedOut', () => {
  it('emits loggedOut immediately when there is no refresh token in storage', async () => {
    setAccessToken('expired-token');
    // no refresh token stored

    const events: string[] = [];
    const listener = () => events.push('loggedOut');
    window.addEventListener('loggedOut', listener);

    server.use(
      http.get(`${API_BASE}/auth/me`, () => {
        return HttpResponse.json({ message: 'Unauthorized' }, { status: 401 });
      }),
    );

    const client = createApiClient();
    const { response } = await client.GET('/auth/me' as Parameters<typeof client.GET>[0]);

    window.removeEventListener('loggedOut', listener);

    expect(response.status).toBe(401);
    expect(events).toHaveLength(1);
  });
});
