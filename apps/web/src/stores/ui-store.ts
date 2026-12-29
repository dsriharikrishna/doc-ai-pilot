'use client';

import { create } from 'zustand';

export type RightDrawerType = 'none' | 'comments' | 'history' | 'files' | 'ai';
export type ThemeMode = 'light' | 'dark' | 'system';

interface UIState {
  sidebarOpen: boolean;
  mobileSidebarOpen: boolean;
  rightDrawer: RightDrawerType;
  theme: ThemeMode;
  toggleSidebar: () => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setRightDrawer: (drawer: RightDrawerType) => void;
  setTheme: (theme: ThemeMode) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  mobileSidebarOpen: false,
  rightDrawer: 'none',
  theme: 'system',
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
  setRightDrawer: (drawer) =>
    set((s) => ({ rightDrawer: s.rightDrawer === drawer ? 'none' : drawer })),
  setTheme: (theme) => set({ theme }),
}));
