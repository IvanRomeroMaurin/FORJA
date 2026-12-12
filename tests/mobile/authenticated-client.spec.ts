import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import {
  ApiRequestError,
  type AuthTokenStore,
  createAuthenticatedApiClient,
} from '@mobile/shared/api/client';

const OkSchema = z.object({ ok: z.boolean() });

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('createAuthenticatedApiClient', () => {
  it('refresca el token automáticamente ante 401 con single-flight para peticiones concurrentes', async () => {
    let accessToken: string | null = 'expired-access';
    let refreshToken: string | null = 'refresh-1';

    const storage: AuthTokenStore = {
      getAccessToken: vi.fn(async () => accessToken),
      getRefreshToken: vi.fn(async () => refreshToken),
      saveTokens: vi.fn(async (nextAccess, nextRefresh) => {
        accessToken = nextAccess;
        refreshToken = nextRefresh;
      }),
      clearTokens: vi.fn(async () => {
        accessToken = null;
        refreshToken = null;
      }),
    };

    let refreshCalls = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1;
        return jsonResponse(200, {
          tokens: {
            accessToken: 'fresh-access',
            refreshToken: 'refresh-2',
            accessTokenExpiresInSec: 900,
          },
        });
      }

      const authHeader = (init?.headers as Record<string, string>)?.Authorization;
      if (authHeader === 'Bearer fresh-access') {
        return jsonResponse(200, { ok: true });
      }
      return jsonResponse(401, { message: 'Token expirado' });
    });

    const onSessionExpired = vi.fn();
    const client = createAuthenticatedApiClient({
      storage,
      onSessionExpired,
      fetchImpl: fetchMock as unknown as typeof fetch,
      getBaseUrl: () => 'http://api.test/api/v1',
    });

    const [first, second] = await Promise.all([
      client.request('/profile', OkSchema),
      client.request('/profile/weights', OkSchema),
    ]);

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(refreshCalls).toBe(1);
    expect(storage.saveTokens).toHaveBeenCalledWith('fresh-access', 'refresh-2');
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it('limpia tokens y dispara onSessionExpired cuando el refresh falla', async () => {
    const storage: AuthTokenStore = {
      getAccessToken: vi.fn(async () => 'expired-access'),
      getRefreshToken: vi.fn(async () => 'revoked-refresh'),
      saveTokens: vi.fn(),
      clearTokens: vi.fn(async () => undefined),
    };

    const fetchMock = vi.fn(async () => jsonResponse(401, { message: 'Sesión revocada' }));
    const onSessionExpired = vi.fn();

    const client = createAuthenticatedApiClient({
      storage,
      onSessionExpired,
      fetchImpl: fetchMock as unknown as typeof fetch,
      getBaseUrl: () => 'http://api.test/api/v1',
    });

    await expect(client.request('/profile', OkSchema)).rejects.toThrow(ApiRequestError);
    expect(storage.clearTokens).toHaveBeenCalledTimes(1);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('conserva tokens y no cierra sesión cuando el refresh falla por error temporal 503', async () => {
    const storage: AuthTokenStore = {
      getAccessToken: vi.fn(async () => 'expired-access'),
      getRefreshToken: vi.fn(async () => 'valid-refresh'),
      saveTokens: vi.fn(),
      clearTokens: vi.fn(async () => undefined),
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) {
        return jsonResponse(503, { message: 'Servicio temporalmente no disponible' });
      }
      return jsonResponse(401, { message: 'Token expirado' });
    });
    const onSessionExpired = vi.fn();

    const client = createAuthenticatedApiClient({
      storage,
      onSessionExpired,
      fetchImpl: fetchMock as unknown as typeof fetch,
      getBaseUrl: () => 'http://api.test/api/v1',
    });

    await expect(client.request('/profile', OkSchema)).rejects.toThrow(ApiRequestError);
    expect(storage.clearTokens).not.toHaveBeenCalled();
    expect(onSessionExpired).not.toHaveBeenCalled();
  });
});
