import Link from "next/link";
import { redirect } from "next/navigation";
import { Boxes, Wallet, Users, Landmark } from "lucide-react";
import { APPS, canAccess, getSession } from "@/lib/session";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logout } from "@/components/logout";
const ICON: Record<string, any> = { store: Boxes, finance: Wallet, hr: Users, assets: Landmark };
export default async function Apps() {
  const s = await getSession(); if (!s) redirect("/login");
  const mine = APPS.filter((a) => canAccess(s, a.id));
  return (
    <div className="min-h-dvh">
      <header className="flex h-14 items-center justify-between border-b border-line bg-surface px-4 sm:px-6">
        <span className="font-semibold tracking-tight">PIESYS</span>
        <div className="flex items-center gap-2"><span className="mr-2 hidden text-muted sm:inline">{s.org}</span><ThemeToggle /><Logout /></div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="text-[28px] font-semibold">Good day, {s.name.split(" ")[0]}</h1>
        <p className="mt-1 text-muted">Choose an app to open.</p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mine.map((a) => { const I = ICON[a.id]; const card = (
            <div className={`flex h-44 flex-col rounded-xl border border-line bg-surface p-5 transition-colors duration-150 ${a.live ? "hover:border-orchid" : "opacity-60"}`}>
              <span className="grid size-10 place-items-center rounded-lg bg-orchid/10"><I className="size-5 text-orchid" /></span>
              <div className="mt-4 text-base font-semibold">{a.name}</div><div className="mt-1 text-muted">{a.desc}</div>
              <div className={`mt-auto text-xs ${a.live ? "text-jade" : "text-muted"}`}>{a.live ? "Open app" : "Coming soon"}</div></div>);
            return <li key={a.id}>{a.live ? <Link href={a.href} className="block rounded-xl">{card}</Link> : card}</li>; })}
        </ul>
      </main>
    </div>);
}
