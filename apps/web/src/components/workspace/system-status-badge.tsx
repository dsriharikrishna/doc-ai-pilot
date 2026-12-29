'use client';

import { useQuery } from '@tanstack/react-query';

interface HealthReadiness {
  status: 'ok' | 'degraded';
  timestamp: string;
  checks: {
    postgres: 'up' | 'down';
    redis: 'up' | 'down';
  };
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export function SystemStatusBadge() {
  const { data, isLoading, isError } = useQuery<HealthReadiness>({
    queryKey: ['health', 'ready'],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/health/ready`);
      if (!res.ok) {
        throw new Error('API degraded');
      }
      return res.json();
    },
    refetchInterval: 30_000,
    retry: false,
  });

  if (isLoading) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
        Checking API
      </span>
    );
  }

  const ok = !isError && data?.status === 'ok';
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
      title={
        data
          ? `Postgres: ${data.checks.postgres} | Redis: ${data.checks.redis}`
          : 'API unreachable'
      }
    >
      <span
        className={`h-2 w-2 rounded-full ${
          ok ? 'bg-emerald-500' : 'bg-red-500'
        }`}
      />
      {ok ? 'API Ready' : 'API Offline'}
    </span>
  );
}
