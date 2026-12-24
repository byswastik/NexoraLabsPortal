"use client";
import { createContext, useContext, useState } from "react";
const Game = createContext<{ letters: number; add: () => void } | null>(null);
export function GameProvider({ children }: { children: React.ReactNode }) {
  const [letters, setLetters] = useState(0);
  return <Game.Provider value={{ letters, add: () => setLetters((n) => n + 1) }}>{children}</Game.Provider>;
}
export function useGame() {
  const game = useContext(Game);
  if (!game) throw new Error("useGame must be used within a GameProvider");
  return game;
}
