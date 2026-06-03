import { setAccessToken } from '@/api/client';
import { getRefreshToken, setRefreshToken, clearRefreshToken } from '@/auth/tokenStorage';
import type { AuthTokenResponse } from '@ckm/contracts';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000';

/**
 * Runs once at app startup (before the router initialises) so that
 * getAccessToken() is populated by the time beforeLoad guards fire.
 */
export async function attemptSilentRefreshOnBoot(): Promise<void> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return;

  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });

  if (!response.ok) {
    await clearRefreshToken();
    return;
  }

  const data = (await response.json()) as AuthTokenResponse;
  setAccessToken(data.access_token);
  await setRefreshToken(data.refresh_token);
}
