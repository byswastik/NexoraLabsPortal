import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { animated, useSpring } from "@react-spring/web";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { insertScoreSchema, settings } from "@shared/schema";
import { Link } from "wouter";

const { level } = settings.parse({ level: 2 });

export default function Game() {
  const { data, isError } = useQuery<{ name: string; score: number }[]>({ queryKey: ["/api/scores"] });
  const [laps, setLaps] = useState(0);
  const turn = useSpring({ rotate: laps * 90 });
  useEffect(() => {
    if (laps === 4) apiRequest("POST", "/api/scores", insertScoreSchema.parse({ name: "You", score: laps })).catch(() => {});
  }, [laps]);
  return (
    <main className="min-h-screen bg-emerald-950 text-white flex flex-col items-center justify-center gap-6">
      <h1 className="text-4xl font-black">Orbit Dash</h1>
      <animated.div style={turn} className="h-40 w-40 rounded-full border-4 border-emerald-400 flex justify-center"><span className="h-6 w-6 rounded-full bg-amber-300" /></animated.div>
      <p id="laps">Level {level}, {laps} quarter turns</p>
      <Button onClick={() => setLaps((n) => n + 1)}>Push</Button>
      <Link href="/help/3" className="underline">How to play</Link>
      <p id="board">{isError ? "Top list is offline" : data?.length ?? "…"}</p>
    </main>
  );
}
