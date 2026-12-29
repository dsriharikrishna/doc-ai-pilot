'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { History, RotateCcw, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { useUIStore } from '@/stores/ui-store';

interface VersionItem {
  id: string;
  versionNumber: number;
  title: string;
  createdAt: string;
  createdBy: { fullName: string; email: string };
}

export function VersionHistorySheet({
  documentId,
  canEdit,
  onRestored,
}: {
  documentId: string;
  canEdit: boolean;
  onRestored: () => void;
}) {
  const queryClient = useQueryClient();
  const { rightDrawer, setRightDrawer } = useUIStore();
  const open = rightDrawer === 'history';

  const versionsQuery = useQuery({
    queryKey: ['doc', documentId, 'versions'],
    queryFn: () => apiFetch<VersionItem[]>(`/docs/${documentId}/versions`),
    enabled: open,
  });

  const snapshotMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/docs/${documentId}/versions`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doc', documentId, 'versions'] });
      toast.success('Version snapshot saved');
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (versionId: string) =>
      apiFetch(`/docs/${documentId}/versions/${versionId}/restore`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doc', documentId] });
      queryClient.invalidateQueries({ queryKey: ['doc', documentId, 'versions'] });
      toast.success('Version restored');
      onRestored();
    },
  });

  if (!open) return null;

  return (
    <aside className="fixed bottom-0 right-0 top-[52px] z-30 flex w-[340px] flex-col border-l bg-card shadow-lg">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <History className="h-4 w-4" />
          Version History
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close version history"
          onClick={() => setRightDrawer('none')}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {canEdit && (
        <div className="border-b p-3">
          <Button
            size="sm"
            className="w-full"
            disabled={snapshotMutation.isPending}
            onClick={() => snapshotMutation.mutate()}
          >
            <Save className="mr-1.5 h-3.5 w-3.5" />
            Save Snapshot Now
          </Button>
        </div>
      )}

      <div className="flex-1 divide-y overflow-y-auto">
        {(versionsQuery.data ?? []).map((v) => (
          <div key={v.id} className="space-y-1.5 p-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium">Version {v.versionNumber}</span>
              <span className="text-xs text-muted-foreground">
                {new Date(v.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              By {v.createdBy.fullName}
            </p>
            {canEdit && (
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                disabled={restoreMutation.isPending}
                onClick={() => restoreMutation.mutate(v.id)}
              >
                <RotateCcw className="mr-1 h-3 w-3" />
                Restore
              </Button>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
