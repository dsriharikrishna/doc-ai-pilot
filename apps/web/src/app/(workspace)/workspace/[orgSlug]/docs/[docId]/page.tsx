'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { History, MessageSquare, Paperclip, Sparkles, Star } from 'lucide-react';
import { toast } from 'sonner';
import * as Y from 'yjs';
import {
  AI_FEATURE_ENABLED,
  AIAssistantSheet,
} from '@/components/editor/ai-assistant-sheet';
import { AttachmentsSheet } from '@/components/editor/attachments-sheet';
import { CommentsSheet } from '@/components/editor/comments-sheet';
import { DocumentEditor } from '@/components/editor/document-editor';
import { ShareDocumentDialog } from '@/components/editor/share-document-dialog';
import { VersionHistorySheet } from '@/components/editor/version-history-sheet';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api-client';
import {
  CollabConnectionStatus,
  CollaboratorPresence,
  colorForUser,
  YjsSocketProvider,
} from '@/lib/yjs-socket-provider';
import { useAuthStore } from '@/stores/auth-store';
import { useUIStore } from '@/stores/ui-store';

interface DocumentDetail {
  id: string;
  title: string;
  contentJson: Record<string, unknown>;
  version: number;
  isFavorite: boolean;
  permission: 'VIEWER' | 'COMMENTER' | 'EDITOR' | 'OWNER';
  acls: Array<{
    id: string;
    permission: 'VIEWER' | 'COMMENTER' | 'EDITOR' | 'OWNER';
    user?: { id: string; fullName: string; email: string } | null;
    department?: { id: string; name: string } | null;
  }>;
}

export default function DocumentDetailPage() {
  const { docId } = useParams<{ docId: string }>();
  const queryClient = useQueryClient();
  const { activeOrgId, accessToken, user } = useAuthStore();
  const setRightDrawer = useUIStore((s) => s.setRightDrawer);

  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'error'>('saved');
  const [collabStatus, setCollabStatus] =
    useState<CollabConnectionStatus>('connecting');
  const [collaborators, setCollaborators] = useState<CollaboratorPresence[]>([]);
  const [editorKey, setEditorKey] = useState(0);

  const docQuery = useQuery({
    queryKey: ['doc', docId],
    queryFn: () => apiFetch<DocumentDetail>(`/docs/${docId}`),
    enabled: Boolean(activeOrgId && docId),
  });

  const aiStatusQuery = useQuery({
    queryKey: ['ai-status'],
    queryFn: () => apiFetch<{ enabled: boolean }>('/ai/status'),
    enabled: Boolean(activeOrgId),
  });
  const aiEnabled = AI_FEATURE_ENABLED || aiStatusQuery.data?.enabled === true;

  const ydoc = useMemo(() => new Y.Doc(), [docId, editorKey]);
  const [provider, setProvider] = useState<YjsSocketProvider | null>(null);

  const userName = user?.fullName ?? user?.email ?? 'Collaborator';
  const userColor = colorForUser(user?.id ?? userName);

  useEffect(() => {
    if (!docId || !activeOrgId || !accessToken) return;

    const p = new YjsSocketProvider({
      documentId: docId,
      organizationId: activeOrgId,
      token: accessToken,
      userName,
      userColor,
      doc: ydoc,
      onStatusChange: setCollabStatus,
      onPresenceChange: setCollaborators,
    });
    setProvider(p);

    return () => {
      p.destroy();
      setProvider(null);
    };
  }, [docId, activeOrgId, accessToken, userName, userColor, ydoc]);

  const updateMutation = useMutation({
    mutationFn: (payload: {
      title?: string;
      contentJson?: Record<string, unknown>;
      isFavorite?: boolean;
      expectedVersion?: number;
    }) =>
      apiFetch<DocumentDetail>(`/docs/${docId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onMutate: () => setSaveState('saving'),
    onSuccess: (updated) => {
      queryClient.setQueryData(['doc', docId], (prev: DocumentDetail | undefined) =>
        prev ? { ...prev, ...updated } : prev,
      );
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'tree'] });
      setSaveState('saved');
    },
    onError: (err) => {
      setSaveState('error');
      toast.error(err instanceof Error ? err.message : 'Save failed');
    },
  });

  if (docQuery.isLoading || !docQuery.data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-[420px] w-full" />
      </div>
    );
  }

  const doc = docQuery.data;
  const canEdit = doc.permission === 'EDITOR' || doc.permission === 'OWNER';
  const canComment = doc.permission !== 'VIEWER';
  const canShare = doc.permission === 'OWNER';
  const visibleCollabs = collaborators.slice(0, 4);
  const overflowCount = Math.max(0, collaborators.length - 4);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Live Collaboration Status Pill */}
          <span
            data-testid="collab-status-pill"
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                collabStatus === 'connected'
                  ? 'bg-emerald-500'
                  : collabStatus === 'reconnecting' || collabStatus === 'connecting'
                    ? 'animate-pulse bg-amber-400'
                    : 'bg-red-500'
              }`}
            />
            {collabStatus === 'connected'
              ? 'Connected'
              : collabStatus === 'reconnecting'
                ? 'Reconnecting...'
                : collabStatus === 'connecting'
                  ? 'Connecting...'
                  : 'Offline — edits buffered locally'}
          </span>

          <span className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
            {saveState === 'saving'
              ? 'Saving...'
              : saveState === 'error'
                ? 'Save failed — Retry'
                : `Saved (v${doc.version})`}
          </span>
          {!canEdit && (
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">
              Read-only ({doc.permission})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Active Collaborators AvatarGroup */}
          {visibleCollabs.length > 0 && (
            <div
              data-testid="presence-avatars"
              className="flex -space-x-1.5 pr-1"
            >
              {visibleCollabs.map((c) => (
                <div
                  key={c.clientId}
                  title={`${c.name} · Editing`}
                  style={{ backgroundColor: c.color }}
                  className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-background text-[10px] font-bold text-white"
                >
                  {c.name.charAt(0).toUpperCase()}
                </div>
              ))}
              {overflowCount > 0 && (
                <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-background bg-muted text-[10px] font-semibold">
                  +{overflowCount}
                </div>
              )}
            </div>
          )}

          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle favorite"
            disabled={!canEdit}
            onClick={() =>
              updateMutation.mutate({ isFavorite: !doc.isFavorite })
            }
          >
            <Star
              className={`h-4 w-4 ${
                doc.isFavorite ? 'fill-amber-400 text-amber-400' : ''
              }`}
            />
          </Button>
          <ShareDocumentDialog
            documentId={doc.id}
            acls={doc.acls}
            canShare={canShare}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRightDrawer('comments')}
          >
            <MessageSquare className="mr-1.5 h-3.5 w-3.5" />
            Comments
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRightDrawer('files')}
          >
            <Paperclip className="mr-1.5 h-3.5 w-3.5" />
            Files
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRightDrawer('history')}
          >
            <History className="mr-1.5 h-3.5 w-3.5" />
            History
          </Button>
          {aiEnabled && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRightDrawer('ai')}
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5 text-primary" />
              AI
            </Button>
          )}
        </div>
      </div>

      <input
        type="text"
        defaultValue={doc.title}
        disabled={!canEdit}
        aria-label="Document title"
        onBlur={(e) => {
          const val = e.target.value.trim();
          if (val && val !== doc.title) {
            updateMutation.mutate({ title: val });
          }
        }}
        className="w-full bg-transparent text-3xl font-bold tracking-tight focus:outline-none disabled:opacity-80"
      />

      {provider ? (
        <DocumentEditor
          key={`${doc.id}-${editorKey}`}
          initialContent={doc.contentJson}
          editable={canEdit}
          ydoc={ydoc}
          provider={provider}
          userName={userName}
          userColor={userColor}
          onDebouncedChange={(contentJson) =>
            updateMutation.mutate({ contentJson })
          }
        />
      ) : (
        <Skeleton className="h-[420px] w-full" />
      )}

      <VersionHistorySheet
        documentId={doc.id}
        canEdit={canEdit}
        onRestored={() => setEditorKey((k) => k + 1)}
      />
      <CommentsSheet documentId={doc.id} canComment={canComment} />
      <AttachmentsSheet documentId={doc.id} canEdit={canEdit} />
      <AIAssistantSheet
        documentId={doc.id}
        contentText={JSON.stringify(doc.contentJson)}
        aiEnabled={aiEnabled}
        onInsertText={
          canEdit
            ? (text) => {
                const fragment = ydoc.getXmlFragment('default');
                const paragraph = new Y.XmlElement('paragraph');
                paragraph.insert(0, [new Y.XmlText(text)]);
                fragment.insert(fragment.length, [paragraph]);
              }
            : undefined
        }
      />
    </div>
  );
}
