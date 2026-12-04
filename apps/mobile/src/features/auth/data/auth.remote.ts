import {
  type AuthResponse,
  AuthResponseSchema,
  type LoginRequest,
  type LogoutRequest,
  type MeResponse,
  MeResponseSchema,
  type RegisterRequest,
} from '@forja/domain';
import { apiClient } from '@/shared/api/authenticated-client';

export const authRemote = {
  register(input: RegisterRequest): Promise<AuthResponse> {
    return apiClient.request('/auth/register', AuthResponseSchema, {
      method: 'POST',
      auth: false,
      body: JSON.stringify(input),
    });
  },

  login(input: LoginRequest): Promise<AuthResponse> {
    return apiClient.request('/auth/login', AuthResponseSchema, {
      method: 'POST',
      auth: false,
      body: JSON.stringify(input),
    });
  },

  logout(input: LogoutRequest): Promise<void> {
    return apiClient.requestVoid('/auth/logout', {
      method: 'POST',
      auth: false,
      body: JSON.stringify(input),
    });
  },

  me(): Promise<MeResponse> {
    return apiClient.request('/auth/me', MeResponseSchema, {
      method: 'GET',
      auth: true,
    });
  },
};
