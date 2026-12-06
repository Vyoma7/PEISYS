import { cookies } from "next/headers";
export type Session = { id: string; name: string; email: string; role: string; org: string; apps: string[] };
export type AppDef = { id: string; name: string; desc: string; href: string; live: boolean };
export const API = process.env.API_URL ?? "http://localhost:8080";
export const APPS: AppDef[] = [
  { id: "store", name: "Store Management", desc: "Inventory, procurement, sales, warehouses", href: "/store", live: true },
  { id: "finance", name: "Finance", desc: "Ledger, AP/AR, reconciliation", href: "#", live: false },
  { id: "hr", name: "People", desc: "Employees, attendance, payroll", href: "#", live: false },
  { id: "assets", name: "Assets", desc: "Asset register and custody", href: "#", live: false },
];
export const canAccess = (s: Session, id: string) => s.apps.includes("*") || s.apps.includes(id);
export async function getSession(): Promise<Session | null> {
  const c = (await cookies()).toString(); if (!c) return null;
  try { const r = await fetch(`${API}/v1/auth/me`, { headers: { cookie: c }, cache: "no-store" }); return r.ok ? await r.json() : null; } catch { return null; }
}
