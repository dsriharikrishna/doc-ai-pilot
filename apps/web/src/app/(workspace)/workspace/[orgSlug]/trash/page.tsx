'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

interface TrashedDoc {
  id: string;
  title: string;
  deletedAt: string;
}

export default function TrashPage() {
  const queryClient = useQueryClient();
  const activeOrgId = useAuthStore((s) => s.activeOrgId);

  const trashQuery = useQuery({
    queryKey: ['org', activeOrgId, 'docs', 'trash'],
    queryFn: () => apiFetch<TrashedDoc[]>('/docs?filter=trash'),
    enabled: Boolean(activeOrgId),
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/docs/${id}/restore`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'docs'] });
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'tree'] });
      toast.success('Document restored');
    },
  });

  const deleteForeverMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/docs/${id}?permanent=true`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'docs'] });
      toast.success('Document permanently deleted');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Trash</h1>
        <p className="text-sm text-muted-foreground">
          Restore soft-deleted documents or delete them permanently.
        </p>
      </div>

      {trashQuery.isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : (trashQuery.data?.length ?? 0) === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          <Trash2 className="mx-auto mb-2 h-6 w-6" />
          Trash is empty.
        </div>
      ) : (
        <div className="divide-y rounded-lg border bg-card">
          {trashQuery.data?.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between px-4 py-3 text-sm"
            >
              <div>
                <div className="font-medium">{doc.title}</div>
                <div className="text-xs text-muted-foreground">
                  Deleted {new Date(doc.deletedAt).toLocaleString()}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => restoreMutation.mutate(doc.id)}
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  Restore
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => deleteForeverMutation.mutate(doc.id)}
                >
                  Delete Forever
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
