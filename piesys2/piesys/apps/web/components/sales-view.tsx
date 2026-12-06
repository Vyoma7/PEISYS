"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ExternalLink, Plus, Printer, X } from "lucide-react";
import { inr, openWin, printDoc, totals, updateSale, useSales } from "@/lib/sales-store";
import { Receipt } from "./documents";
const tone = (s: string) => (s === "Paid" ? "text-jade bg-jade/10" : s === "Refunded" ? "text-danger bg-danger/10" : "text-warn bg-warn/10");
export function SalesView() {
  const sales = useSales(), [sel, setSel] = useState<string | null>(null), [q, setQ] = useState("");
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setSel(null); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const rows = sales.filter((s) => (s.id + s.customer + s.payment + s.status).toLowerCase().includes(q.toLowerCase())), cur = sales.find((s) => s.id === sel);
  const btn = "inline-flex items-center gap-1 rounded-md border border-line px-3 py-1.5 hover:bg-line/40";
  return (<div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">Sales & billing</h1><p className="text-muted">Sales made in the POS appear here at once. Select one to see its receipt.</p></div>
      <Link href="/pos" className="btn"><Plus className="size-4" />Open POS</Link></div>
    <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
      <div className="min-w-0 space-y-3"><input value={q} onChange={(e) => setQ(e.target.value)} className="input w-full sm:w-64" placeholder="Filter sales" aria-label="Filter sales" />
        <div className="overflow-x-auto rounded-lg border border-line bg-surface"><table className="w-full whitespace-nowrap"><thead className="text-left text-xs text-muted"><tr><th className="p-3">Invoice</th><th>Customer</th><th>Date</th><th>Payment</th><th className="text-right">Total</th><th className="p-3">Status</th></tr></thead>
          <tbody>{rows.map((s) => (<tr key={s.id} onClick={() => setSel(s.id)} className={`cursor-pointer border-t border-line transition-colors duration-150 hover:bg-line/30 ${s.id === sel ? "bg-orchid/10" : ""}`}>
            <td className="p-3"><button className="font-medium text-orchid hover:underline">{s.id}</button></td><td>{s.customer}</td><td>{s.date}</td><td>{s.payment}</td><td className="num text-right">{inr(totals(s.lines).total)}</td><td className="p-3"><span className={`rounded-full px-2 py-0.5 text-xs ${tone(s.status)}`}>{s.status}</span></td></tr>))}
            {!rows.length && <tr><td colSpan={6} className="p-8 text-center text-muted">No sales match.</td></tr>}</tbody></table></div></div>
      <div className={`fixed inset-0 z-30 bg-black/30 transition-opacity duration-200 xl:hidden ${cur ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={() => setSel(null)} />
      <aside aria-hidden={!cur} className={`no-print fixed inset-y-0 right-0 z-40 flex w-[380px] max-w-full flex-col gap-3 overflow-y-auto border-l border-line bg-surface p-4 transition-transform duration-200 ease-out xl:static xl:z-auto xl:h-fit xl:translate-x-0 xl:rounded-lg xl:border ${cur ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex items-center justify-between"><h2 className="text-sm font-medium">Receipt</h2><button aria-label="Close" onClick={() => setSel(null)} className="rounded-md p-1 text-muted hover:bg-line/50 xl:hidden"><X className="size-4" /></button></div>
        {cur ? <>
          <div className="mx-auto w-full max-w-[302px] overflow-hidden rounded border border-line"><Receipt sale={cur} /></div>
          <div className="flex flex-wrap gap-2"><button className={btn} onClick={() => printDoc(cur.id, "receipt")}><Printer className="size-4" />Receipt</button><button className={btn} onClick={() => printDoc(cur.id, "invoice")}><Printer className="size-4" />Invoice</button><button className={btn} onClick={() => openWin(cur.id)}><ExternalLink className="size-4" />Open in window</button></div>
          {cur.status === "Paid" && <button className={`${btn} text-danger`} onClick={() => updateSale(cur.id, { status: "Refunded" })}>Refund and issue credit note</button>}
          {cur.status === "Refunded" && <button className={btn} onClick={() => updateSale(cur.id, { status: "Paid" })}>Reverse refund</button>}
          {cur.status === "Pending" && <button className="btn" onClick={() => updateSale(cur.id, { status: "Paid" })}>Mark as paid</button>}
          <p className="text-xs text-muted">Changes show instantly here, in the list and in any open receipt window. Stored in this browser until the server is connected.</p></>
          : <p className="hidden text-muted xl:block">Select a sale to see its receipt here.</p>}
      </aside></div></div>);
}
