"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Check, ArrowRight, Plus, Route } from "lucide-react";
import { Modal } from "./modal";
import type { RouteInfo } from "./route-map";
const RouteMap = dynamic(() => import("./route-map"), { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-lg bg-line/30" /> });
const LOCS: Record<string, [number, number]> = { "Bengaluru DC": [12.9716, 77.5946], "Hosur Hub": [12.7409, 77.8253], "Mysuru Store": [12.2958, 76.6394], "Chennai DC": [13.0827, 80.2707] };
const STEPS = ["Picked up", "Shipped", "In transit", "Reached destination"], ACT = ["Mark picked up", "Mark shipped", "Mark in transit", "Mark reached"];
type T = { id: string; from: string; to: string; items: number; date: string; step: number };
const SEED: T[] = [{ id: "TRF-0413", from: "Chennai DC", to: "Bengaluru DC", items: 9, date: "-", step: -1 }, { id: "TRF-0412", from: "Bengaluru DC", to: "Hosur Hub", items: 14, date: "04 Dec 2026", step: 2 }, { id: "TRF-0411", from: "Hosur Hub", to: "Mysuru Store", items: 6, date: "02 Dec 2026", step: 3 }, { id: "TRF-0410", from: "Bengaluru DC", to: "Mysuru Store", items: 22, date: "28 Nov 2026", step: 3 }];
const hm = (m: number) => `${Math.floor(m / 60)}h ${Math.round(m % 60)}m`;
function Tracker({ step }: { step: number }) {
  return (<ol className="flex items-start">{STEPS.map((s, i) => { const on = step >= i; return (<li key={s} className="relative flex-1 text-center">
    {i > 0 && <span className={`absolute -left-1/2 top-3 h-0.5 w-full ${step >= i ? "bg-jade" : "bg-line"}`} />}
    <span className={`relative z-10 mx-auto grid size-6 place-items-center rounded-full text-xs ${on ? "bg-jade text-white dark:text-[#211D29]" : "border border-line bg-surface text-muted"} ${step === i ? "ring-4 ring-jade/20" : ""}`}>{on ? <Check className="size-3.5" /> : i + 1}</span>
    <div className={`mt-1 text-[11px] ${on ? "text-ink" : "text-muted"}`}>{s}</div></li>); })}</ol>);
}
export function TransfersView() {
  const [rows, setRows] = useState(SEED), [open, setOpen] = useState(false), [from, setFrom] = useState("Bengaluru DC"), [to, setTo] = useState("Hosur Hub"), [n, setN] = useState("1"), [info, setInfo] = useState<RouteInfo | null>(null);
  const same = from === to, names = Object.keys(LOCS);
  const create = () => { if (same || !(Number(n) > 0)) return; setRows([{ id: "TRF-" + (414 + rows.length - SEED.length + 0), from, to, items: Number(n), date: "-", step: -1 }, ...rows]); setOpen(false); };
  const adv = (id: string) => setRows(rows.map((r) => (r.id === id && r.step < 3 ? { ...r, step: r.step + 1 } : r)));
  const Sel = ({ v, set, l }: { v: string; set: (s: string) => void; l: string }) => (<label className="block"><span className="mb-1 block text-xs font-medium text-muted">{l}</span><select className="input" value={v} onChange={(e) => { set(e.target.value); setInfo(null); }}>{names.map((x) => <option key={x}>{x}</option>)}</select></label>);
  return (<div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">Stock transfers</h1><p className="text-muted">Track every move between warehouses, checkpoint by checkpoint.</p></div><button className="btn" onClick={() => { setInfo(null); setOpen(true); }}><Plus className="size-4" />New transfer</button></div>
    <ul className="grid gap-4 xl:grid-cols-2">{rows.map((r) => (<li key={r.id} className="space-y-4 rounded-xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><div className="font-semibold">{r.id}</div><div className="flex items-center gap-1.5 text-muted">{r.from}<ArrowRight className="size-3.5" />{r.to}</div></div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${r.step === 3 ? "bg-jade/10 text-jade" : r.step < 0 ? "bg-line text-muted" : "bg-warn/10 text-warn"}`}>{r.step < 0 ? "Draft" : STEPS[r.step]}</span></div>
      <Tracker step={r.step} />
      <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-muted"><span>{r.items} items · Dispatched {r.date}</span>
        {r.step < 3 && <button onClick={() => adv(r.id)} className="rounded-md border border-line px-3 py-1.5 text-sm text-ink hover:bg-line/40">{ACT[r.step + 1]}</button>}</div></li>))}</ul>
    <p className="text-xs text-muted">Transfers on this page are not saved to a server yet.</p>
    <Modal open={open} onClose={() => setOpen(false)} title="New transfer" wide>
      <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-3"><Sel v={from} set={setFrom} l="From" /><Sel v={to} set={setTo} l="To" /><label className="block"><span className="mb-1 block text-xs font-medium text-muted">Items</span><input className="input" inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)} /></label></div>
        {same ? <p role="alert" className="rounded-lg bg-danger/10 p-3 text-danger">Choose two different warehouses.</p> : <><RouteMap key={from + to} from={LOCS[from]} to={LOCS[to]} onInfo={setInfo} />
          <div className="flex flex-wrap items-center gap-4 rounded-lg bg-line/30 p-3"><Route className="size-4 text-orchid" />{info ? <><span className="num font-medium">{info.km.toFixed(0)} km</span><span className="num">{hm(info.min)} drive</span><span className="text-xs text-muted">{info.est ? "Estimate: live routing unavailable" : "By road"}</span></> : <span className="text-muted">Finding route…</span>}</div></>}
        <div className="flex justify-end gap-2"><button onClick={() => setOpen(false)} className="rounded-md border border-line px-3 py-2 hover:bg-line/40">Cancel</button><button className="btn" disabled={same} onClick={create}>Create transfer</button></div></div>
    </Modal></div>);
}
