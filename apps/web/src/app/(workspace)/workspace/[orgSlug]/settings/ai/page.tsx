'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

export default function OrgAISettingsPage() {
  const queryClient = useQueryClient();
  const activeOrgId = useAuthStore((s) => s.activeOrgId);
  const [newLimit, setNewLimit] = useState('100000');

  const statusQuery = useQuery({
    queryKey: ['ai', 'status'],
    queryFn: () => apiFetch<{ enabled: boolean }>('/ai/status'),
  });

  const usageQuery = useQuery({
    queryKey: ['ai', 'usage', activeOrgId],
    queryFn: () =>
      apiFetch<{ tokensUsed: number; budgetLimit: number }>('/ai/usage'),
    enabled: Boolean(activeOrgId) && statusQuery.data?.enabled === true,
  });

  const updateBudgetMutation = useMutation({
    mutationFn: () =>
      apiFetch('/ai/budget', {
        method: 'PATCH',
        body: JSON.stringify({ budgetLimit: Number(newLimit) }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai', 'usage', activeOrgId] });
      toast.success('AI token budget updated');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Sparkles className="h-5 w-5 text-primary" />
          Optional AI Settings &amp; Budget
        </h1>
        <p className="text-sm text-muted-foreground">
          AI features are optional and disabled by default to prevent unintended API spend.
        </p>
      </div>

      {!statusQuery.data?.enabled ? (
        <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
          AI Service is currently <strong>disabled</strong> (<code>AI_ENABLED=false</code>).
          All core workspace features operate normally.
        </div>
      ) : (
        <div className="space-y-4 rounded-lg border bg-card p-6">
          <div className="text-sm">
            Monthly Usage:{' '}
            <strong>
              {usageQuery.data?.tokensUsed ?? 0} /{' '}
              {usageQuery.data?.budgetLimit ?? 100000} tokens
            </strong>
          </div>
          <div className="flex max-w-sm gap-2">
            <Input
              type="number"
              value={newLimit}
              onChange={(e) => setNewLimit(e.target.value)}
            />
            <Button
              disabled={updateBudgetMutation.isPending}
              onClick={() => updateBudgetMutation.mutate()}
            >
              Update Budget
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
