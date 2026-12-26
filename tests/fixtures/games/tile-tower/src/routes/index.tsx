import { createFileRoute, Link } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { bestScore } from "@/lib/best";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Tile Tower — stack them high" }, { name: "description", content: "Stack tiles." }] }),
  component: Index,
});

function Index() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-6 bg-background text-foreground">
      <h1 className="text-5xl font-black tracking-tight text-primary">Tile Tower</h1>
      <p className="flex items-center gap-2 text-muted-foreground"><Trophy className="size-5" /> Best <span id="best">{bestScore()}</span></p>
      <Link to="/play" search={{ speed: 2 }} className="rounded-xl bg-primary px-8 py-3 font-bold text-primary-foreground hover:bg-primary/90">Play</Link>
    </main>
  );
}
