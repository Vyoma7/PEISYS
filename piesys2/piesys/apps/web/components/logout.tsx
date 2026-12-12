"use client";
import { LogOut } from "lucide-react";
import { ProfileAvatar } from "./profile-avatar";
export function Logout({ name }: { name?: string }) {
  return <div className="flex items-center gap-2"><ProfileAvatar name={name} size="sm"/><button aria-label="Sign out" className="rounded-md p-2 text-muted hover:bg-line/50" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/login"; }}><LogOut className="size-4" /></button></div>;
}
