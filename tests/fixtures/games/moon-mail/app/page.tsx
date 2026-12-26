"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGame } from "./components/game-state";
export default function Home() {
  const router = useRouter();
  const { letters } = useGame();
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6">
      <h1 className="title text-3xl text-amber-300">Moon Mail</h1>
      <p id="letters">{letters} letters on the moon</p>
      <button id="start" onClick={() => router.push("/play/3?from=home")} className="rounded-full bg-amber-300 px-8 py-3 font-bold text-slate-900">Start</button>
      <Link href="/play" className="underline">Choose a level</Link>
    </main>
  );
}
