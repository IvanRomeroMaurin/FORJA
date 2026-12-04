import { authTokenStorage } from '../storage/secure-storage';
import { createAuthenticatedApiClient } from './client';

let onSessionExpiredHandler: (() => void) | undefined;

export function setOnSessionExpiredHandler(handler: () => void): void {
  onSessionExpiredHandler = handler;
}

export const apiClient = createAuthenticatedApiClient({
  storage: authTokenStorage,
  onSessionExpired: () => {
    onSessionExpiredHandler?.();
  },
});
