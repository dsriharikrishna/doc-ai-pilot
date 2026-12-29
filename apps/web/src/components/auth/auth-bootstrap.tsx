'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { apiFetch, silentRefresh } from '@/lib/api-client';
import { OrgSummary, useAuthStore } from '@/stores/auth-store';

export function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { accessToken, setOrgs } = useAuthStore();
  const [ready, setReady] = useState(Boolean(accessToken));

  useEffect(() => {
    let cancelled = false;

    async function init() {
      let token = useAuthStore.getState().accessToken;
      if (!token) {
        token = await silentRefresh();
      }
      if (!token) {
        if (!cancelled) {
          const next = encodeURIComponent(pathname || '/workspace');
          router.replace(`/login?next=${next}`);
        }
        return;
      }

      try {
        const orgs = await apiFetch<OrgSummary[]>('/orgs', {
          skipAuthRedirect: true,
        });
        if (!cancelled) {
          setOrgs(orgs);
          setReady(true);
        }
      } catch {
        if (!cancelled) {
          router.replace('/login');
        }
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [pathname, router, setOrgs]);

  if (!ready) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Loading workspace session...
      </div>
    );
  }

  return <>{children}</>;
}
