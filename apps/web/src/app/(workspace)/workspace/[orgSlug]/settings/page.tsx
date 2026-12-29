'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Sparkles, UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api-client';
import { OrgRole, useAuthStore } from '@/stores/auth-store';

interface MemberRow {
  id: string;
  role: OrgRole;
  user: { id: string; email: string; fullName: string };
  departments: Array<{ department: { id: string; name: string } }>;
}

interface DepartmentRow {
  id: string;
  name: string;
  members: Array<{
    membership: { id: string; user: { id: string; fullName: string; email: string } };
  }>;
}

interface InvitationRow {
  id: string;
  email: string;
  role: OrgRole;
  expiresAt: string;
}

const ROLES: OrgRole[] = ['OWNER', 'ADMIN', 'DEPT_LEAD', 'EDITOR', 'VIEWER'];

export default function OrgSettingsPage() {
  const queryClient = useQueryClient();
  const { orgs, activeOrgId } = useAuthStore();
  const activeOrg = orgs.find((o) => o.id === activeOrgId);
  const isAdmin = activeOrg?.role === 'OWNER' || activeOrg?.role === 'ADMIN';

  const [tab, setTab] = useState<'members' | 'departments' | 'invitations'>('members');
  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<OrgRole>('EDITOR');
  const [lastInviteLink, setLastInviteLink] = useState<string | null>(null);
  const [deptName, setDeptName] = useState('');

  const membersQuery = useQuery({
    queryKey: ['org', activeOrgId, 'members'],
    queryFn: () => apiFetch<MemberRow[]>('/orgs/members'),
    enabled: Boolean(activeOrgId),
  });

  const deptsQuery = useQuery({
    queryKey: ['org', activeOrgId, 'departments'],
    queryFn: () => apiFetch<DepartmentRow[]>('/orgs/departments'),
    enabled: Boolean(activeOrgId),
  });

  const invitesQuery = useQuery({
    queryKey: ['org', activeOrgId, 'invitations'],
    queryFn: () => apiFetch<InvitationRow[]>('/orgs/invitations'),
    enabled: Boolean(activeOrgId) && isAdmin,
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: OrgRole }) =>
      apiFetch(`/orgs/members/${id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'members'] });
      toast.success('Member role updated');
    },
  });

  const inviteMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ inviteToken: string }>('/orgs/invitations', {
        method: 'POST',
        body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'invitations'] });
      setLastInviteLink(`${window.location.origin}/invite/${res.inviteToken}`);
      setInviteEmail('');
      toast.success('Invitation created');
    },
  });

  const createDeptMutation = useMutation({
    mutationFn: () =>
      apiFetch('/orgs/departments', {
        method: 'POST',
        body: JSON.stringify({ name: deptName }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org', activeOrgId, 'departments'] });
      setDeptName('');
      toast.success('Department created');
    },
  });

  const filteredMembers = (membersQuery.data ?? []).filter(
    (m) =>
      m.user.fullName.toLowerCase().includes(search.toLowerCase()) ||
      m.user.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Organization Settings
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage members, roles, departments, and invitations for{' '}
            <span className="font-medium text-foreground">
              {activeOrg?.name ?? 'your organization'}
            </span>
            .
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2">
            <Button variant="outline" asChild>
              <Link href={`/workspace/${activeOrg?.slug ?? 'acme-corp'}/settings/ai`}>
                <Sparkles className="mr-2 h-4 w-4 text-primary" />
                AI Settings
              </Link>
            </Button>
            <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
              <DialogTrigger asChild>
                <Button>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Invite Member
                </Button>
              </DialogTrigger>
              <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite Member</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Email</label>
                  <Input
                    type="email"
                    placeholder="teammate@company.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium">Role</label>
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as OrgRole)}
                    className="flex h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
                  >
                    {ROLES.filter((r) => r !== 'OWNER').map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <Button
                  className="w-full"
                  disabled={!inviteEmail || inviteMutation.isPending}
                  onClick={() => inviteMutation.mutate()}
                >
                  {inviteMutation.isPending ? 'Sending...' : 'Send Invitation'}
                </Button>
                {lastInviteLink && (
                  <div className="rounded-md border bg-muted p-2.5 text-xs">
                    <p className="mb-1 font-medium">Invite Link (Dev):</p>
                    <code className="break-all">{lastInviteLink}</code>
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b pb-2">
        {(['members', 'departments', 'invitations'] as const).map((t) => (
          <Button
            key={t}
            variant={tab === t ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </Button>
        ))}
      </div>

      {tab === 'members' && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Filter members..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>

          {membersQuery.isLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Member</th>
                    <th className="px-4 py-2.5">Departments</th>
                    <th className="px-4 py-2.5">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredMembers.map((m) => (
                    <tr key={m.id} className="bg-card">
                      <td className="px-4 py-3">
                        <div className="font-medium">{m.user.fullName}</div>
                        <div className="text-xs text-muted-foreground">
                          {m.user.email}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {m.departments.length > 0
                          ? m.departments.map((d) => d.department.name).join(', ')
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          disabled={!isAdmin || updateRoleMutation.isPending}
                          value={m.role}
                          onChange={(e) =>
                            updateRoleMutation.mutate({
                              id: m.id,
                              role: e.target.value as OrgRole,
                            })
                          }
                          className="rounded-md border border-border bg-background px-2 py-1 text-xs disabled:opacity-60"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'departments' && (
        <div className="space-y-4">
          {isAdmin && (
            <div className="flex max-w-sm gap-2">
              <Input
                placeholder="New department name..."
                value={deptName}
                onChange={(e) => setDeptName(e.target.value)}
              />
              <Button
                disabled={!deptName.trim() || createDeptMutation.isPending}
                onClick={() => createDeptMutation.mutate()}
              >
                <Plus className="mr-1 h-4 w-4" />
                Add
              </Button>
            </div>
          )}

          {deptsQuery.isLoading ? (
            <Skeleton className="h-24 w-full" />
          ) : (deptsQuery.data?.length ?? 0) === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              <Users className="mx-auto mb-2 h-6 w-6" />
              No departments created yet.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {deptsQuery.data?.map((d) => (
                <div key={d.id} className="rounded-lg border bg-card p-4">
                  <div className="font-medium">{d.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {d.members.length} member(s)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'invitations' && (
        <div>
          {!isAdmin ? (
            <p className="text-sm text-muted-foreground">
              Only organization admins can view pending invitations.
            </p>
          ) : (invitesQuery.data?.length ?? 0) === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
              No pending invitations.
            </div>
          ) : (
            <div className="divide-y rounded-lg border bg-card">
              {invitesQuery.data?.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <div>
                    <div className="font-medium">{inv.email}</div>
                    <div className="text-xs text-muted-foreground">
                      Role: {inv.role}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Expires {new Date(inv.expiresAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
