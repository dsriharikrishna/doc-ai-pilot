'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  ChevronsUpDown,
  FileText,
  Home,
  KeyRound,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Shield,
  Star,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CommandPalette } from '@/components/workspace/command-palette';
import { FolderTree } from '@/components/workspace/folder-tree';
import { NotificationBell } from '@/components/workspace/notification-bell';
import { SystemStatusBadge } from '@/components/workspace/system-status-badge';
import { API_BASE_URL } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { useUIStore } from '@/stores/ui-store';

function SidebarContent({ onOpenSearch }: { onOpenSearch: () => void }) {
  const router = useRouter();
  const { orgs, activeOrgId, setActiveOrgId, user, clearSession } =
    useAuthStore();
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const activeOrg = orgs.find((o) => o.id === activeOrgId) ?? orgs[0];
  const orgSlug = activeOrg?.slug ?? 'acme-corp';
  const isAdmin =
    activeOrg?.role === 'OWNER' || activeOrg?.role === 'ADMIN';

  const navItems = [
    { label: 'Home & Recent', icon: Home, href: '/workspace' },
    { label: 'Shared with Me', icon: Users, href: '/workspace' },
    { label: 'Favorites', icon: Star, href: '/workspace' },
    { label: 'Trash', icon: Trash2, href: `/workspace/${orgSlug}/trash` },
  ];

  const handleLogout = async () => {
    await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    }).catch(() => {});
    clearSession();
    router.push('/login');
  };

  return (
    <div className="flex h-full flex-col justify-between p-3">
      <div className="space-y-4 overflow-y-auto">
        <div className="relative">
          <button
            type="button"
            onClick={() => setSwitcherOpen((o) => !o)}
            className="flex w-full items-center justify-between rounded-md border bg-card px-2.5 py-2 text-left hover:bg-muted"
          >
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-primary text-xs font-bold text-primary-foreground">
                {(activeOrg?.name ?? 'W').charAt(0).toUpperCase()}
              </div>
              <div className="truncate text-sm font-semibold">
                {activeOrg?.name ?? 'Select Org'}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {activeOrg && (
                <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  {activeOrg.role}
                </span>
              )}
              <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
          </button>

          {switcherOpen && (
            <div className="absolute left-0 right-0 top-12 z-30 rounded-md border bg-card p-1 shadow-md">
              {orgs.map((org) => (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => {
                    setActiveOrgId(org.id);
                    setSwitcherOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded px-2 py-1.5 text-xs hover:bg-muted"
                >
                  <span className="truncate font-medium">{org.name}</span>
                  {org.id === activeOrg?.id && (
                    <Check className="h-3.5 w-3.5 text-primary" />
                  )}
                </button>
              ))}
              <Link
                href="/orgs/new"
                onClick={() => setSwitcherOpen(false)}
                className="mt-1 flex w-full items-center gap-1.5 border-t px-2 py-1.5 text-xs text-primary hover:bg-muted"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Organization
              </Link>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenSearch}
          className="flex w-full items-center justify-between rounded-md border bg-background px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-muted"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5" />
            Quick Search...
          </span>
          <kbd className="rounded border bg-muted px-1 text-[10px]">Cmd+K</kbd>
        </button>

        <nav className="space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        <FolderTree />
      </div>

      <div className="space-y-1 border-t pt-2">
        {activeOrg && isAdmin && (
          <>
            <Link
              href={`/workspace/${activeOrg.slug}/admin`}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Shield className="h-4 w-4" />
              Admin &amp; Analytics
            </Link>
            <Link
              href={`/workspace/${activeOrg.slug}/settings`}
              className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Settings className="h-4 w-4" />
              Organization Settings
            </Link>
          </>
        )}
        <Link
          href="/workspace/account/security"
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <KeyRound className="h-4 w-4" />
          Account Security
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <span className="flex items-center gap-2.5 truncate">
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="truncate">{user?.email ?? 'Sign out'}</span>
          </span>
        </button>
      </div>
    </div>
  );
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const {
    sidebarOpen,
    mobileSidebarOpen,
    theme,
    toggleSidebar,
    setMobileSidebarOpen,
    setTheme,
  } = useUIStore();
  const { orgs, activeOrgId } = useAuthStore();
  const activeOrg = orgs.find((o) => o.id === activeOrgId) ?? orgs[0];
  const [searchOpen, setSearchOpen] = useState(false);

  const cycleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
      {sidebarOpen && (
        <aside className="hidden w-[260px] shrink-0 border-r bg-card md:block">
          <SidebarContent onOpenSearch={() => setSearchOpen(true)} />
        </aside>
      )}

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-[260px] border-r bg-card">
            <div className="flex justify-end p-2">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation"
                onClick={() => setMobileSidebarOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <SidebarContent onOpenSearch={() => setSearchOpen(true)} />
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-[52px] shrink-0 items-center justify-between border-b bg-background px-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              aria-label="Open navigation"
              onClick={() => setMobileSidebarOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="hidden md:inline-flex"
              aria-label="Toggle sidebar"
              onClick={toggleSidebar}
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </Button>
            <span className="text-sm text-muted-foreground">
              {activeOrg?.name ?? 'Workspace'} /{' '}
              <span className="font-medium text-foreground">Home</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <SystemStatusBadge />
            <NotificationBell />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle theme"
              onClick={cycleTheme}
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-[820px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
