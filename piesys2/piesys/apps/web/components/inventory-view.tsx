"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Boxes, PackageX, Plus, Search, Layers } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Modal } from "./modal";
import { Empty, Pager, Skeleton } from "./states";
type S = { product_id: string; sku: string; name: string; warehouse_id: string; warehouse: string; qty: number; reorder_level: number };
type Opt = { id: string; name: string; sku?: string };
const SIZE = 25;
const DEMO_STOCK:S[]=[
  {product_id:"demo-prd-1",sku:"AMU-BTR-500",name:"Amul Butter 500g",warehouse_id:"demo-wh-1",warehouse:"Bengaluru DC",qty:30,reorder_level:20},
  {product_id:"demo-prd-2",sku:"TAT-SAL-1K",name:"Tata Salt 1kg",warehouse_id:"demo-wh-1",warehouse:"Bengaluru DC",qty:12,reorder_level:25},
  {product_id:"demo-prd-3",sku:"SURF-EX-2K",name:"Surf Excel 2kg",warehouse_id:"demo-wh-2",warehouse:"Hosur Hub",qty:0,reorder_level:12},
  {product_id:"demo-prd-4",sku:"AAS-ATT-10K",name:"Aashirvaad Atta 10kg",warehouse_id:"demo-wh-3",warehouse:"Mysuru Store",qty:48,reorder_level:20},
];
const st = (q: number, r: number) => (q <= 0 ? ["Out of stock", "text-danger", "bg-danger"] : q <= r ? ["Low", "text-warn", "bg-warn"] : ["Healthy", "text-jade", "bg-jade"]);
const Lbl = ({ l, children }: { l: string; children: React.ReactNode }) => (<label className="block"><span className="mb-1 block text-xs font-medium text-muted">{l}</span>{children}</label>);
export function InventoryView() {
  const [q, setQ] = useState(""), [dq, setDq] = useState(""), [page, setPage] = useState(1), [data, setData] = useState<{ items: S[]; total: number } | null>(null);
  const [err, setErr] = useState<ApiError | null>(null), [loading, setLoading] = useState(true), [mv, setMv] = useState(false), [ferr, setFerr] = useState(""), [busy, setBusy] = useState(false), [note, setNote] = useState("");
  const [prods, setProds] = useState<Opt[]>([]), [whs, setWhs] = useState<Opt[]>([]), [key, setKey] = useState("");
  const router = useRouter();
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const load = useCallback(async () => { setLoading(true); setErr(null);
    try { setData(await api(`/stock?q=${encodeURIComponent(dq)}&page=${page}&size=${SIZE}`)); } catch (e) { setErr(e as ApiError); } finally { setLoading(false); } }, [dq, page]);
  useEffect(() => { load(); }, [load]);
  async function openMv() { setFerr(""); setKey(crypto.randomUUID()); setMv(true);
    try { const [p, w] = await Promise.all([api<{ items: Opt[] }>("/products?size=100&sort=name"), api<{ items: Opt[] }>("/warehouses")]); setProds(p.items); setWhs(w.items); } catch (e) { setFerr((e as ApiError).message); } }
  async function addWh(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try { await api("/warehouses", { method: "POST", body: JSON.stringify(f) }); setWhs((await api<{ items: Opt[] }>("/warehouses")).items); setFerr(""); } catch (x) { setFerr((x as ApiError).message); } }
  async function save(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); setFerr(""); const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (!f.product_id || !f.warehouse_id) return setFerr("Choose a product and a warehouse.");
    if (!(Number(f.qty) !== 0 && Number.isFinite(Number(f.qty)))) return setFerr("Enter a quantity.");
    setBusy(true);
    try { await api("/stock/movements", { method: "POST", body: JSON.stringify({ ...f, qty: Number(f.qty), idempotency_key: key }) }); setMv(false); setNote("Movement recorded."); setTimeout(() => setNote(""), 4000); load(); }
    catch (x) { setFerr((x as ApiError).message); } finally { setBusy(false); } }
  const demoMode=!loading&&(!data||!data.items.length), items = demoMode ? DEMO_STOCK.filter(x=>`${x.name} ${x.sku}`.toLowerCase().includes(dq.toLowerCase())) : data?.items ?? [], units = items.reduce((a, x) => a + x.qty, 0), low = items.filter((x) => x.qty > 0 && x.qty <= x.reorder_level).length, out = items.filter((x) => x.qty <= 0).length;
  const Tile = ({ I, l, v, c }: any) => (<div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4"><span className={`grid size-10 place-items-center rounded-lg bg-current/10 ${c}`}><I className="size-5" /></span><div><div className="text-xs text-muted">{l}</div><div className="num text-xl font-semibold text-ink">{v}</div></div></div>);
  return (<div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">Inventory</h1><p className="text-muted">Stock by product and warehouse. Every change is a ledger entry.</p></div>
      <div className="flex gap-2"><button className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 hover:bg-line/40" onClick={() => router.push("/store/products?add=1")}><Plus className="size-4" />Add product</button><button className="btn" onClick={openMv}><Layers className="size-4" />Record movement</button></div></div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Tile I={Boxes} l="Stock lines" v={demoMode?DEMO_STOCK.length:data?.total ?? "–"} c="text-orchid" /><Tile I={Layers} l="Units in view" v={units} c="text-info" /><Tile I={AlertTriangle} l="Low in view" v={low} c="text-warn" /><Tile I={PackageX} l="Out in view" v={out} c="text-danger" /></div>
    <div className="relative w-full sm:w-80"><Search className="absolute left-3 top-2.5 size-4 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} className="input rounded-full pl-9" placeholder="Search name or SKU" aria-label="Search stock" /></div>
    {note && <p role="status" className="text-jade">{note}</p>}
    {demoMode&&<p className="rounded-md border border-info/30 bg-info/5 px-3 py-2 text-sm text-muted"><span className="font-medium text-info">Demo preview</span> — Example stock rows are for display only and are not saved to the API.{err?` Live data is unavailable: ${err.message}`:""}</p>}
    <div className="overflow-x-auto rounded-xl border border-line bg-surface">
      {loading && !data ? <Skeleton /> : !items.length ? <Empty title="No stock rows match your search." hint={demoMode?"Try another product name or SKU.":"Record an inward movement to add stock to a warehouse."} /> :
        <table className={`w-full whitespace-nowrap ${loading ? "opacity-60" : ""}`}><thead className="bg-line/20 text-left text-xs text-muted"><tr><th className="p-3">Product</th><th>Warehouse</th><th className="text-right">Available</th><th className="px-4">Level</th><th className="p-3">Status</th></tr></thead>
          <tbody>{items.map((x) => { const [t, tc, bc] = st(x.qty, x.reorder_level), pct = Math.min(100, Math.round((x.qty / Math.max(x.reorder_level * 2, 1)) * 100)); return (
            <tr key={x.product_id + x.warehouse_id} className="border-t border-line transition-colors duration-150 hover:bg-line/30"><td className="p-3"><div className="font-medium">{x.name}</div><div className="text-xs text-muted">{x.sku}</div></td><td>{x.warehouse}</td><td className="num text-right font-medium">{x.qty}</td>
              <td className="px-4"><div className="h-1.5 w-32 overflow-hidden rounded-full bg-line"><div className={`h-full rounded-full ${bc}`} style={{ width: `${pct}%` }} /></div><div className="mt-0.5 text-[11px] text-muted">reorder at {x.reorder_level}</div></td><td className={`p-3 ${tc}`}>{t}</td></tr>); })}</tbody></table>}
      {!demoMode&&data&&data.total > 0 && <Pager page={page} size={SIZE} total={data.total} set={setPage} />}
    </div>
    <Modal open={mv} onClose={() => setMv(false)} title="Record stock movement">
      {!whs.length ? <form onSubmit={addWh} className="space-y-3"><p className="text-muted">Create your first warehouse to hold stock.</p><input name="code" className="input" placeholder="Code, e.g. MAIN" aria-label="Warehouse code" /><input name="name" className="input" placeholder="Name, e.g. Main warehouse" aria-label="Warehouse name" /><p role="alert" className="text-xs text-danger">{ferr}</p><button className="btn w-full">Create warehouse</button></form> :
      <form onSubmit={save} noValidate className="space-y-3">
        <Lbl l="Product"><select name="product_id" className="input" defaultValue=""><option value="" disabled>Select…</option>{prods.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>)}</select></Lbl>
        <div className="grid grid-cols-2 gap-3"><Lbl l="Warehouse"><select name="warehouse_id" className="input" defaultValue={whs[0]?.id}>{whs.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></Lbl>
          <Lbl l="Type"><select name="kind" className="input"><option value="inward">Inward (add)</option><option value="outward">Outward (remove)</option><option value="adjustment">Adjustment (+/−)</option></select></Lbl></div>
        <Lbl l="Quantity"><input name="qty" inputMode="decimal" className="input" /></Lbl><Lbl l="Reason"><input name="reason" className="input" placeholder="e.g. Opening stock" /></Lbl>
        <p role="alert" className="min-h-4 text-xs text-danger">{ferr}</p><button className="btn w-full" disabled={busy}>{busy ? "Recording…" : "Record movement"}</button></form>}
    </Modal>
  </div>);
}
