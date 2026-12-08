"use client";
import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { Modal } from "./modal";
type A = { id: string; product: string; wh: string; reason: string; before: number; after: number; cost: number; by: string; status: "Pending" | "Approved" | "Rejected" };
const PRODUCTS = [{ n: "Amul Butter 500g", sys: 24, cost: 255 }, { n: "Tata Salt 1kg", sys: 41, cost: 22 }, { n: "Surf Excel 2kg", sys: 8, cost: 410 }, { n: "Aashirvaad Atta 10kg", sys: 310, cost: 395 }];
const REASONS = ["Damaged", "Expired", "Cycle count", "Theft or loss", "Correction"], LIMIT = 5000;
const SEED: A[] = [
  { id: "ADJ-0231", product: "Amul Butter 500g", wh: "Bengaluru DC", reason: "Damaged", before: 30, after: 24, cost: 255, by: "Rahul Rao", status: "Pending" },
  { id: "ADJ-0233", product: "Surf Excel 2kg", wh: "Hosur Hub", reason: "Theft or loss", before: 20, after: 8, cost: 410, by: "Divya S", status: "Pending" },
  { id: "ADJ-0230", product: "Tata Salt 1kg", wh: "Hosur Hub", reason: "Cycle count", before: 38, after: 41, cost: 22, by: "Divya S", status: "Approved" },
  { id: "ADJ-0229", product: "Amul Butter 500g", wh: "Bengaluru DC", reason: "Expired", before: 60, after: 42, cost: 255, by: "Rahul Rao", status: "Approved" },
  { id: "ADJ-0232", product: "Aashirvaad Atta 10kg", wh: "Mysuru Store", reason: "Correction", before: 312, after: 310, cost: 395, by: "Imran Khan", status: "Rejected" }];
const inr = (n: number) => (n < 0 ? "−" : "") + "₹" + Math.abs(n).toLocaleString("en-IN");
const imp = (a: { before: number; after: number; cost: number }) => (a.after - a.before) * a.cost;
const COL = { Pending: "text-warn", Approved: "text-jade", Rejected: "text-danger" } as const;
export function AdjustmentsView() {
  const [rows, setRows] = useState(SEED), [open, setOpen] = useState(false), [pi, setPi] = useState(0), [counted, setCounted] = useState(""), [reason, setReason] = useState(REASONS[0]), [err, setErr] = useState("");
  const set = (id: string, status: A["status"]) => setRows(rows.map((r) => (r.id === id ? { ...r, status } : r)));
  const p = PRODUCTS[pi], c = Number(counted), valid = counted !== "" && Number.isFinite(c) && c >= 0, live = valid ? (c - p.sys) * p.cost : 0;
  const approved = rows.filter((r) => r.status === "Approved"), pend = rows.filter((r) => r.status === "Pending");
  const byReason = REASONS.map((r) => ({ r, v: Math.abs(approved.filter((a) => a.reason === r && imp(a) < 0).reduce((s, a) => s + imp(a), 0)) })).filter((x) => x.v > 0), max = Math.max(1, ...byReason.map((x) => x.v));
  const create = () => { if (!valid) return setErr("Enter the counted quantity."); if (c === p.sys) return setErr("Counted quantity matches the system. Nothing to adjust."); setErr("");
    setRows([{ id: "ADJ-" + (234 + rows.length - SEED.length), product: p.n, wh: "Bengaluru DC", reason, before: p.sys, after: c, cost: p.cost, by: "You", status: "Pending" }, ...rows]); setOpen(false); setCounted(""); };
  return (<div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">Stock adjustments</h1><p className="text-muted">Review variances, see what they cost, and decide. Every adjustment needs a human approver.</p></div><button className="btn" onClick={() => { setErr(""); setOpen(true); }}><Plus className="size-4" />New adjustment</button></div>
    <div className="grid gap-3 lg:grid-cols-3">
      <div className="rounded-xl border border-line bg-surface p-4"><div className="text-xs text-muted">Net impact (approved)</div><div className={`num mt-1 text-2xl font-semibold ${approved.reduce((s, a) => s + imp(a), 0) < 0 ? "text-danger" : "text-jade"}`}>{inr(approved.reduce((s, a) => s + imp(a), 0))}</div></div>
      <div className="rounded-xl border border-line bg-surface p-4"><div className="text-xs text-muted">Awaiting approval</div><div className="num mt-1 text-2xl font-semibold">{pend.length} <span className="text-sm font-normal text-muted">worth {inr(pend.reduce((s, a) => s + Math.abs(imp(a)), 0))}</span></div></div>
      <div className="rounded-xl border border-line bg-surface p-4"><div className="mb-2 text-xs text-muted">Value lost by reason</div>{byReason.length ? byReason.map((x) => (<div key={x.r} className="mb-1.5"><div className="flex justify-between text-xs"><span>{x.r}</span><span className="num">{inr(x.v)}</span></div><div className="h-1.5 rounded-full bg-line"><div className="h-full rounded-full bg-berry" style={{ width: `${(x.v / max) * 100}%` }} /></div></div>)) : <p className="text-muted">No approved losses.</p>}</div></div>
    <div className="grid gap-4 lg:grid-cols-3">{(["Pending", "Approved", "Rejected"] as const).map((s) => (<section key={s} className="space-y-3 rounded-xl bg-line/20 p-3"><h2 className={`px-1 text-sm font-medium ${COL[s]}`}>{s} · {rows.filter((r) => r.status === s).length}</h2>
      {rows.filter((r) => r.status === s).map((r) => { const d = r.after - r.before, v = imp(r); return (<article key={r.id} className="space-y-2 rounded-lg border border-line bg-surface p-3">
        <div className="flex justify-between text-xs text-muted"><span>{r.id} · {r.wh}</span><span className="rounded-full bg-line/60 px-2">{r.reason}</span></div><div className="font-medium">{r.product}</div>
        <div className="flex items-baseline justify-between"><span className="num text-muted">{r.before} → {r.after} <b className={d < 0 ? "text-danger" : "text-jade"}>({d > 0 ? "+" : ""}{d})</b></span><span className={`num font-semibold ${v < 0 ? "text-danger" : "text-jade"}`}>{inr(v)}</span></div>
        <div className="text-xs text-muted">By {r.by}{Math.abs(v) > LIMIT ? " · above ₹5,000 policy limit" : ""}</div>
        {s === "Pending" && <div className="flex gap-2 pt-1"><button onClick={() => set(r.id, "Approved")} className="inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-jade py-1.5 text-white dark:text-[#211D29]"><Check className="size-4" />Approve</button><button onClick={() => set(r.id, "Rejected")} className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-danger/40 py-1.5 text-danger"><X className="size-4" />Reject</button></div>}</article>); })}
      {!rows.some((r) => r.status === s) && <p className="p-2 text-muted">Nothing here.</p>}</section>))}</div>
    <p className="text-xs text-muted">Adjustments on this page are not saved to a server yet.</p>
    <Modal open={open} onClose={() => setOpen(false)} title="New adjustment">
      <div className="space-y-3"><label className="block"><span className="mb-1 block text-xs font-medium text-muted">Product</span><select className="input" value={pi} onChange={(e) => setPi(Number(e.target.value))}>{PRODUCTS.map((x, i) => <option key={x.n} value={i}>{x.n}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-3"><div className="rounded-lg bg-line/30 p-3"><div className="text-xs text-muted">System quantity</div><div className="num text-xl font-semibold">{p.sys}</div></div>
          <label className="block"><span className="mb-1 block text-xs font-medium text-muted">Counted quantity</span><input className="input h-[3.25rem] text-lg" inputMode="numeric" value={counted} onChange={(e) => setCounted(e.target.value)} autoFocus /></label></div>
        <div className={`rounded-lg border p-3 ${valid && live < 0 ? "border-danger/40 bg-danger/5" : "border-line bg-line/20"}`}><div className="flex justify-between"><span className="text-muted">Variance</span><b className="num">{valid ? c - p.sys : "–"}</b></div><div className="flex justify-between"><span className="text-muted">Financial impact</span><b className={`num ${live < 0 ? "text-danger" : "text-jade"}`}>{valid ? inr(live) : "–"}</b></div>
          {valid && Math.abs(live) > LIMIT && <p className="mt-1 text-xs text-warn">Above ₹5,000: needs a store manager's approval.</p>}</div>
        <label className="block"><span className="mb-1 block text-xs font-medium text-muted">Reason</span><select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((x) => <option key={x}>{x}</option>)}</select></label>
        <p role="alert" className="min-h-4 text-xs text-danger">{err}</p><div className="flex justify-end gap-2"><button onClick={() => setOpen(false)} className="rounded-md border border-line px-3 py-2 hover:bg-line/40">Cancel</button><button className="btn" onClick={create}>Submit for approval</button></div></div>
    </Modal></div>);
}
