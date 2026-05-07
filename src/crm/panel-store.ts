import { create } from "zustand";
import type { RelatedType } from "./types";

interface PanelState {
  type: RelatedType | null;
  id: string | null;
  open: (type: RelatedType, id: string) => void;
  close: () => void;
}

export const useDetailPanel = create<PanelState>((set) => ({
  type: null,
  id: null,
  open: (type, id) => set({ type, id }),
  close: () => set({ type: null, id: null }),
}));
