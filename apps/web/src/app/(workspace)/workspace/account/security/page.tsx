'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Laptop, LogOut, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api-client';

interface SessionRow {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
}

export default function AccountSecurityPage() {
  const queryClient = useQueryClient();

  const sessionsQuery = useQuery({
    queryKey: ['auth', 'sessions'],
    queryFn: () => apiFetch<SessionRow[]>('/auth/sessions'),
  });

  const revokeOneMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/auth/sessions/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
      toast.success('Session revoked');
    },
  });

  const revokeOthersMutation = useMutation({
    mutationFn: () => apiFetch('/auth/sessions', { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
      toast.success('Logged out of all other devices');
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <KeyRound className="h-5 w-5 text-primary" />
            Account Security &amp; Sessions
          </h1>
          <p className="text-sm text-muted-foreground">
            Inspect active refresh-token sessions and revoke untrusted devices.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={revokeOthersMutation.isPending}
          onClick={() => revokeOthersMutation.mutate()}
        >
          <LogOut className="mr-2 h-4 w-4" />
          Log out all other devices
        </Button>
      </div>

      {sessionsQuery.isLoading ? (
        <Skeleton className="h-28 w-full" />
      ) : (sessionsQuery.data?.length ?? 0) === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No active sessions found.
        </div>
      ) : (
        <div className="divide-y rounded-lg border bg-card">
          {sessionsQuery.data?.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <Laptop className="h-4 w-4 shrink-0 text-primary" />
                <div className="truncate">
                  <div className="truncate font-medium">
                    {s.userAgent ?? 'Browser Session'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    IP: {s.ipAddress ?? 'unknown'} · Signed in{' '}
                    {new Date(s.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                disabled={revokeOneMutation.isPending}
                onClick={() => revokeOneMutation.mutate(s.id)}
              >
                <Trash2 className="mr-1 h-3.5 w-3.5" />
                Revoke
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
