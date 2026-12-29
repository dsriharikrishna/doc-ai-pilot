'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

export default function AcceptInvitePage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const setActiveOrgId = useAuthStore((s) => s.setActiveOrgId);
  const [loading, setLoading] = useState(false);

  const handleAccept = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{
        organization: { id: string; name: string; slug: string };
      }>(`/invitations/${token}/accept`, { method: 'POST' });
      setActiveOrgId(res.organization.id);
      toast.success(`Joined ${res.organization.name}`);
      router.push('/workspace');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to accept invitation',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-[400px] space-y-4 rounded-lg border bg-card p-6 text-center shadow-sm">
        <h1 className="text-xl font-semibold">Organization Invitation</h1>
        <p className="text-sm text-muted-foreground">
          Accept this invitation to join the organization workspace.
        </p>
        <Button onClick={handleAccept} disabled={loading} className="w-full">
          {loading ? 'Joining...' : 'Accept Invitation'}
        </Button>
      </div>
    </div>
  );
}
