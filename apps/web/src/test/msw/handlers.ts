import { http, HttpResponse } from 'msw';
import type { components } from '@ckm/contracts';
import type { AuthTokenResponse, AuthMeResponse } from '@/api/client';

type LoginDto = components['schemas']['LoginDto'];
type RefreshTokenDto = components['schemas']['RefreshTokenDto'];

const API_BASE = 'http://localhost:3000';

export const authHandlers = [
  http.post<never, LoginDto>(`${API_BASE}/auth/login`, async ({ request }) => {
    const body = await request.json();

    if (body.registry === 'INVALID') {
      return HttpResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    const response: AuthTokenResponse = {
      access_token: 'mock-access-token',
      refresh_token: 'mock-refresh-token',
    };
    return HttpResponse.json(response, { status: 200 });
  }),

  http.post<never, RefreshTokenDto>(`${API_BASE}/auth/refresh`, async ({ request }) => {
    const body = await request.json();

    if (body.refresh_token === 'invalid-refresh-token') {
      return HttpResponse.json({ message: 'Token revoked' }, { status: 401 });
    }

    const response: AuthTokenResponse = {
      access_token: 'mock-access-token-refreshed',
      refresh_token: 'mock-refresh-token-rotated',
    };
    return HttpResponse.json(response, { status: 200 });
  }),

  http.get(`${API_BASE}/auth/me`, () => {
    const me: AuthMeResponse = {
      id: 'user-uuid-001',
      registry: '0001',
      name: 'Professor Teste',
      role: 'teacher',
    };
    return HttpResponse.json(me, { status: 200 });
  }),

  http.post<never, RefreshTokenDto>(`${API_BASE}/auth/logout`, async () => {
    return new HttpResponse(null, { status: 204 });
  }),
];

export const handlers = [...authHandlers];
