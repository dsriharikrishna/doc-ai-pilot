'use client';

import { useEffect, useState } from 'react';
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { Toaster, toast } from 'sonner';
import { OfflineBanner } from '@/components/workspace/offline-banner';
import { useUIStore } from '@/stores/ui-store';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const theme = useUIStore((s) => s.theme);

  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
        queryCache: new QueryCache({
          onError: (error) => {
            toast.error(
              error instanceof Error ? error.message : 'Request failed',
            );
          },
        }),
        mutationCache: new MutationCache({
          onError: (error) => {
            toast.error(
              error instanceof Error ? error.message : 'Action failed',
            );
          },
        }),
      }),
  );

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    if (theme === 'system') {
      const prefersDark = window.matchMedia(
        '(prefers-color-scheme: dark)',
      ).matches;
      root.classList.add(prefersDark ? 'dark' : 'light');
    } else {
      root.classList.add(theme);
    }
  }, [theme]);

  return (
    <QueryClientProvider client={queryClient}>
      <OfflineBanner />
      {children}
      <Toaster richColors position="bottom-right" />
    </QueryClientProvider>
  );
}
