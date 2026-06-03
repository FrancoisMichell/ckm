import { describe, it, expect } from 'vitest';
import type { AuthMeResponse } from '@ckm/contracts';

const API_BASE = 'http://localhost:3000';

describe('MSW handler — GET /auth/me', () => {
  it('intercepts the request and returns the mocked user shape', async () => {
    const response = await fetch(`${API_BASE}/auth/me`);
    expect(response.status).toBe(200);

    const data: AuthMeResponse = await response.json();

    expect(data).toMatchObject<AuthMeResponse>({
      id: expect.any(String) as string,
      registry: expect.any(String) as string,
      name: expect.any(String) as string,
      role: expect.any(String) as string,
    });

    expect(data.id).toBeTruthy();
    expect(data.registry).toBeTruthy();
    expect(data.name).toBeTruthy();
    expect(data.role).toBeTruthy();
  });

  it('the mocked shape satisfies the AuthMeResponse contract type', async () => {
    const response = await fetch(`${API_BASE}/auth/me`);
    const data = (await response.json()) as AuthMeResponse;

    const id: string = data.id;
    const registry: string = data.registry;
    const name: string = data.name;
    const role: string = data.role;

    expect(id).toBe('user-uuid-001');
    expect(registry).toBe('0001');
    expect(name).toBe('Professor Teste');
    expect(role).toBe('teacher');
  });
});
