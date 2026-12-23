import { create } from "zustand";
import { persist } from "zustand/middleware";

interface GameState {
  score: number;
  best: number;
  playing: boolean;
  start: () => void;
  collect: () => void;
  finish: () => void;
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      score: 0,
      best: 0,
      playing: false,
      start: () => set({ score: 0, playing: true }),
      collect: () => set((s) => ({ score: s.score + 1 })),
      finish: () => set({ playing: false, best: Math.max(get().best, get().score) }),
    }),
    { name: "orb-garden", partialize: (s) => ({ best: s.best }) },
  ),
);
