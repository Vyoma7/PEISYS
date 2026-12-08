"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { api, ApiError, inrP } from "@/lib/api";
import { AddProductModal } from "./add-product";
import { Empty, Failed, Pager } from "./states";
type P = { id: string; sku: string; name: string; category: string; hsn: string; gst_rate: number; unit: string; cost_paise: number; price_paise: number; reorder_level: number; status: string; on_hand: number };
const SIZE = 24;
const initials = (n: string) => n.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
const pill = (x: P) => (x.status !== "active" ? [x.status, "bg-line text-muted"] : x.on_hand <= 0 ? ["Out of stock", "bg-danger/10 text-danger"] : x.on_hand <= x.reorder_level ? ["Low stock", "bg-warn/10 text-warn"] : ["In stock", "bg-jade/10 text-jade"]);
export function ProductsView() {
  const [q, setQ] = useState(""), [dq, setDq] = useState(""), [page, setPage] = useState(1), [data, setData] = useState<{ items: P[]; total: number } | null>(null);
  const [err, setErr] = useState<ApiError | null>(null), [loading, setLoading] = useState(true), [open, setOpen] = useState(false), [note, setNote] = useState("");
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const load = useCallback(async () => { setLoading(true); setErr(null);
    try { setData(await api(`/products?q=${encodeURIComponent(dq)}&page=${page}&size=${SIZE}&sort=name`)); } catch (e) { setErr(e as ApiError); } finally { setLoading(false); } }, [dq, page]);
  useEffect(() => { load(); }, [load]);
  return (<div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">Products</h1><p className="text-muted">The item master. Every other module reads these records.</p></div>
      <button className="btn" onClick={() => setOpen(true)}><Plus className="size-4" />Add product</button></div>
    <div className="relative w-full sm:w-80"><Search className="absolute left-3 top-2.5 size-4 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} className="input rounded-full pl-9" placeholder="Search products, SKU or barcode" aria-label="Search products" /></div>
    {note && <p role="status" className="text-jade">{note}</p>}
    {err ? <div className="rounded-lg border border-line bg-surface"><Failed e={err} retry={load} /></div>
      : loading && !data ? <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <li key={i} className="h-72 animate-pulse rounded-xl bg-line/30" />)}</ul>
      : !data?.items.length ? <div className="rounded-lg border border-line bg-surface"><Empty title={dq ? "No products match your search." : "No products yet."} hint={dq ? undefined : "Add your first product to start tracking stock."} /></div>
      : <ul className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 ${loading ? "opacity-60" : ""}`}>{data.items.map((x) => { const [t, c] = pill(x); return (
        <li key={x.id} className="overflow-hidden rounded-xl border border-line bg-surface transition-shadow duration-150 hover:shadow-md">
          <div className="relative grid h-40 place-items-center bg-orchid/10"><span className="text-4xl font-semibold text-orchid/70">{initials(x.name)}</span><span className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${c}`}>{t}</span></div>
          <div className="space-y-2 p-4"><div><div className="truncate font-medium" title={x.name}>{x.name}</div><div className="truncate text-xs text-muted">{x.sku} · {x.category || "Uncategorised"}</div></div>
            <div className="flex items-baseline gap-2"><span className="num text-lg font-semibold">{inrP(x.price_paise)}</span><span className="num text-xs text-muted">cost {inrP(x.cost_paise)}</span></div>
            <div className="flex justify-between border-t border-line pt-2 text-xs text-muted"><span>GST {x.gst_rate}%</span><span>HSN {x.hsn || "–"}</span><span className="num">{x.on_hand} {x.unit}</span></div></div></li>); })}</ul>}
    {data && data.total > 0 && <div className="rounded-lg border border-line bg-surface"><Pager page={page} size={SIZE} total={data.total} set={setPage} /></div>}
    <AddProductModal open={open} onClose={() => setOpen(false)} onSaved={() => { setNote("Product saved."); setTimeout(() => setNote(""), 4000); setPage(1); load(); }} />
  </div>);
}
