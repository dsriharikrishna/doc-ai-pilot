'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, FileText, HardDrive, Search, Shield, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';

interface AnalyticsResponse {
  totalMembers: number;
  activeUsers30d: number;
  totalDocuments: number;
  storageBytesUsed: number;
  storageQuotaBytes: number;
  activitySeries: Array<{ date: string; count: number }>;
}

interface AuditLogRow {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  actor: { id: string; fullName: string; email: string } | null;
}

export default function AdminDashboardPage() {
  const { orgs, activeOrgId } = useAuthStore();
  const activeOrg = orgs.find((o) => o.id === activeOrgId);
  const isAdmin = activeOrg?.role === 'OWNER' || activeOrg?.role === 'ADMIN';

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLogRow | null>(null);

  const analyticsQuery = useQuery({
    queryKey: ['admin', 'analytics', activeOrgId],
    queryFn: () => apiFetch<AnalyticsResponse>('/admin/analytics'),
    enabled: Boolean(activeOrgId && isAdmin),
  });

  const auditQuery = useQuery({
    queryKey: ['admin', 'audit-logs', activeOrgId, actionFilter, search],
    queryFn: () => {
      const params = new URLSearchParams();
      if (actionFilter) params.set('action', actionFilter);
      if (search) params.set('q', search);
      return apiFetch<AuditLogRow[]>(`/admin/audit-logs?${params.toString()}`);
    },
    enabled: Boolean(activeOrgId && isAdmin),
  });

  if (!isAdmin) {
    return (
      <div className="rounded-lg border p-8 text-center">
        <Shield className="mx-auto mb-2 h-8 w-8 text-destructive" />
        <h1 className="text-lg font-semibold">403 — Admin Access Required</h1>
        <p className="text-sm text-muted-foreground">
          Only Organization Owners and Admins can view analytics and audit logs.
        </p>
      </div>
    );
  }

  const stats = analyticsQuery.data;
  const maxBar = Math.max(
    1,
    ...(stats?.activitySeries.map((d) => d.count) ?? [1]),
  );
  const storagePct = stats
    ? Math.min(100, Math.round((stats.storageBytesUsed / stats.storageQuotaBytes) * 100))
    : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Admin &amp; Analytics
        </h1>
        <p className="text-sm text-muted-foreground">
          Organization usage metrics and immutable security audit logs.
        </p>
      </div>

      {/* KPI Cards */}
      {analyticsQuery.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border bg-card p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Total Members</span>
              <Users className="h-4 w-4" />
            </div>
            <div className="mt-2 text-2xl font-bold">{stats?.totalMembers ?? 0}</div>
          </div>

          <div className="rounded-lg border bg-card p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Active Users (30d)</span>
              <Activity className="h-4 w-4" />
            </div>
            <div className="mt-2 text-2xl font-bold">
              {stats?.activeUsers30d ?? 0}
            </div>
          </div>

          <div className="rounded-lg border bg-card p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Total Documents</span>
              <FileText className="h-4 w-4" />
            </div>
            <div className="mt-2 text-2xl font-bold">
              {stats?.totalDocuments ?? 0}
            </div>
          </div>

          <div className="rounded-lg border bg-card p-4">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Storage Used</span>
              <HardDrive className="h-4 w-4" />
            </div>
            <div className="mt-2 text-2xl font-bold">
              {((stats?.storageBytesUsed ?? 0) / 1024).toFixed(1)} KB
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary"
                style={{ width: `${Math.max(2, storagePct)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 7-Day Activity Chart */}
      <section className="rounded-lg border bg-card p-4 space-y-3">
        <h2 className="text-sm font-semibold">Document Activity (Last 7 Days)</h2>
        <div className="flex h-32 items-end gap-2 pt-4">
          {(stats?.activitySeries ?? []).map((day) => (
            <div
              key={day.date}
              className="flex flex-1 flex-col items-center gap-1"
            >
              <div
                title={`${day.date}: ${day.count} events`}
                className="w-full max-w-[36px] rounded-t bg-primary/80 transition-all"
                style={{
                  height: `${Math.max(6, Math.round((day.count / maxBar) * 96))}px`,
                }}
              />
              <span className="text-[10px] text-muted-foreground">
                {day.date.slice(5)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Audit Log Viewer */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">Immutable Audit Logs</h2>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search action or target..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-8 w-48 pl-8 text-xs"
              />
            </div>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs"
            >
              <option value="">All Actions</option>
              <option value="comment.created">comment.created</option>
              <option value="file.uploaded">file.uploaded</option>
            </select>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border bg-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-muted/50 uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Target</th>
                <th className="px-4 py-2.5">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(auditQuery.data ?? []).length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-muted-foreground"
                  >
                    No audit events recorded yet.
                  </td>
                </tr>
              ) : (
                auditQuery.data?.map((log) => (
                  <tr key={log.id} className="hover:bg-muted/30">
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-medium">
                      {log.action}
                    </td>
                    <td className="px-4 py-2.5">
                      {log.actor?.email ?? 'System'}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {log.targetType}
                    </td>
                    <td className="px-4 py-2.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs"
                        onClick={() => setSelectedLog(log)}
                      >
                        Inspect JSON
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {selectedLog && (
          <div className="rounded-lg border bg-muted/40 p-4 text-xs">
            <div className="mb-2 flex items-center justify-between font-semibold">
              <span>Event Metadata: {selectedLog.action}</span>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                Close
              </button>
            </div>
            <pre className="overflow-x-auto font-mono">
              {JSON.stringify(selectedLog.metadata, null, 2)}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}
