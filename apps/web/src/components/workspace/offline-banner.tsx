'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { WifiOff } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);

    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  const healthQuery = useQuery({
    queryKey: ['health', 'banner'],
    queryFn: async () => {
      const res = await fetch(`${API_URL}/health/live`);
      if (!res.ok) throw new Error('API degraded');
      return true;
    },
    refetchInterval: 30_000,
    retry: 1,
    enabled: !offline,
  });

  if (!offline && !healthQuery.isError) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 bg-amber-500/15 px-4 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300"
    >
      <WifiOff className="h-3.5 w-3.5" />
      {offline
        ? 'You are offline. Changes will sync automatically when your connection is restored.'
        : 'API connection degraded — attempting to reconnect...'}
    </div>
  );
}
