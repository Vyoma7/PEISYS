"use client";
import { useSyncExternalStore } from "react";
export type Line = { sku: string; name: string; hsn: string; qty: number; rate: number; gst: number }; // rate in paise
export type Sale = { id: string; date: string; customer: string; payment: string; status: "Paid" | "Pending" | "Refunded"; lines: Line[] };
export const HSN: Record<string, string> = { "AMU-BTR-500": "0405", "TAT-SLT-1K": "2501", "SRF-EXL-2K": "3402", "AAS-ATA-10": "1101", "PRL-G-800": "1905", "MAG-NDL-6": "1902" };
const L = (sku: string, name: string, qty: number, rupees: number, gst: number): Line => ({ sku, name, hsn: HSN[sku] ?? "", qty, rate: rupees * 100, gst });
const SEED: Sale[] = [
  { id: "INV-10482", date: "06 Dec 2026", customer: "Walk-in", payment: "UPI", status: "Paid", lines: [L("AMU-BTR-500", "Amul Butter 500g", 2, 280, 12), L("TAT-SLT-1K", "Tata Salt 1kg", 3, 28, 0)] },
  { id: "INV-10481", date: "06 Dec 2026", customer: "Vidya Stores", payment: "Credit", status: "Pending", lines: [L("AAS-ATA-10", "Aashirvaad Atta 10kg", 40, 445, 5), L("SRF-EXL-2K", "Surf Excel 2kg", 20, 465, 18)] },
  { id: "INV-10480", date: "06 Dec 2026", customer: "Walk-in", payment: "Cash", status: "Paid", lines: [L("PRL-G-800", "Parle-G 800g", 5, 70, 18), L("MAG-NDL-6", "Maggi Noodles 6-pack", 4, 84, 12)] },
  { id: "INV-10479", date: "05 Dec 2026", customer: "Annapurna Mess", payment: "Split", status: "Paid", lines: [L("AAS-ATA-10", "Aashirvaad Atta 10kg", 20, 445, 5), L("TAT-SLT-1K", "Tata Salt 1kg", 10, 28, 0)] }];
const KEY = "piesys.sales"; const subs = new Set<() => void>();
let cache: Sale[] = SEED, raw = "\0";
const read = () => { const r = localStorage.getItem(KEY) ?? ""; if (r !== raw) { raw = r; try { cache = r ? JSON.parse(r) : SEED; } catch { cache = SEED; } } return cache; };
const write = (s: Sale[]) => { localStorage.setItem(KEY, JSON.stringify(s)); subs.forEach((f) => f()); };
const subscribe = (cb: () => void) => { subs.add(cb); addEventListener("storage", cb); return () => { subs.delete(cb); removeEventListener("storage", cb); }; };
export const useSales = () => useSyncExternalStore(subscribe, read, () => SEED);
export const addSale = (s: Sale) => write([s, ...read()]);
export const updateSale = (id: string, patch: Partial<Sale>) => write(read().map((s) => (s.id === id ? { ...s, ...patch } : s)));
export const nextId = () => "INV-" + (Math.max(10000, ...read().map((s) => Number(s.id.slice(4)) || 0)) + 1);
export const calc = (l: Line) => { const base = l.rate * l.qty, tax = Math.round((base * l.gst) / 100), cgst = Math.floor(tax / 2); return { base, tax, cgst, sgst: tax - cgst, amount: base + tax }; };
export const totals = (ls: Line[]) => ls.reduce((a, l) => { const c = calc(l); return { sub: a.sub + c.base, tax: a.tax + c.tax, cgst: a.cgst + c.cgst, sgst: a.sgst + c.sgst, total: a.total + c.amount }; }, { sub: 0, tax: 0, cgst: 0, sgst: 0, total: 0 });
export const inr = (p: number) => "₹" + (p / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const today = () => new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
export const openWin = (id: string, t: "receipt" | "invoice" = "receipt") => window.open(`/print/${encodeURIComponent(id)}?t=${t}`, "piesys-" + t, "width=420,height=720");
export const printDoc = (id: string, t: "receipt" | "invoice") => window.open(`/print/${encodeURIComponent(id)}?t=${t}&print=1`, "_blank");
