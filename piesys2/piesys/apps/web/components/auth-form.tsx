"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ThemeToggle } from "./theme-toggle";
type Mode = "login" | "signup" | "forgot";
const COPY = {
  login: { title: "Sign in to PIESYS", sub: "Use your work account to open your apps.", cta: "Sign in" },
  signup: { title: "Request access", sub: "Tell us who you are. An administrator approves new accounts.", cta: "Request access" },
  forgot: { title: "Reset your password", sub: "Enter your work email and we'll send a reset link.", cta: "Send reset link" },
};
export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter(); const c = COPY[mode];
  const [err, setErr] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setMsg(""); setBusy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (mode === "signup" && String(data.password).length < 10) { setBusy(false); return setErr("Use at least 10 characters for your password."); }
    const r = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setErr(j.error ?? "Something went wrong. Try again.");
    if (mode === "login") router.push("/apps"); else setMsg(j.message);
  }
  const F = ({ n, l, t = "text", ...p }: any) => (<label className="block"><span className="mb-1 block text-xs font-medium text-muted">{l}</span><input name={n} type={t} required className="input" {...p} /></label>);
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1fr_480px]">
      <section className="hidden flex-col justify-between border-r border-line p-12 lg:flex">
        <div className="text-lg font-semibold tracking-tight">PIESYS</div>
        <div className="max-w-md"><h2 className="text-3xl font-semibold leading-tight">One platform for every part of the business.</h2>
          <p className="mt-3 text-muted">Shared items, parties and permissions across inventory, procurement, sales and finance.</p></div>
        <p className="text-xs text-muted">© PIESYS</p>
      </section>
      <section className="relative flex items-center justify-center p-6">
        <div className="absolute right-4 top-4"><ThemeToggle /></div>
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <div><h1 className="text-[26px] font-semibold">{c.title}</h1><p className="mt-1 text-muted">{c.sub}</p></div>
          {mode === "signup" && <div className="grid gap-3 sm:grid-cols-2"><F n="name" l="Full name" autoComplete="name" /><F n="org" l="Organization" /></div>}
          <F n="email" l="Work email" t="email" autoComplete="email" defaultValue={mode === "login" ? "superadmin@piesys.com" : ""} />
          {mode !== "forgot" && <F n="password" l="Password" t="password" autoComplete={mode === "login" ? "current-password" : "new-password"} />}
          {mode === "login" && <div className="text-right"><Link href="/forgot-password" className="text-orchid hover:underline">Forgot password?</Link></div>}
          <p role="alert" className="min-h-4 text-xs text-danger">{err}</p>
          {msg && <p className="rounded-md border border-jade/40 bg-jade/10 p-3 text-jade">{msg}</p>}
          <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : c.cta}</button>
          <p className="text-center text-muted">
            {mode === "login" ? <>New to PIESYS? <Link href="/signup" className="text-orchid hover:underline">Request access</Link></> : <Link href="/login" className="text-orchid hover:underline">Back to sign in</Link>}
          </p>
          {mode === "login" && <p className="rounded-md bg-line/40 p-3 text-xs text-muted">Demo: superadmin@piesys.com / Piesys@123</p>}
        </form>
      </section>
    </main>);
}
