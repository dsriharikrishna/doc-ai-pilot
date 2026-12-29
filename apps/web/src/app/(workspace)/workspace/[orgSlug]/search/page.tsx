'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { FileText, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

interface SearchPageResponse {
  data: Array<{
    id: string;
    title: string;
    snippet: string | null;
    authorName: string;
    updatedAt: string;
  }>;
  meta: { nextCursor: string | null; hasMore: boolean };
}

function SearchContent() {
  const searchParams = useSearchParams();
  const { orgs, activeOrgId } = useAuthStore();
  const activeOrg = orgs.find((o) => o.id === activeOrgId) ?? orgs[0];
  const orgSlug = activeOrg?.slug ?? 'acme-corp';

  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [folderId, setFolderId] = useState(searchParams.get('folderId') ?? '');
  const [sort, setSort] = useState<'relevance' | 'updated' | 'created'>('relevance');

  const treeQuery = useQuery({
    queryKey: ['org', activeOrgId, 'tree'],
    queryFn: () =>
      apiFetch<{ folders: Array<{ id: string; name: string }> }>(
        '/folders/tree',
      ),
    enabled: Boolean(activeOrgId),
  });

  const resultsQuery = useInfiniteQuery({
    queryKey: ['search', 'page', activeOrgId, q, folderId, sort],
    initialPageParam: '' as string,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (folderId) params.set('folderId', folderId);
      params.set('sort', sort);
      params.set('limit', '10');
      if (pageParam) params.set('cursor', pageParam);
      return apiFetch<SearchPageResponse>(`/search?${params.toString()}`);
    },
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasMore ? (lastPage.meta.nextCursor ?? undefined) : undefined,
    enabled: Boolean(activeOrgId),
  });

  const allItems = resultsQuery.data?.pages.flatMap((p) => p.data) ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Search</h1>
        <p className="text-sm text-muted-foreground">
          Full-text search across documents you have permission to access.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by title, tags, or content..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="pl-8"
          />
        </div>

        <select
          value={folderId}
          onChange={(e) => setFolderId(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-3 text-sm"
        >
          <option value="">All Folders</option>
          {(treeQuery.data?.folders ?? []).map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="h-9 rounded-md border border-border bg-background px-3 text-sm"
        >
          <option value="relevance">Relevance</option>
          <option value="updated">Last Updated</option>
          <option value="created">Created Date</option>
        </select>
      </div>

      {resultsQuery.isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : allItems.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No matching documents found.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="divide-y rounded-lg border bg-card">
            {allItems.map((doc) => (
              <Link
                key={doc.id}
                href={`/workspace/${orgSlug}/docs/${doc.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-muted/40"
              >
                <div className="flex items-center gap-3">
                  <FileText className="h-4 w-4 text-primary" />
                  <div>
                    <div className="text-sm font-medium">{doc.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {doc.authorName} · Updated{' '}
                      {new Date(doc.updatedAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {resultsQuery.hasNextPage && (
            <Button
              variant="outline"
              className="w-full"
              disabled={resultsQuery.isFetchingNextPage}
              onClick={() => resultsQuery.fetchNextPage()}
            >
              {resultsQuery.isFetchingNextPage ? 'Loading...' : 'Load More'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchContent />
    </Suspense>
  );
}
