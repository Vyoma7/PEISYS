"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ExternalLink, Minus, Plus, Printer, Trash2 } from "lucide-react";
import { addSale, HSN, nextId, openWin, printDoc, today, useSales } from "@/lib/sales-store";
import { Receipt } from "./documents";
const P = [["AMU-BTR-500", "Amul Butter 500g", 280, 12], ["TAT-SLT-1K", "Tata Salt 1kg", 28, 0], ["SRF-EXL-2K", "Surf Excel 2kg", 465, 18], ["AAS-ATA-10", "Aashirvaad Atta 10kg", 445, 5], ["PRL-G-800", "Parle-G 800g", 70, 18], ["MAG-NDL-6", "Maggi Noodles 6-pack", 84, 12]] as const;
const inr = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export function Pos() {
  const [q, setQ] = useState(""), [cart, setCart] = useState<Record<string, number>>({}), [pay, setPay] = useState("UPI"), [done, setDone] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const shown = P.filter((p) => (p[0] + p[1]).toLowerCase().includes(q.toLowerCase()));
  const add = (s: string, d = 1) => setCart((c) => { const n = (c[s] ?? 0) + d; const { [s]: _, ...rest } = c; return n > 0 ? { ...c, [s]: n } : rest; });
  const lines = P.filter((p) => cart[p[0]]).map((p) => { const base = p[2] * 100 * cart[p[0]]; return { p, qty: cart[p[0]], base, tax: Math.round((base * p[3]) / 100) }; });
  const sub = lines.reduce((a, l) => a + l.base, 0), tax = lines.reduce((a, l) => a + l.tax, 0), total = sub + tax;
  const sold = useSales().find((s) => s.id === done);
  const charge = () => { if (lines.length && !done) { const id = nextId(); addSale({ id, date: today(), customer: "Walk-in", payment: pay, status: "Paid", lines: lines.map((l) => ({ sku: l.p[0], name: l.p[1], hsn: HSN[l.p[0]] ?? "", qty: l.qty, rate: l.p[2] * 100, gst: l.p[3] })) }); setDone(id); } };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "F9") { e.preventDefault(); charge(); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); });
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:h-dvh lg:grid-cols-[1fr_380px]">
      <section className="flex min-w-0 flex-col p-4 lg:min-h-0 lg:p-5">
        <div className="mb-4 flex items-center gap-3"><Link href="/store/sales" aria-label="Back" className="rounded-md p-2 text-muted hover:bg-line/50"><ArrowLeft className="size-4" /></Link>
          <input ref={ref} autoFocus value={q} onChange={(e) => setQ(e.target.value)} className="input max-w-md" placeholder="Search or scan barcode, Enter adds" aria-label="Search products"
            onKeyDown={(e) => { if (e.key === "Enter" && shown[0]) { add(shown[0][0]); setQ(""); } }} /></div>
        <div className="no-scrollbar grid flex-1 content-start gap-3 lg:overflow-y-auto sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((p) => (<button key={p[0]} onClick={() => add(p[0])} className="rounded-lg border border-line bg-surface p-4 text-left transition-colors duration-150 hover:border-orchid">
            <div className="font-medium">{p[1]}</div><div className="text-xs text-muted">{p[0]} · GST {p[3]}%</div><div className="num mt-2 text-base font-semibold">{inr(p[2] * 100)}</div></button>))}
        </div>
      </section>
      <aside className="flex flex-col border-t border-line bg-surface p-4 lg:min-h-0 lg:border-l lg:border-t-0 lg:p-5">
        <h2 className="mb-3 text-base font-semibold">Current sale</h2>
        <div className="no-scrollbar max-h-60 flex-1 space-y-2 overflow-y-auto lg:max-h-none">
          {!lines.length && <p className="text-muted">Add items to start a sale.</p>}
          {lines.map((l) => (<div key={l.p[0]} className="flex items-center gap-2 rounded-md border border-line p-2">
            <div className="min-w-0 flex-1"><div className="truncate font-medium">{l.p[1]}</div><div className="num text-xs text-muted">{inr(l.p[2] * 100)} × {l.qty}</div></div>
            <button aria-label="Less" onClick={() => add(l.p[0], -1)} className="rounded p-1 hover:bg-line/50"><Minus className="size-3" /></button><span className="num w-5 text-center">{l.qty}</span>
            <button aria-label="More" onClick={() => add(l.p[0])} className="rounded p-1 hover:bg-line/50"><Plus className="size-3" /></button>
            <button aria-label="Remove" onClick={() => add(l.p[0], -l.qty)} className="rounded p-1 text-danger hover:bg-line/50"><Trash2 className="size-3" /></button></div>))}
        </div>
        <dl className="num mt-3 space-y-1 border-t border-line pt-3 text-muted">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(sub)}</dd></div>
          <div className="flex justify-between"><dt>CGST</dt><dd>{inr(Math.floor(tax / 2))}</dd></div><div className="flex justify-between"><dt>SGST</dt><dd>{inr(tax - Math.floor(tax / 2))}</dd></div>
          <div className="flex justify-between text-lg font-semibold text-ink"><dt>Total</dt><dd>{inr(total)}</dd></div></dl>
        <div className="mt-3 grid grid-cols-3 gap-2">{["Cash", "UPI", "Card"].map((m) => (<button key={m} onClick={() => setPay(m)} className={`rounded-md border py-2 transition-colors duration-150 ${pay === m ? "border-orchid bg-orchid/10 text-orchid" : "border-line text-muted"}`}>{m}</button>))}</div>
        <button className="btn mt-3 py-3" disabled={!lines.length} onClick={charge}>Charge {inr(total)} (F9)</button>
      </aside>
      {done && sold && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/40 p-4"><div role="dialog" aria-label="Receipt" className="w-80 max-w-full rounded-xl border border-line bg-surface p-4">
        <div className="overflow-hidden rounded border border-line"><Receipt sale={sold} /></div>
        <div className="mt-3 grid grid-cols-2 gap-2"><button className="inline-flex items-center justify-center gap-1 rounded-md border border-line py-2 hover:bg-line/40" onClick={() => printDoc(sold.id, "receipt")}><Printer className="size-4" />Print</button><button className="inline-flex items-center justify-center gap-1 rounded-md border border-line py-2 hover:bg-line/40" onClick={() => openWin(sold.id)}><ExternalLink className="size-4" />Window</button></div>
        <button className="btn mt-2 w-full" onClick={() => { setCart({}); setDone(null); setQ(""); ref.current?.focus(); }}>New sale</button>
        <p className="mt-2 text-center text-xs text-muted">Saved to this browser. It appears in Sales & billing now.</p></div></div>}
    </div>);
}
