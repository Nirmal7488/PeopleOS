'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface TenantState {
  activeOrganizationId: string | null;
  setActiveOrganizationId: (id: string | null) => void;
}

export const useTenantStore = create<TenantState>()(
  persist(
    (set) => ({
      activeOrganizationId: null,
      setActiveOrganizationId: (id) => set({ activeOrganizationId: id }),
    }),
    { name: 'peopleos-tenant-store' },
  ),
);
