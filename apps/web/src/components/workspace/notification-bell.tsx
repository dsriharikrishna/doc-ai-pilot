'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { API_BASE_URL, apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  targetUrl: string | null;
  readAt: string | null;
  createdAt: string;
}

export function NotificationBell() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeOrgId, accessToken } = useAuthStore();
  const [open, setOpen] = useState(false);

  const notifQuery = useQuery({
    queryKey: ['notifications', activeOrgId],
    queryFn: () => apiFetch<NotificationItem[]>('/notifications'),
    enabled: Boolean(activeOrgId && accessToken),
  });

  useEffect(() => {
    if (!accessToken) return;
    const socket = io(`${API_BASE_URL}/notifications`, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
    });

    socket.on('notification:new', (item: NotificationItem) => {
      queryClient.invalidateQueries({ queryKey: ['notifications', activeOrgId] });
      toast.info(item.title);
    });

    return () => {
      socket.disconnect();
    };
  }, [accessToken, activeOrgId, queryClient]);

  const markReadMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', activeOrgId] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => apiFetch('/notifications/read-all', { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', activeOrgId] });
      toast.success('All notifications marked as read');
    },
  });

  const items = notifQuery.data ?? [];
  const unreadCount = items.filter((n) => n.readAt === null).length;

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Notifications"
        onClick={() => setOpen((o) => !o)}
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span
            data-testid="unread-notif-badge"
            className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground"
          >
            {unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div className="absolute right-0 top-11 z-40 w-[380px] rounded-lg border bg-card shadow-lg">
          <div className="flex items-center justify-between border-b px-4 py-2.5">
            <span className="text-sm font-semibold">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllMutation.mutate()}
                className="flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-[340px] divide-y overflow-y-auto">
            {items.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted-foreground">
                No notifications yet.
              </p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    if (!n.readAt) markReadMutation.mutate(n.id);
                    setOpen(false);
                    if (n.targetUrl) router.push(n.targetUrl);
                  }}
                  className="flex w-full items-start gap-2.5 px-4 py-3 text-left text-sm hover:bg-muted/50"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      n.readAt ? 'bg-transparent' : 'bg-primary'
                    }`}
                  />
                  <div className="flex-1">
                    <div className="font-medium">{n.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(n.createdAt).toLocaleString()}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
