'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, MessageSquare, RotateCcw, Send, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { useUIStore } from '@/stores/ui-store';

interface CommentReply {
  id: string;
  body: string;
  createdAt: string;
  author: { id: string; fullName: string; email: string };
}

interface CommentThread {
  id: string;
  body: string;
  isResolved: boolean;
  createdAt: string;
  author: { id: string; fullName: string; email: string };
  replies: CommentReply[];
}

function renderWithMentions(text: string) {
  const parts = text.split(/(@[a-zA-Z0-9._+-]+(?:@[a-zA-Z0-9.-]+)?)/g);
  return parts.map((part, idx) =>
    part.startsWith('@') ? (
      <span
        key={idx}
        className="rounded bg-primary/15 px-1 font-medium text-primary"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    ),
  );
}

export function CommentsSheet({
  documentId,
  canComment,
}: {
  documentId: string;
  canComment: boolean;
}) {
  const queryClient = useQueryClient();
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const { rightDrawer, setRightDrawer } = useUIStore();
  const open = rightDrawer === 'comments';

  const [tab, setTab] = useState<'open' | 'resolved'>('open');
  const [newBody, setNewBody] = useState('');
  const [replyTarget, setReplyTarget] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [showMentions, setShowMentions] = useState(false);

  const commentsQuery = useQuery({
    queryKey: ['doc', documentId, 'comments'],
    queryFn: () => apiFetch<CommentThread[]>(`/docs/${documentId}/comments`),
    enabled: Boolean(activeOrgId && documentId),
  });

  const membersQuery = useQuery({
    queryKey: ['org', activeOrgId, 'members'],
    queryFn: () =>
      apiFetch<Array<{ user: { id: string; fullName: string; email: string } }>>(
        '/orgs/members',
      ),
    enabled: open && Boolean(activeOrgId),
  });

  const createMutation = useMutation({
    mutationFn: (payload: { body: string; parentId?: string }) =>
      apiFetch(`/docs/${documentId}/comments`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doc', documentId, 'comments'] });
      setNewBody('');
      setReplyBody('');
      setReplyTarget(null);
      setShowMentions(false);
      toast.success('Comment posted');
    },
  });

  const resolveMutation = useMutation({
    mutationFn: ({ id, isResolved }: { id: string; isResolved: boolean }) =>
      apiFetch(`/comments/${id}/resolve`, {
        method: 'PATCH',
        body: JSON.stringify({ isResolved }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['doc', documentId, 'comments'] });
    },
  });

  if (!open) return null;

  const threads = (commentsQuery.data ?? []).filter((c) =>
    tab === 'open' ? !c.isResolved : c.isResolved,
  );

  const handleBodyChange = (val: string) => {
    setNewBody(val);
    setShowMentions(val.endsWith('@'));
  };

  const insertMention = (email: string) => {
    setNewBody((prev) => `${prev}${email} `);
    setShowMentions(false);
  };

  return (
    <aside className="fixed bottom-0 right-0 top-[52px] z-30 flex w-[360px] flex-col border-l bg-card shadow-lg">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <MessageSquare className="h-4 w-4" />
          Comments
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close comments"
          onClick={() => setRightDrawer('none')}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex gap-2 border-b px-3 py-2">
        <Button
          variant={tab === 'open' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('open')}
        >
          Open ({(commentsQuery.data ?? []).filter((c) => !c.isResolved).length})
        </Button>
        <Button
          variant={tab === 'resolved' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setTab('resolved')}
        >
          Resolved (
          {(commentsQuery.data ?? []).filter((c) => c.isResolved).length})
        </Button>
      </div>

      {canComment && (
        <div className="relative border-b p-3 space-y-2">
          <div className="flex gap-2">
            <Input
              placeholder="Add a comment... (type @ to mention)"
              value={newBody}
              onChange={(e) => handleBodyChange(e.target.value)}
            />
            <Button
              size="icon"
              aria-label="Post comment"
              disabled={!newBody.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate({ body: newBody })}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          {showMentions && (membersQuery.data?.length ?? 0) > 0 && (
            <div className="absolute left-3 right-3 top-14 z-20 rounded-md border bg-card p-1 shadow-md">
              {membersQuery.data?.map((m) => (
                <button
                  key={m.user.id}
                  type="button"
                  onClick={() => insertMention(m.user.email)}
                  className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs hover:bg-muted"
                >
                  <span className="font-medium">{m.user.fullName}</span>
                  <span className="text-muted-foreground">{m.user.email}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex-1 divide-y overflow-y-auto">
        {threads.length === 0 ? (
          <p className="p-6 text-center text-xs text-muted-foreground">
            No {tab} comment threads.
          </p>
        ) : (
          threads.map((thread) => (
            <div key={thread.id} className="space-y-2 p-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-medium">{thread.author.fullName}</span>
                  <span className="ml-2 text-xs text-muted-foreground">
                    {new Date(thread.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                {canComment && (
                  <button
                    type="button"
                    title={thread.isResolved ? 'Reopen thread' : 'Resolve thread'}
                    onClick={() =>
                      resolveMutation.mutate({
                        id: thread.id,
                        isResolved: !thread.isResolved,
                      })
                    }
                    className="text-xs text-muted-foreground hover:text-primary"
                  >
                    {thread.isResolved ? (
                      <RotateCcw className="h-3.5 w-3.5" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </div>

              <p className="text-sm">{renderWithMentions(thread.body)}</p>

              {thread.replies.length > 0 && (
                <div className="ml-3 space-y-1.5 border-l pl-2.5">
                  {thread.replies.map((r) => (
                    <div key={r.id} className="text-xs">
                      <span className="font-medium">{r.author.fullName}: </span>
                      <span>{renderWithMentions(r.body)}</span>
                    </div>
                  ))}
                </div>
              )}

              {canComment && (
                <div>
                  {replyTarget === thread.id ? (
                    <div className="flex gap-1.5 pt-1">
                      <Input
                        placeholder="Write a reply..."
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        className="h-7 text-xs"
                      />
                      <Button
                        size="sm"
                        className="h-7 text-xs"
                        disabled={!replyBody.trim() || createMutation.isPending}
                        onClick={() =>
                          createMutation.mutate({
                            body: replyBody,
                            parentId: thread.id,
                          })
                        }
                      >
                        Reply
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReplyTarget(thread.id)}
                      className="text-xs text-muted-foreground hover:underline"
                    >
                      Reply
                    </button>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
