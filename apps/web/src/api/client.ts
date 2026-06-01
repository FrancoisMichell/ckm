import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from '@ckm/contracts';
import { getRefreshToken, setRefreshToken, clearRefreshToken } from '@/auth/tokenStorage';

let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

function emitLoggedOut(): void {
  window.dispatchEvent(new CustomEvent('loggedOut'));
}

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    if (accessToken) {
      request.headers.set('Authorization', `Bearer ${accessToken}`);
    }
    return request;
  },

  async onResponse({ request, response, options }) {
    if (response.status !== 401) {
      return response;
    }

    const isRetry = request.headers.get('X-Auth-Retry') === '1';
    if (isRetry) {
      emitLoggedOut();
      return response;
    }

    const refreshToken = await getRefreshToken();
    if (!refreshToken) {
      emitLoggedOut();
      return response;
    }

    const refreshResponse = await fetch(`${options.baseUrl ?? ''}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    if (!refreshResponse.ok) {
      await clearRefreshToken();
      setAccessToken(null);
      emitLoggedOut();
      return response;
    }

    const refreshData = (await refreshResponse.json()) as AuthTokenResponse;
    setAccessToken(refreshData.access_token);
    await setRefreshToken(refreshData.refresh_token);

    const retryHeaders = new Headers(request.headers);
    retryHeaders.set('Authorization', `Bearer ${refreshData.access_token}`);
    retryHeaders.set('X-Auth-Retry', '1');
    const retryRequest = new Request(request, { headers: retryHeaders });

    const retryResponse = await fetch(retryRequest);
    if (retryResponse.status === 401) {
      emitLoggedOut();
    }
    return retryResponse;
  },
};

export interface AuthTokenResponse {
  access_token: string;
  refresh_token: string;
}

export interface AuthMeResponse {
  id: string;
  registry: string;
  name: string;
  role: string;
}

export function createApiClient() {
  const client = createClient<paths>({
    baseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000',
  });

  client.use(authMiddleware);

  return client;
}

export const apiClient = createApiClient();
