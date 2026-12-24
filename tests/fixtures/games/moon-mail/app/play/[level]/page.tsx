"use client";
import { use } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useGame } from "../../components/game-state";
export default function Level({ params }: { params: Promise<{ level: string }> }) {
  const { level } = use(params);
  const game = useGame();
  const router = useRouter();
  const from = useSearchParams().get("from");
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-5">
      <p id="where">Level {level} at {usePathname()} from {from ?? "the list"}</p>
      <button id="throw" onClick={game.add} className="rounded-full bg-rose-400 size-28 text-4xl">✉</button>
      <button id="back" onClick={() => router.push("/")}>Back with {game.letters}</button>
    </main>
  );
}
