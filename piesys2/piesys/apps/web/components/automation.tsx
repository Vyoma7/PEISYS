"use client";
import { useState } from "react";
import { Sparkles } from "lucide-react";
type Rule = { name: string; trigger: string; cond: string; action: string; on: boolean; runs: number };
const TRIG = ["Stock changes", "Purchase order approved", "Invoice uploaded", "Daily at 8:00 am", "Payment overdue"];
const ACT = ["Notify a person", "Create a draft purchase order", "Flag for audit", "Request approval"];
const SEED: Rule[] = [
  { name: "Low-stock alert", trigger: "Stock changes", cond: "Qty ≤ reorder level", action: "Notify a person", on: true, runs: 142 },
  { name: "Auto reorder draft", trigger: "Stock changes", cond: "Qty ≤ reorder level", action: "Create a draft purchase order", on: true, runs: 37 },
  { name: "Large adjustment flag", trigger: "Stock changes", cond: "Adjustment > ₹10,000", action: "Flag for audit", on: false, runs: 3 }];
const AI = [["Tata Salt 1kg sells out in about 4 days at the current rate. Consider reordering 300 units.", "Draft reorder"], ["Hindustan Foods' last 3 invoices ran 2–3% above PO price.", "Flag supplier"], ["Mysuru Store is at 91% capacity; Hosur Hub has room.", "Plan transfer"]];
export function Automation() {
  const [rules, setRules] = useState(SEED), [f, setF] = useState({ name: "", trigger: TRIG[0], cond: "", action: ACT[0] }), [err, setErr] = useState(""), [ai, setAi] = useState(AI);
  const add = (e: React.FormEvent) => { e.preventDefault(); if (!f.name.trim() || !f.cond.trim()) return setErr("Give the rule a name and a condition."); setErr("");
    setRules([{ ...f, name: f.name.trim(), cond: f.cond.trim(), on: true, runs: 0 }, ...rules]); setF({ name: "", trigger: TRIG[0], cond: "", action: ACT[0] }); };
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (<div className="space-y-5"><div><h1 className="text-[26px] font-semibold">Automation</h1><p className="text-muted">Rules can notify, draft and flag. Anything that spends money or changes stock still goes through approval.</p></div>
    <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
      <div className="space-y-4">
        <form onSubmit={add} noValidate className="grid gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-2">
          <label><span className="mb-1 block text-xs text-muted">Rule name</span><input className="input" value={f.name} onChange={set("name")} /></label>
          <label><span className="mb-1 block text-xs text-muted">When (trigger)</span><select className="input" value={f.trigger} onChange={set("trigger")}>{TRIG.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label><span className="mb-1 block text-xs text-muted">If (condition)</span><input className="input" value={f.cond} onChange={set("cond")} placeholder="e.g. Qty ≤ reorder level" /></label>
          <label><span className="mb-1 block text-xs text-muted">Then (action)</span><select className="input" value={f.action} onChange={set("action")}>{ACT.map((t) => <option key={t}>{t}</option>)}</select></label>
          <p role="alert" className="text-xs text-danger sm:col-span-2">{err}</p><button className="btn sm:col-span-2 sm:w-fit">Add rule</button></form>
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">{rules.map((r, i) => (<li key={r.name + i} className="flex items-center gap-3 p-3">
          <div className="min-w-0 flex-1"><div className="font-medium">{r.name}</div><div className="truncate text-xs text-muted">When {r.trigger.toLowerCase()}, if {r.cond}, then {r.action.toLowerCase()}</div></div>
          <span className="num text-xs text-muted">{r.runs} runs</span>
          <button role="switch" aria-checked={r.on} aria-label={`${r.name} enabled`} onClick={() => setRules(rules.map((x, k) => (k === i ? { ...x, on: !x.on } : x)))} className={`relative h-5 w-9 rounded-full transition-colors duration-150 ${r.on ? "bg-jade" : "bg-line"}`}><span className={`absolute top-0.5 size-4 rounded-full bg-white transition-all duration-150 ${r.on ? "left-[18px]" : "left-0.5"}`} /></button></li>))}</ul>
      </div>
      <aside className="space-y-3 rounded-lg border border-dashed border-orchid/50 bg-surface p-4"><div className="flex items-center gap-2 text-sm font-medium"><Sparkles className="size-4 text-orchid" />AI insights</div>
        <p className="text-xs text-muted">Suggestions only. Nothing here is a confirmed transaction.</p>
        {ai.map(([t, a]) => (<div key={t} className="rounded-md bg-line/30 p-3"><p>{t}</p><div className="mt-2 flex gap-3 text-xs"><button className="text-orchid hover:underline">{a}</button><button onClick={() => setAi(ai.filter((x) => x[0] !== t))} className="text-muted hover:underline">Dismiss</button></div></div>))}
        {!ai.length && <p className="text-muted">No suggestions right now.</p>}</aside></div></div>);
}
