import { type ZodType, type ZodTypeDef } from 'zod';
import { RefreshResponseSchema } from '@forja/domain';

const DEFAULT_API_URL = 'http://localhost:3000/api/v1';

export function getApiBaseUrl(): string {
  return process.env.EXPO_PUBLIC_API_URL ?? DEFAULT_API_URL;
}

export class ApiRequestError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly errorCode?: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

export interface AuthTokenStore {
  getAccessToken(): Promise<string | null>;
  getRefreshToken(): Promise<string | null>;
  saveTokens(accessToken: string, refreshToken: string): Promise<void>;
  clearTokens(): Promise<void>;
}

export interface AuthenticatedApiClientOptions {
  storage: AuthTokenStore;
  onSessionExpired?: () => void;
  fetchImpl?: typeof fetch;
  getBaseUrl?: () => string;
}

export interface AuthenticatedRequestInit extends RequestInit {
  /** Si es `false`, omite el header Authorization y el reintento de refresh. Default: `true`. */
  auth?: boolean;
}

async function parseErrorBody(
  response: Response,
  path: string,
): Promise<{ message: string; errorCode?: string }> {
  try {
    const raw = (await response.json()) as { message?: unknown; error?: unknown; code?: unknown };
    const message =
      typeof raw.message === 'string' && raw.message.length > 0
        ? raw.message
        : `Error HTTP ${response.status} en ${path}`;
    const errorCode =
      typeof raw.error === 'string'
        ? raw.error
        : typeof raw.code === 'string'
          ? raw.code
          : undefined;
    return { message, errorCode };
  } catch {
    return { message: `Error HTTP ${response.status} en ${path}` };
  }
}

export async function apiFetch<T>(
  path: string,
  schema: ZodType<T, ZodTypeDef, unknown>,
  init?: RequestInit,
  fetchImpl: typeof fetch = fetch,
  baseUrl: string = getApiBaseUrl(),
): Promise<T> {
  const url = `${baseUrl}${path}`;
  const response = await fetchImpl(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const { message, errorCode } = await parseErrorBody(response, path);
    throw new ApiRequestError(response.status, message, errorCode);
  }

  const data: unknown = await response.json();
  return schema.parse(data);
}

/**
 * Crea un cliente HTTP con inyección automática de Bearer token y refresco
 * transparente ante HTTP 401. Usa single-flight (`refreshInFlight`) para evitar
 * múltiples `/auth/refresh` simultáneos que dispararían detección de reuso.
 */
export function createAuthenticatedApiClient(options: AuthenticatedApiClientOptions) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const resolveBaseUrl = options.getBaseUrl ?? getApiBaseUrl;
  let refreshInFlight: Promise<string | null> | null = null;

  async function runSingleFlightRefresh(): Promise<string | null> {
    if (refreshInFlight) {
      return refreshInFlight;
    }

    refreshInFlight = (async () => {
      const refreshToken = await options.storage.getRefreshToken();
      if (!refreshToken) {
        await options.storage.clearTokens();
        options.onSessionExpired?.();
        return null;
      }

      const response = await fetchImpl(`${resolveBaseUrl()}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        // Solo expiramos la sesión si el servidor rechaza el refresh (401/403).
        // Ante errores temporales 5xx o caída de red preservamos los tokens para seguir offline.
        if (response.status === 401 || response.status === 403) {
          await options.storage.clearTokens();
          options.onSessionExpired?.();
        }
        return null;
      }

      const raw: unknown = await response.json();
      const parsed = RefreshResponseSchema.parse(raw);
      await options.storage.saveTokens(parsed.tokens.accessToken, parsed.tokens.refreshToken);
      return parsed.tokens.accessToken;
    })().finally(() => {
      refreshInFlight = null;
    });

    return refreshInFlight;
  }

  async function executeRaw(path: string, init?: AuthenticatedRequestInit): Promise<Response> {
    const requireAuth = init?.auth !== false;
    const { auth: _auth, ...fetchInit } = init ?? {};
    const url = `${resolveBaseUrl()}${path}`;

    const buildHeaders = (accessToken: string | null): Record<string, string> => ({
      'Content-Type': 'application/json',
      ...(fetchInit.headers as Record<string, string> | undefined),
      ...(requireAuth && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    });

    const initialToken = requireAuth ? await options.storage.getAccessToken() : null;
    const firstResponse = await fetchImpl(url, {
      ...fetchInit,
      headers: buildHeaders(initialToken),
    });

    if (firstResponse.status !== 401 || !requireAuth) {
      return firstResponse;
    }

    const refreshedAccessToken = await runSingleFlightRefresh();
    if (!refreshedAccessToken) {
      return firstResponse;
    }

    return fetchImpl(url, {
      ...fetchInit,
      headers: buildHeaders(refreshedAccessToken),
    });
  }

  return {
    async request<T>(
      path: string,
      schema: ZodType<T, ZodTypeDef, unknown>,
      init?: AuthenticatedRequestInit,
    ): Promise<T> {
      const response = await executeRaw(path, init);
      if (!response.ok) {
        const { message, errorCode } = await parseErrorBody(response, path);
        throw new ApiRequestError(response.status, message, errorCode);
      }
      const data: unknown = await response.json();
      return schema.parse(data);
    },

    async requestVoid(path: string, init?: AuthenticatedRequestInit): Promise<void> {
      const response = await executeRaw(path, init);
      if (!response.ok) {
        const { message, errorCode } = await parseErrorBody(response, path);
        throw new ApiRequestError(response.status, message, errorCode);
      }
    },
  };
}
