import { useEffect } from 'react';
import { setOnSessionExpiredHandler } from '@/shared/api/authenticated-client';
import { queryClient } from '@/shared/api/query-client';
import { bootstrapAuthSession } from '../data/auth.session';
import { useAuthStore } from '../store/auth.store';

export function useAuthBootstrap() {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    setOnSessionExpiredHandler(() => {
      queryClient.clear();
      useAuthStore.getState().setUnauthenticated();
    });

    void bootstrapAuthSession();
  }, []);

  return { status, user };
}
