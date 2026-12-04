import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // En modo offline-first los datos locales son la fuente inmediata;
      // evitamos reintentos agresivos cuando no hay conectividad en el gimnasio.
      retry: 1,
      staleTime: 30_000,
    },
  },
});
