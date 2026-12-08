"use client";
import { useState } from "react";
import { api, ApiError, toPaise } from "@/lib/api";
import { Modal } from "./modal";
// Defined outside the component on purpose: defining it inside remounts the inputs and wipes what was typed.
const F = ({ n, l, ...p }: any) => (<label className="block"><span className="mb-1 block text-xs font-medium text-muted">{l}</span><input name={n} className="input" {...p} /></label>);
export function AddProductModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void }) {
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const cost = toPaise(f.cost || "0"), price = toPaise(f.price || "0"), gst = Number(f.gst || 0), reorder = Number(f.reorder || 0);
    if (!f.sku.trim() || !f.name.trim()) return setErr("SKU and name are required.");
    if (cost === null || price === null) return setErr("Prices must be amounts like 250 or 250.50.");
    if (!(gst >= 0 && gst <= 100) || !(reorder >= 0)) return setErr("Check GST rate (0–100) and reorder level.");
    setBusy(true);
    try { await api("/products", { method: "POST", body: JSON.stringify({ sku: f.sku, name: f.name, barcode: f.barcode, category: f.category, hsn: f.hsn, gst_rate: gst, unit: f.unit || "pcs", cost_paise: cost, price_paise: price, reorder_level: reorder }) }); onClose(); onSaved(); }
    catch (x) { setErr((x as ApiError).message); } finally { setBusy(false); }
  }
  return (<Modal open={open} onClose={onClose} title="Add product" wide>
    <form onSubmit={save} noValidate className="grid gap-3 sm:grid-cols-2">
      <F n="name" l="Product name" autoFocus /><F n="sku" l="SKU" /><F n="barcode" l="Barcode (optional)" /><F n="category" l="Category" /><F n="hsn" l="HSN code" /><F n="unit" l="Unit" defaultValue="pcs" />
      <F n="cost" l="Cost price (₹)" inputMode="decimal" /><F n="price" l="Selling price (₹)" inputMode="decimal" /><F n="gst" l="GST %" inputMode="decimal" defaultValue="0" /><F n="reorder" l="Reorder level" inputMode="decimal" defaultValue="0" />
      <p role="alert" className="min-h-4 text-xs text-danger sm:col-span-2">{err}</p>
      <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={onClose} className="rounded-md border border-line px-3 py-2 hover:bg-line/40">Cancel</button><button className="btn" disabled={busy}>{busy ? "Saving…" : "Save product"}</button></div>
    </form></Modal>);
}
