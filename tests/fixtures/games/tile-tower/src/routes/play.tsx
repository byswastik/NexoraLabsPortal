import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { bestScore, keepBest } from "@/lib/best";

export const Route = createFileRoute("/play")({
  validateSearch: (search: Record<string, unknown>) => ({ speed: Number(search.speed) || 1 }),
  loader: async () => ({ colors: ["#f59e0b", "#ef4444", "#8b5cf6", "#10b981"] }),
  component: Play,
});

function Play() {
  const { speed } = Route.useSearch();
  const { colors } = Route.useLoaderData();
  const navigate = useNavigate();
  const [height, setHeight] = useState(0);
  const add = () => { const next = height + speed; setHeight(next); keepBest(next); };
  return (
    <main className="min-h-screen flex flex-col items-center justify-end gap-4 bg-background p-6 text-foreground">
      <div className="flex flex-col-reverse items-center">
        {Array.from({ length: height }, (_, i) => <div key={i} className="h-6 w-40 rounded animate-in fade-in" style={{ background: colors[i % colors.length] }} />)}
      </div>
      <p id="height" className="text-2xl font-bold">{height} tiles, best {bestScore()}</p>
      <div className="flex gap-3">
        <button id="add" onClick={add} className="rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground">Drop</button>
        <button id="leave" onClick={() => navigate({ to: "/" })} className="rounded-xl border border-border px-6 py-3">Leave</button>
      </div>
    </main>
  );
}
