import { describe, expect, it } from 'vitest';
import { getApiBaseUrl } from '@mobile/shared/api/client';

describe('mobile api-client', () => {
  it('retorna la URL por defecto cuando EXPO_PUBLIC_API_URL no está definida', () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    expect(getApiBaseUrl()).toBe('http://localhost:3000/api/v1');
  });
});
