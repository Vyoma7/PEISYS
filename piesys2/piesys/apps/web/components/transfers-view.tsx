"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Check, ArrowRight, Plus, Route, X } from "lucide-react";
import { Modal } from "./modal";
import type { RouteInfo } from "./route-map";
const RouteMap = dynamic(() => import("./route-map"), { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-lg bg-line/30" /> });
const LOCS: Record<string, [number, number]> = { "Bengaluru DC": [12.9716, 77.5946], "Hosur Hub": [12.7409, 77.8253], "Mysuru Store": [12.2958, 76.6394], "Chennai DC": [13.0827, 80.2707] };
const STEPS = ["Picked up", "Shipped", "In transit", "Reached destination"], ACT = ["Mark picked up", "Mark shipped", "Mark in transit", "Mark reached"];
type Line = { productId: string; sku: string; name: string; qty: number };
type T = { id: string; from: string; to: string; lines: Line[]; items: number; date: string; step: number };
type StockItem = { id: string; sku: string; name: string; qty: number };
const STOCK: Record<string, StockItem[]> = {
  "Bengaluru DC": [{ id: "p-cof", sku: "COF-250", name: "Arabica Coffee Beans 250g", qty: 36 }, { id: "p-mug", sku: "MUG-CER", name: "Ceramic Coffee Mug", qty: 28 }, { id: "p-tea", sku: "TEA-GRN-100", name: "Green Tea 100g", qty: 15 }],
  "Hosur Hub": [{ id: "p-cof", sku: "COF-250", name: "Arabica Coffee Beans 250g", qty: 18 }, { id: "p-mug", sku: "MUG-CER", name: "Ceramic Coffee Mug", qty: 11 }, { id: "p-tea", sku: "TEA-GRN-100", name: "Green Tea 100g", qty: 24 }],
  "Mysuru Store": [{ id: "p-cof", sku: "COF-250", name: "Arabica Coffee Beans 250g", qty: 9 }, { id: "p-mug", sku: "MUG-CER", name: "Ceramic Coffee Mug", qty: 22 }, { id: "p-tea", sku: "TEA-GRN-100", name: "Green Tea 100g", qty: 19 }],
  "Chennai DC": [{ id: "p-cof", sku: "COF-250", name: "Arabica Coffee Beans 250g", qty: 40 }, { id: "p-mug", sku: "MUG-CER", name: "Ceramic Coffee Mug", qty: 17 }, { id: "p-tea", sku: "TEA-GRN-100", name: "Green Tea 100g", qty: 31 }],
};
const SEED: T[] = [
  { id: "TRF-0413", from: "Chennai DC", to: "Bengaluru DC", lines: [{ productId: "p-cof", sku: "COF-250", name: "Arabica Coffee Beans 250g", qty: 5 }, { productId: "p-mug", sku: "MUG-CER", name: "Ceramic Coffee Mug", qty: 4 }], items: 9, date: "-", step: -1 },
  { id: "TRF-0412", from: "Bengaluru DC", to: "Hosur Hub", lines: [{ productId: "p-tea", sku: "TEA-GRN-100", name: "Green Tea 100g", qty: 14 }], items: 14, date: "04 Dec 2026", step: 2 },
  { id: "TRF-0411", from: "Hosur Hub", to: "Mysuru Store", lines: [{ productId: "p-mug", sku: "MUG-CER", name: "Ceramic Coffee Mug", qty: 6 }], items: 6, date: "02 Dec 2026", step: 3 },
  { id: "TRF-0410", from: "Bengaluru DC", to: "Mysuru Store", lines: [{ productId: "p-cof", sku: "COF-250", name: "Arabica Coffee Beans 250g", qty: 22 }], items: 22, date: "28 Nov 2026", step: 3 },
];
const hm = (m: number) => `${Math.floor(m / 60)}h ${Math.round(m % 60)}m`;
function Tracker({ step }: { step: number }) {
  return (<ol className="flex items-start">{STEPS.map((s, i) => { const on = step >= i; return (<li key={s} className="relative flex-1 text-center">
    {i > 0 && <span className={`absolute -left-1/2 top-3 h-0.5 w-full ${step >= i ? "bg-jade" : "bg-line"}`} />}
    <span className={`relative z-10 mx-auto grid size-6 place-items-center rounded-full text-xs ${on ? "bg-jade text-white dark:text-[#211D29]" : "border border-line bg-surface text-muted"} ${step === i ? "ring-4 ring-jade/20" : ""}`}>{on ? <Check className="size-3.5" /> : i + 1}</span>
    <div className={`mt-1 text-[11px] ${on ? "text-ink" : "text-muted"}`}>{s}</div></li>); })}</ol>);
}
export function TransfersView() {
  const [rows, setRows] = useState(SEED), [open, setOpen] = useState(false), [from, setFrom] = useState("Bengaluru DC"), [to, setTo] = useState("Hosur Hub"), [lines, setLines] = useState([{ productId: "", qty: "1" }]), [info, setInfo] = useState<RouteInfo | null>(null), [formErr, setFormErr] = useState(""), [tracking, setTracking] = useState<string | null>(null);
  const same = from === to, names = Object.keys(LOCS), sourceStock = STOCK[from] || [];
  const setSource = (value: string) => { setFrom(value); setLines([{ productId: "", qty: "1" }]); setInfo(null); setFormErr(""); };
  const changeLine = (index: number, patch: Partial<{ productId: string; qty: string }>) => setLines((current) => current.map((line, i) => i === index ? { ...line, ...patch } : line));
  const create = () => {
    if (same) return setFormErr("Choose two different warehouses.");
    if (!lines.length || lines.some((line) => !line.productId || !Number.isFinite(Number(line.qty)) || Number(line.qty) <= 0)) return setFormErr("Select an inventory item and enter a quantity for every line.");
    const selected = lines.map((line) => { const item = sourceStock.find((stock) => stock.id === line.productId)!; return { productId: item.id, sku: item.sku, name: item.name, qty: Number(line.qty) }; });
    const over = selected.find((line) => line.qty > (sourceStock.find((stock) => stock.id === line.productId)?.qty || 0));
    if (over) return setFormErr(`${over.name} has only ${sourceStock.find((stock) => stock.id === over.productId)?.qty || 0} available in ${from}.`);
    setRows((current) => [{ id: `TRF-${String(414 + current.length - SEED.length).padStart(4, "0")}`, from, to, lines: selected, items: selected.reduce((sum, line) => sum + line.qty, 0), date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }), step: -1 }, ...current]);
    setFormErr(""); setLines([{ productId: "", qty: "1" }]); setOpen(false);
  };
  const adv = (id: string) => setRows((current) => current.map((r) => (r.id === id && r.step < 3 ? { ...r, step: r.step + 1 } : r)));
  const Sel = ({ v, set, l }: { v: string; set: (s: string) => void; l: string }) => (<label className="block"><span className="mb-1 block text-xs font-medium text-muted">{l}</span><select className="input" value={v} onChange={(e) => { set(e.target.value); setInfo(null); }}>{names.map((x) => <option key={x}>{x}</option>)}</select></label>);
  return (<div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">Stock transfers</h1><p className="text-muted">Track every move between warehouses, checkpoint by checkpoint.</p></div><button className="btn" onClick={() => { setInfo(null); setFormErr(""); setLines([{ productId: "", qty: "1" }]); setOpen(true); }}><Plus className="size-4" />New transfer</button></div>
    <ul className="grid gap-4 xl:grid-cols-2">{rows.map((r) => (<li key={r.id} className="space-y-3 rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="font-semibold">{r.id}</div><div className="flex items-center gap-1.5 text-muted">{r.from}<ArrowRight className="size-3.5" />{r.to}</div></div>
        <div className="flex items-center gap-2"><button type="button" onClick={() => setTracking((current) => current === r.id ? null : r.id)} className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-xs font-medium text-ink hover:bg-line/40"><Route className="size-3.5 text-orchid" />{tracking === r.id ? "Hide map" : "Track"}</button><span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${r.step === 3 ? "bg-jade/10 text-jade" : r.step < 0 ? "bg-line text-muted" : "bg-warn/10 text-warn"}`}>{r.step < 0 ? "Draft" : STEPS[r.step]}</span></div></div>
      <Tracker step={r.step} />
      <div className="flex flex-wrap gap-1.5">{r.lines.map((line) => <span key={`${line.productId}-${line.sku}`} className="rounded-full bg-line/40 px-2.5 py-1 text-xs text-muted">{line.name} · {line.qty}</span>)}</div>
      <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-muted"><span>{r.items} items · Dispatched {r.date}</span>
        {r.step < 3 && <button onClick={() => adv(r.id)} className="rounded-md border border-line px-3 py-1.5 text-sm text-ink hover:bg-line/40">{ACT[r.step + 1]}</button>}</div>
      {tracking === r.id && <div className="rounded-lg border border-line bg-line/10 p-2.5"><div className="mb-2 flex items-center justify-between text-xs"><span className="font-medium">Route tracking</span><span className="text-muted">{r.step < 0 ? "Awaiting pickup" : STEPS[r.step]}</span></div><RouteMap key={`${r.id}-track`} from={LOCS[r.from]} to={LOCS[r.to]} progress={r.step < 0 ? 0 : r.step === 0 ? 0.08 : r.step === 1 ? 0.28 : r.step === 2 ? 0.68 : 1} compact onInfo={() => {}} /></div>}
      </li>))}</ul>
    <p className="text-xs text-muted">Transfers on this page are not saved to a server yet.</p>
    <Modal open={open} onClose={() => setOpen(false)} title="New transfer" wide>
      <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><Sel v={from} set={setSource} l="From warehouse" /><Sel v={to} set={setTo} l="To warehouse" /></div>
        <section className="space-y-3 rounded-xl border border-line p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-semibold">Transfer items</h3><p className="text-xs text-muted">Select products from the source warehouse inventory and enter quantities.</p></div><span className="text-xs text-muted">{sourceStock.length} inventory items</span></div>
          {lines.map((line, index) => { const chosen = sourceStock.find((stock) => stock.id === line.productId); const chosenElsewhere = lines.filter((other, i) => i !== index).map((other) => other.productId); return <div key={index} className="grid items-end gap-3 rounded-lg bg-line/20 p-3 sm:grid-cols-[minmax(0,1fr)_150px_36px]">
            <label className="block"><span className="mb-1 block text-xs font-medium text-muted">Inventory item</span><select className="input" value={line.productId} onChange={(e) => changeLine(index, { productId: e.target.value })}><option value="">Select a product</option>{sourceStock.map((item) => <option key={item.id} value={item.id} disabled={chosenElsewhere.includes(item.id)}>{item.name} ({item.sku}) · {item.qty} available</option>)}</select></label>
            <label className="block"><span className="mb-1 block text-xs font-medium text-muted">Transfer quantity</span><input type="number" min="0.001" step="0.001" max={chosen?.qty} className="input" value={line.qty} onChange={(e) => changeLine(index, { qty: e.target.value })} />{chosen && <span className="mt-1 block text-[11px] text-muted">Available: {chosen.qty}</span>}</label>
            <button type="button" aria-label="Remove item" disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((_, i) => i !== index))} className="grid size-9 place-items-center rounded-md border border-line text-muted hover:bg-line/40 disabled:opacity-40"><X className="size-4" /></button>
          </div>; })}
          <button type="button" disabled={lines.length >= sourceStock.length || same} onClick={() => setLines((current) => [...current, { productId: "", qty: "1" }])} className="inline-flex items-center gap-1.5 rounded-md border border-line px-3 py-2 text-sm hover:bg-line/40 disabled:opacity-50"><Plus className="size-4" />Add another item</button>
        </section>
        {same ? <p role="alert" className="rounded-lg bg-danger/10 p-3 text-danger">Choose two different warehouses.</p> : <><RouteMap key={from + to} from={LOCS[from]} to={LOCS[to]} onInfo={setInfo} />
          <div className="flex flex-wrap items-center gap-4 rounded-lg bg-line/30 p-3"><Route className="size-4 text-orchid" />{info ? <><span className="num font-medium">{info.km.toFixed(0)} km</span><span className="num">{hm(info.min)} drive</span><span className="text-xs text-muted">{info.est ? "Estimate: live routing unavailable" : "By road"}</span></> : <span className="text-muted">Finding route…</span>}</div></>}
        {formErr && <p role="alert" className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{formErr}</p>}
        <div className="flex justify-end gap-2"><button onClick={() => setOpen(false)} className="rounded-md border border-line px-3 py-2 hover:bg-line/40">Cancel</button><button className="btn" disabled={same} onClick={create}>Create transfer</button></div></div>
    </Modal></div>);
}
