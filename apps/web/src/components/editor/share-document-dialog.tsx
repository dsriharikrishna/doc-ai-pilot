'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Share2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

interface AclItem {
  id: string;
  permission: 'VIEWER' | 'COMMENTER' | 'EDITOR' | 'OWNER';
  user?: { id: string; fullName: string; email: string } | null;
  department?: { id: string; name: string } | null;
}

export function ShareDocumentDialog({
  documentId,
  acls,
  canShare,
}: {
  documentId: string;
  acls: AclItem[];
  canShare: boolean;
}) {
  const queryClient = useQueryClient();
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [permission, setPermission] = useState<
    'VIEWER' | 'COMMENTER' | 'EDITOR' | 'OWNER'
  >('EDITOR');

  const membersQuery = useQuery({
    queryKey: ['org', activeOrgId, 'members'],
    queryFn: () =>
      apiFetch<
        Array<{ user: { id: string; fullName: string; email: string } }>
      >('/orgs/members'),
    enabled: Boolean(activeOrgId) && canShare,
  });

  const shareMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/docs/${documentId}/share`, {
        method: 'POST',
        body: JSON.stringify({ userId: selectedUserId, permission }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doc', documentId] });
      setSelectedUserId('');
      toast.success('Sharing permissions updated');
    },
  });

  const removeMutation = useMutation({
    mutationFn: (aclId: string) =>
      apiFetch(`/docs/${documentId}/share/${aclId}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doc', documentId] });
      toast.success('Access removed');
    },
  });

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    toast.success('Document link copied');
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Share2 className="mr-1.5 h-3.5 w-3.5" />
          Share
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share Document</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {canShare && (
            <div className="flex gap-2">
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="flex-1 rounded-md border border-border bg-background px-2 py-1.5 text-sm"
              >
                <option value="">Select member...</option>
                {(membersQuery.data ?? []).map((m) => (
                  <option key={m.user.id} value={m.user.id}>
                    {m.user.fullName} ({m.user.email})
                  </option>
                ))}
              </select>
              <select
                value={permission}
                onChange={(e) =>
                  setPermission(e.target.value as typeof permission)
                }
                className="rounded-md border border-border bg-background px-2 py-1.5 text-xs"
              >
                <option value="VIEWER">Viewer</option>
                <option value="COMMENTER">Commenter</option>
                <option value="EDITOR">Editor</option>
                <option value="OWNER">Owner</option>
              </select>
              <Button
                size="sm"
                disabled={!selectedUserId || shareMutation.isPending}
                onClick={() => shareMutation.mutate()}
              >
                Add
              </Button>
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground">
              Explicit Access ({acls.length})
            </p>
            {acls.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Default workspace inheritance is active.
              </p>
            ) : (
              <div className="divide-y rounded-md border">
                {acls.map((acl) => (
                  <div
                    key={acl.id}
                    className="flex items-center justify-between px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-medium">
                        {acl.user?.fullName ?? acl.department?.name}
                      </span>{' '}
                      <span className="text-muted-foreground">
                        ({acl.permission})
                      </span>
                    </div>
                    {canShare && (
                      <button
                        type="button"
                        onClick={() => removeMutation.mutate(acl.id)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button variant="outline" size="sm" className="w-full" onClick={copyLink}>
            <Copy className="mr-1.5 h-3.5 w-3.5" />
            Copy Document Link
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
