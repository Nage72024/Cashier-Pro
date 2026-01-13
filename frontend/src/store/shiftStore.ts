import { create } from 'zustand';
import type { ShiftStatus } from '@/lib/ipcApi/shifts';

interface ShiftStore {
  currentShift: ShiftStatus | null;
  setCurrentShift: (shift: ShiftStatus | null) => void;
  clearShift: () => void;
}

export const useShiftStore = create<ShiftStore>((set) => ({
  currentShift: null,
  setCurrentShift: (shift) => set({ currentShift: shift }),
  clearShift: () => set({ currentShift: null }),
}));

