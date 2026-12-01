import { create } from 'zustand';

// Estado de interfaz que no viene de la base: menú lateral y panel de vista rápida de tareas.
interface UiState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  quickViewTaskId: string | null;
  openQuickView: (taskId: string) => void;
  closeQuickView: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  quickViewTaskId: null,
  openQuickView: (taskId) => set({ quickViewTaskId: taskId }),
  closeQuickView: () => set({ quickViewTaskId: null }),
}));
