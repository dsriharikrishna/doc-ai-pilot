'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { FileText, Folder, Search, Users } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

interface SearchResponse {
  data: Array<{
    id: string;
    title: string;
    snippet: string | null;
    authorName: string;
  }>;
  groups?: {
    folders: Array<{ id: string; name: string }>;
    members: Array<{
      role: string;
      user: { id: string; fullName: string; email: string };
    }>;
  };
}

function renderHighlightedSnippet(snippet: string) {
  const parts = snippet.split(/(\[\[.*?\]\])/g);
  return parts.map((part, idx) =>
    part.startsWith('[[') && part.endsWith(']]') ? (
      <mark key={idx} className="rounded bg-primary/20 px-0.5 text-foreground">
        {part.slice(2, -2)}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { orgs, activeOrgId } = useAuthStore();
  const activeOrg = orgs.find((o) => o.id === activeOrgId) ?? orgs[0];
  const orgSlug = activeOrg?.slug ?? 'acme-corp';

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 200);
    return () => clearTimeout(t);
  }, [query]);

  const searchQuery = useQuery({
    queryKey: ['search', 'palette', activeOrgId, debounced],
    queryFn: () =>
      apiFetch<SearchResponse>(
        `/search?q=${encodeURIComponent(debounced)}&includeGroups=true&limit=8`,
      ),
    enabled: open && Boolean(activeOrgId),
  });

  const docs = searchQuery.data?.data ?? [];
  const folders = searchQuery.data?.groups?.folders ?? [];
  const members = searchQuery.data?.groups?.members ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 overflow-hidden">
        <div className="flex items-center border-b px-3">
          <Search className="mr-2 h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            placeholder="Search documents, folders, and members..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="border-0 shadow-none focus-visible:ring-0"
          />
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2 space-y-3">
          {docs.length === 0 && folders.length === 0 && members.length === 0 ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              {searchQuery.isLoading ? 'Searching...' : 'No matching results.'}
            </p>
          ) : (
            <>
              {docs.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold uppercase text-muted-foreground">
                    Documents
                  </p>
                  {docs.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        router.push(`/workspace/${orgSlug}/docs/${d.id}`);
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm hover:bg-muted"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <FileText className="h-4 w-4 shrink-0 text-primary" />
                        <span className="truncate font-medium">
                          {renderHighlightedSnippet(d.snippet ?? d.title)}
                        </span>
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {d.authorName}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {folders.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold uppercase text-muted-foreground">
                    Folders
                  </p>
                  {folders.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        router.push(
                          `/workspace/${orgSlug}/search?folderId=${f.id}`,
                        );
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-muted"
                    >
                      <Folder className="h-4 w-4 text-primary" />
                      <span>{f.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {members.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[11px] font-semibold uppercase text-muted-foreground">
                    Members
                  </p>
                  {members.map((m) => (
                    <div
                      key={m.user.id}
                      className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs"
                    >
                      <span className="flex items-center gap-2">
                        <Users className="h-3.5 w-3.5 text-muted-foreground" />
                        <span className="font-medium">{m.user.fullName}</span>
                        <span className="text-muted-foreground">
                          {m.user.email}
                        </span>
                      </span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                        {m.role}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-between border-t bg-muted/40 px-3 py-2 text-xs">
          <span className="text-muted-foreground">
            Permission-aware PostgreSQL Full-Text Search
          </span>
          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              router.push(
                `/workspace/${orgSlug}/search?q=${encodeURIComponent(query)}`,
              );
            }}
            className="font-medium text-primary hover:underline"
          >
            Open full search &rarr;
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
