import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Float, OrbitControls, Sparkles, Text } from "@react-three/drei";
import { toast } from "sonner";
import type { Mesh } from "three";
import { Button } from "@/components/ui/button";
import { useGame } from "../store";
import { supabase } from "../integrations/supabase";

const COLORS = ["#f97316", "#22d3ee", "#a78bfa", "#facc15", "#4ade80"];

function Orb({ position, color }: { position: [number, number, number]; color: string }) {
  const ref = useRef<Mesh>(null);
  const [gone, setGone] = useState(false);
  const collect = useGame((s) => s.collect);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta;
  });
  if (gone) return null;
  return (
    <Float speed={2} floatIntensity={0.6}>
      <mesh ref={ref} position={position} castShadow onClick={() => { setGone(true); collect(); }}>
        <icosahedronGeometry args={[0.5, 1]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} roughness={0.2} />
      </mesh>
    </Float>
  );
}

export default function Index() {
  const { score, best, playing, start, finish } = useGame();
  const [board, setBoard] = useState("loading");

  useEffect(() => {
    supabase.from("scores").select("*").order("score", { ascending: false }).limit(5).then(({ data, error }) => {
      setBoard(error || !data ? "Top list is offline" : `${data.length} scores`);
    });
  }, []);

  useEffect(() => {
    if (playing && score === COLORS.length) {
      finish();
      toast("All orbs picked!");
    }
  }, [score, playing, finish]);

  return (
    <div className="relative h-screen w-full overflow-hidden bg-background">
      <Canvas shadows camera={{ position: [0, 2, 7], fov: 50 }}>
        <Suspense fallback={null}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[5, 8, 5]} intensity={1.5} castShadow />
          {playing && COLORS.map((c, i) => <Orb key={c} color={c} position={[(i - 2) * 1.5, 0.6, 0]} />)}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]} receiveShadow>
            <circleGeometry args={[6, 48]} />
            <meshStandardMaterial color="#14532d" />
          </mesh>
          <Text position={[0, 2.6, 0]} fontSize={0.8} color="#ffffff" outlineWidth={0.03} outlineColor="#14532d">Orb Garden</Text>
          <Sparkles count={40} scale={8} size={3} />
          <Environment preset="sunset" background />
          <OrbitControls enablePan={false} />
        </Suspense>
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-4 text-lg font-bold">
        <span id="score">Orbs {score} / {COLORS.length}</span>
        <span id="best">Best {best}</span>
      </div>
      {!playing && (
        <div className="absolute inset-x-0 bottom-10 flex animate-rise flex-col items-center gap-3">
          <Button size="lg" onClick={start}>Start picking</Button>
          <p id="board" className="text-sm opacity-70">{board}</p>
        </div>
      )}
    </div>
  );
}
