'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronRight,
  FilePlus,
  FileText,
  Folder,
  FolderPlus,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

export interface TreeFolder {
  id: string;
  name: string;
  parentId: string | null;
}

export interface TreeDoc {
  id: string;
  title: string;
  icon: string | null;
  folderId: string | null;
  isFavorite: boolean;
}

export function FolderTree() {
  const router = useRouter();
  const params = useParams<{ docId?: string }>();
  const queryClient = useQueryClient();
  const { orgs, activeOrgId } = useAuthStore();
  const activeOrg = orgs.find((o) => o.id === activeOrgId) ?? orgs[0];
  const orgSlug = activeOrg?.slug ?? 'acme-corp';

  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const treeQuery = useQuery({
    queryKey: ['org', activeOrgId, 'tree'],
    queryFn: () =>
      apiFetch<{ folders: TreeFolder[]; documents: TreeDoc[] }>(
        '/folders/tree',
      ),
    enabled: Boolean(activeOrgId),
  });

  const createFolderMutation = useMutation({
    mutationFn: (name: string) =>
      apiFetch<TreeFolder>('/folders', {
        method: 'POST',
        body: JSON.stringify({ name }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'tree'] });
      toast.success('Folder created');
    },
  });

  const createDocMutation = useMutation({
    mutationFn: (folderId?: string) =>
      apiFetch<{ id: string }>('/docs', {
        method: 'POST',
        body: JSON.stringify({ title: 'Untitled Document', folderId }),
      }),
    onSuccess: (doc) => {
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'tree'] });
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'docs'] });
      router.push(`/workspace/${orgSlug}/docs/${doc.id}`);
    },
  });

  const deleteDocMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/docs/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'tree'] });
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'docs'] });
      toast.success('Moved to Trash');
    },
  });

  const handleNewFolder = () => {
    const name = window.prompt('Folder name');
    if (name?.trim()) {
      createFolderMutation.mutate(name.trim());
    }
  };

  const renderFolder = (folder: TreeFolder) => {
    const isOpen = expanded[folder.id] ?? true;
    const childFolders = (treeQuery.data?.folders ?? []).filter(
      (f) => f.parentId === folder.id,
    );
    const childDocs = (treeQuery.data?.documents ?? []).filter(
      (d) => d.folderId === folder.id,
    );

    return (
      <div key={folder.id} className="space-y-0.5">
        <div className="group flex items-center justify-between rounded px-1.5 py-1 text-sm hover:bg-muted">
          <button
            type="button"
            onClick={() =>
              setExpanded((prev) => ({ ...prev, [folder.id]: !isOpen }))
            }
            className="flex flex-1 items-center gap-1.5 truncate text-left"
          >
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            )}
            <Folder className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">{folder.name}</span>
          </button>
          <button
            type="button"
            title="New document in folder"
            aria-label={`New document in ${folder.name}`}
            onClick={() => createDocMutation.mutate(folder.id)}
            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground"
          >
            <FilePlus className="h-3.5 w-3.5" />
          </button>
        </div>
        {isOpen && (
          <div className="ml-3 space-y-0.5 border-l pl-2">
            {childFolders.map(renderFolder)}
            {childDocs.map(renderDoc)}
          </div>
        )}
      </div>
    );
  };

  const renderDoc = (doc: TreeDoc) => {
    const active = params?.docId === doc.id;
    return (
      <div
        key={doc.id}
        className={`group flex items-center justify-between rounded px-1.5 py-1 text-sm ${
          active
            ? 'bg-primary/10 font-medium text-primary'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        }`}
      >
        <Link
          href={`/workspace/${orgSlug}/docs/${doc.id}`}
          onMouseEnter={() =>
            queryClient.prefetchQuery({
              queryKey: ['doc', doc.id],
              queryFn: () => apiFetch(`/docs/${doc.id}`),
              staleTime: 30_000,
            })
          }
          className="flex flex-1 items-center gap-1.5 truncate"
        >
          <FileText className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{doc.title}</span>
        </Link>
        <button
          type="button"
          title="Move to Trash"
          aria-label={`Delete ${doc.title}`}
          onClick={() => deleteDocMutation.mutate(doc.id)}
          className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    );
  };

  const rootFolders = (treeQuery.data?.folders ?? []).filter(
    (f) => f.parentId === null,
  );
  const rootDocs = (treeQuery.data?.documents ?? []).filter(
    (d) => d.folderId === null,
  );

  return (
    <div className="space-y-2 pt-2">
      <div className="flex items-center justify-between px-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Documents
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="New folder"
            title="New folder"
            onClick={handleNewFolder}
            className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="New document"
            title="New document"
            onClick={() => createDocMutation.mutate(undefined)}
            className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <FilePlus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {treeQuery.isLoading ? (
        <div className="space-y-1.5 px-2">
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-3/5" />
        </div>
      ) : (
        <div className="space-y-0.5">
          {rootFolders.map(renderFolder)}
          {rootDocs.map(renderDoc)}
          {rootFolders.length === 0 && rootDocs.length === 0 && (
            <p className="px-2 text-xs text-muted-foreground">
              No documents yet.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
