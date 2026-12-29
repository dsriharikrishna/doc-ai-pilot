'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Copy, Database, Send, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { useUIStore } from '@/stores/ui-store';

export const AI_FEATURE_ENABLED =
  process.env.NEXT_PUBLIC_AI_ENABLED === 'true';

export function AIAssistantSheet({
  documentId,
  contentText,
  aiEnabled,
  onInsertText,
}: {
  documentId: string;
  contentText: string;
  aiEnabled?: boolean;
  onInsertText?: (text: string) => void;
}) {
  const { orgs, activeOrgId } = useAuthStore();
  const activeOrg = orgs.find((o) => o.id === activeOrgId) ?? orgs[0];
  const orgSlug = activeOrg?.slug ?? 'acme-corp';

  const { rightDrawer, setRightDrawer } = useUIStore();
  const open = (aiEnabled ?? AI_FEATURE_ENABLED) && rightDrawer === 'ai';

  const [question, setQuestion] = useState('');
  const [output, setOutput] = useState<string | null>(null);
  const [providerBadge, setProviderBadge] = useState<string | null>(null);
  const [citations, setCitations] = useState<
    Array<{ documentId: string; title: string }>
  >([]);

  const assistMutation = useMutation({
    mutationFn: (action: 'summarize' | 'improve' | 'action_items') =>
      apiFetch<{ text: string; provider: string }>('/ai/assist', {
        method: 'POST',
        body: JSON.stringify({ documentId, action, contentText }),
      }),
    onSuccess: (res) => {
      setOutput(res.text);
      setProviderBadge(res.provider);
      setCitations([]);
    },
  });

  const qaMutation = useMutation({
    mutationFn: () =>
      apiFetch<{
        answer: string;
        citations: Array<{ documentId: string; title: string }>;
        provider: string;
      }>('/ai/qa', {
        method: 'POST',
        body: JSON.stringify({ question }),
      }),
    onSuccess: (res) => {
      setOutput(res.answer);
      setProviderBadge(res.provider);
      setCitations(res.citations);
      setQuestion('');
    },
  });

  const indexMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ indexedChunks?: number }>(`/ai/index/${documentId}`, {
        method: 'POST',
      }),
    onSuccess: (res) => {
      toast.success(
        `Indexed document for AI search (${res.indexedChunks ?? 1} chunks)`,
      );
    },
  });

  if (!open) return null;

  return (
    <aside className="fixed bottom-0 right-0 top-[52px] z-30 flex w-[380px] flex-col border-l bg-card shadow-lg">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="h-4 w-4 text-primary" />
          AI Assistant
          {providerBadge && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase text-muted-foreground">
              {providerBadge}
            </span>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close AI assistant"
          onClick={() => setRightDrawer('none')}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="border-b p-3 space-y-2">
        <p className="text-xs font-medium text-muted-foreground">Quick Actions</p>
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant="outline"
            disabled={assistMutation.isPending}
            onClick={() => assistMutation.mutate('summarize')}
          >
            Summarize Document
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={assistMutation.isPending}
            onClick={() => assistMutation.mutate('improve')}
          >
            Improve Writing
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={assistMutation.isPending}
            onClick={() => assistMutation.mutate('action_items')}
          >
            Extract Action Items
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={indexMutation.isPending}
            onClick={() => indexMutation.mutate()}
          >
            <Database className="mr-1.5 h-3.5 w-3.5" />
            {indexMutation.isPending ? 'Indexing...' : 'Index for AI Search'}
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {assistMutation.isPending || qaMutation.isPending ? (
          <div className="animate-pulse space-y-2">
            <div className="h-4 w-3/4 rounded bg-muted" />
            <div className="h-4 w-full rounded bg-muted" />
          </div>
        ) : output ? (
          <div className="space-y-3 rounded-lg border bg-muted/30 p-3 text-sm">
            <p className="whitespace-pre-wrap">{output}</p>
            {citations.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {citations.map((c) => (
                  <Link
                    key={c.documentId}
                    href={`/workspace/${orgSlug}/docs/${c.documentId}`}
                    className="rounded-full border bg-background px-2 py-0.5 text-xs text-primary hover:underline"
                  >
                    {c.title}
                  </Link>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {onInsertText && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onInsertText(output);
                    toast.success('Inserted into document');
                  }}
                >
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                  Insert into Document
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await navigator.clipboard.writeText(output);
                  toast.success('Copied AI response');
                }}
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                Copy
              </Button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Run a quick action or ask a question across permitted workspace documents.
          </p>
        )}
      </div>

      <div className="flex gap-2 border-t p-3">
        <Input
          placeholder="Ask workspace Q&A..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <Button
          size="icon"
          aria-label="Ask AI"
          disabled={!question.trim() || qaMutation.isPending}
          onClick={() => qaMutation.mutate()}
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </aside>
  );
}
