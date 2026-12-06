"use client";
import { LogOut } from "lucide-react";
export function Logout() {
  return <button aria-label="Sign out" className="rounded-md p-2 text-muted hover:bg-line/50" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/login"; }}><LogOut className="size-4" /></button>;
}
