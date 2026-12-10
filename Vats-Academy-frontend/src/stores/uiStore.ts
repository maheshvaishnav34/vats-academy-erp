import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  sidebarCollapsed: boolean;
  notificationDrawerOpen: boolean;
  commandPaletteOpen: boolean;
  quickAdmissionOpen: boolean;
  quickAdmissionLeadData: {
    leadId?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    email?: string;
    courseId?: string;
    branchId?: string;
  } | null;

  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setNotificationDrawerOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setQuickAdmissionOpen: (open: boolean) => void;
  openQuickAdmissionWithLead: (lead: any) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: false,
  sidebarCollapsed: false,
  notificationDrawerOpen: false,
  commandPaletteOpen: false,
  quickAdmissionOpen: false,
  quickAdmissionLeadData: null,

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebarCollapsed: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setNotificationDrawerOpen: (open) => set({ notificationDrawerOpen: open }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  setQuickAdmissionOpen: (open: boolean) =>
    set({ quickAdmissionOpen: open, quickAdmissionLeadData: open ? undefined : null }),
  openQuickAdmissionWithLead: (lead: any) =>
    set({
      quickAdmissionOpen: true,
      quickAdmissionLeadData: {
        leadId: lead.id,
        firstName: lead.firstName || '',
        lastName: lead.lastName || '',
        phone: lead.phone || '',
        email: lead.email || '',
        courseId: lead.courseId || undefined,
        branchId: lead.branchId || undefined,
      },
    }),
}));
