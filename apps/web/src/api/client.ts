import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from '@ckm/contracts';
import type { AuthTokenResponse } from '@ckm/contracts';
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

let refreshPromise: Promise<string | null> | null = null;

async function executeRefresh(refreshToken: string, baseUrl: string): Promise<string | null> {
  const response = await fetch(`${baseUrl}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (!response.ok) {
    await clearRefreshToken();
    setAccessToken(null);
    emitLoggedOut();
    return null;
  }

  const data = (await response.json()) as AuthTokenResponse;
  setAccessToken(data.access_token);
  await setRefreshToken(data.refresh_token);
  return data.access_token;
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

    const storedRefreshToken = await getRefreshToken();
    if (!storedRefreshToken) {
      emitLoggedOut();
      return response;
    }

    if (!refreshPromise) {
      refreshPromise = executeRefresh(storedRefreshToken, options.baseUrl).finally(() => {
        refreshPromise = null;
      });
    }

    const newToken = await refreshPromise;
    if (!newToken) return response;

    const retryHeaders = new Headers(request.headers);
    retryHeaders.set('Authorization', `Bearer ${newToken}`);
    retryHeaders.set('X-Auth-Retry', '1');
    const retryRequest = new Request(request, { headers: retryHeaders });

    const retryResponse = await fetch(retryRequest);
    if (retryResponse.status === 401) {
      emitLoggedOut();
    }
    return retryResponse;
  },
};

export function createApiClient() {
  const client = createClient<paths>({
    baseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000',
  });

  client.use(authMiddleware);

  return client;
}

export const apiClient = createApiClient();
