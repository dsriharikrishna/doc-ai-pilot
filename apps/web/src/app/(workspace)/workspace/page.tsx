'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FilePlus, FileText, Sparkles, Star } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

interface DocSummary {
  id: string;
  title: string;
  icon: string | null;
  isFavorite: boolean;
  updatedAt: string;
  author: { fullName: string };
}

export default function WorkspacePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { orgs, activeOrgId } = useAuthStore();
  const activeOrg = orgs.find((o) => o.id === activeOrgId) ?? orgs[0];
  const orgSlug = activeOrg?.slug ?? 'acme-corp';

  const recentQuery = useQuery({
    queryKey: ['org', activeOrgId, 'docs', 'recent'],
    queryFn: () => apiFetch<DocSummary[]>('/docs?filter=recent'),
    enabled: Boolean(activeOrgId),
  });

  const templatesQuery = useQuery({
    queryKey: ['org', activeOrgId, 'docs', 'templates'],
    queryFn: () => apiFetch<DocSummary[]>('/docs?filter=templates'),
    enabled: Boolean(activeOrgId),
  });

  const createDocMutation = useMutation({
    mutationFn: (payload: { title: string; templateId?: string }) =>
      apiFetch<{ id: string }>('/docs', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'tree'] });
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'docs'] });
      toast.success('Document created');
      router.push(`/workspace/${orgSlug}/docs/${doc.id}`);
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Enterprise Knowledge Workspace
          </h1>
          <p className="text-sm text-muted-foreground">
            Create, collaborate, and organize knowledge across{' '}
            {activeOrg?.name ?? 'your organization'}.
          </p>
        </div>

        <Button
          disabled={createDocMutation.isPending}
          onClick={() =>
            createDocMutation.mutate({ title: 'Untitled Document' })
          }
        >
          <FilePlus className="mr-2 h-4 w-4" />
          New Document
        </Button>
      </div>

      {/* Starter Templates */}
      <section className="space-y-3">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
          <Sparkles className="h-4 w-4 text-primary" />
          Start from a Template
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {(templatesQuery.data ?? []).map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() =>
                createDocMutation.mutate({
                  title: `${tpl.title} — Draft`,
                  templateId: tpl.id,
                })
              }
              className="flex items-center justify-between rounded-lg border bg-card p-4 text-left hover:border-primary/50 hover:bg-muted/40"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{tpl.icon ?? '📄'}</span>
                <div>
                  <div className="text-sm font-medium">{tpl.title}</div>
                  <div className="text-xs text-muted-foreground">
                    Click to create from template
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Documents */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-muted-foreground">
          Recent Documents
        </h2>
        {recentQuery.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (recentQuery.data?.length ?? 0) === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            No documents yet. Click &ldquo;New Document&rdquo; to get started.
          </div>
        ) : (
          <div className="divide-y rounded-lg border bg-card">
            {recentQuery.data?.map((doc) => (
              <Link
                key={doc.id}
                href={`/workspace/${orgSlug}/docs/${doc.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-muted/40"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-primary" />
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-medium">
                      {doc.title}
                      {doc.isFavorite && (
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Updated {new Date(doc.updatedAt).toLocaleDateString()} ·{' '}
                      {doc.author.fullName}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
