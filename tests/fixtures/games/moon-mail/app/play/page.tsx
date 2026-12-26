import Link from "next/link";
export default function Levels() {
  return <main className="min-h-screen flex items-center justify-center gap-3">{[1, 2, 3].map((n) => <Link key={n} id={`level-${n}`} href={`/play/${n}`} className="size-16 rounded-xl bg-indigo-500 grid place-items-center text-2xl">{n}</Link>)}</main>;
}
