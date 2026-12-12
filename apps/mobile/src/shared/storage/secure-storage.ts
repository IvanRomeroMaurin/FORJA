import * as SecureStore from 'expo-secure-store';
import {
  type AuthUser,
  AuthUserSchema,
  type ProfileOverviewResponse,
  ProfileOverviewResponseSchema,
} from '@forja/domain';

const ACCESS_TOKEN_KEY = 'forja.auth.access_token';
const REFRESH_TOKEN_KEY = 'forja.auth.refresh_token';
const CACHED_USER_KEY = 'forja.auth.cached_user';
const CACHED_PROFILE_OVERVIEW_KEY = 'forja.profile.cached_overview';

export const authTokenStorage = {
  async getAccessToken(): Promise<string | null> {
    return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  },
  async getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },
  async saveTokens(accessToken: string, refreshToken: string): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  },
  async clearTokens(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
  },
};

export const authUserCache = {
  async get(): Promise<AuthUser | null> {
    try {
      const raw = await SecureStore.getItemAsync(CACHED_USER_KEY);
      if (!raw) {
        return null;
      }
      const parsed = AuthUserSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  },
  async save(user: AuthUser): Promise<void> {
    try {
      await SecureStore.setItemAsync(CACHED_USER_KEY, JSON.stringify(user));
    } catch {
      // Cache offline best-effort: no bloquea login si falla la escritura.
    }
  },
  async clear(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(CACHED_USER_KEY);
    } catch {
      // Ignora errores de limpieza en almacenamiento local.
    }
  },
};

export const profileOverviewCache = {
  async get(): Promise<ProfileOverviewResponse | null> {
    try {
      const raw = await SecureStore.getItemAsync(CACHED_PROFILE_OVERVIEW_KEY);
      if (!raw) {
        return null;
      }
      const parsed = ProfileOverviewResponseSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : null;
    } catch {
      return null;
    }
  },
  async save(overview: ProfileOverviewResponse): Promise<void> {
    try {
      await SecureStore.setItemAsync(CACHED_PROFILE_OVERVIEW_KEY, JSON.stringify(overview));
    } catch {
      // Cache offline best-effort: no bloquea la lectura remota.
    }
  },
  async clear(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(CACHED_PROFILE_OVERVIEW_KEY);
    } catch {
      // Ignora errores de limpieza en almacenamiento local.
    }
  },
};
