'use client';

import { create } from 'zustand';

export type OrgRole = 'OWNER' | 'ADMIN' | 'DEPT_LEAD' | 'EDITOR' | 'VIEWER';

export interface AuthUserSummary {
  id: string;
  email: string;
  fullName: string;
}

export interface OrgSummary {
  id: string;
  name: string;
  slug: string;
  role: OrgRole;
}

interface AuthState {
  accessToken: string | null;
  user: AuthUserSummary | null;
  orgs: OrgSummary[];
  activeOrgId: string | null;
  setSession: (accessToken: string, user: AuthUserSummary) => void;
  setOrgs: (orgs: OrgSummary[]) => void;
  setActiveOrgId: (orgId: string | null) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  user: null,
  orgs: [],
  activeOrgId:
    typeof window !== 'undefined'
      ? window.localStorage.getItem('doc_ai_active_org_id')
      : null,
  setSession: (accessToken, user) => set({ accessToken, user }),
  setOrgs: (orgs) =>
    set((state) => {
      const stillValid = orgs.some((o) => o.id === state.activeOrgId);
      const nextOrgId = stillValid ? state.activeOrgId : (orgs[0]?.id ?? null);
      if (typeof window !== 'undefined' && nextOrgId) {
        window.localStorage.setItem('doc_ai_active_org_id', nextOrgId);
      }
      return { orgs, activeOrgId: nextOrgId };
    }),
  setActiveOrgId: (orgId) => {
    if (typeof window !== 'undefined') {
      if (orgId) {
        window.localStorage.setItem('doc_ai_active_org_id', orgId);
      } else {
        window.localStorage.removeItem('doc_ai_active_org_id');
      }
    }
    set({ activeOrgId: orgId });
  },
  clearSession: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('doc_ai_active_org_id');
    }
    set({ accessToken: null, user: null, orgs: [], activeOrgId: null });
  },
}));
