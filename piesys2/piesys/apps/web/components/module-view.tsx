"use client";
import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { DataTable } from "./data-table";
import { Modal } from "./modal";
import { PrintButton } from "./print-button";
import type { Mod } from "@/lib/modules";
const PRINTABLE = new Set(["purchase-orders", "reports"]);
type Cell = string | number;
const kind = (c: string) => (c.endsWith("#") ? "n" : c.endsWith("₹") ? "m" : c.endsWith("!") ? "s" : "t");
const label = (c: string) => (kind(c) === "t" ? c : c.slice(0, -1));
export function ModuleView({ m, slug }: { m: Mod; slug: string }) {
  const [rows, setRows] = useState<Cell[][]>(m.rows), [open, setOpen] = useState(false), [errs, setErrs] = useState<Record<number, string>>({}), [toast, setToast] = useState("");
  const si = m.cols.findIndex((c) => kind(c) === "s"), statuses = Array.from(new Set(m.rows.map((r) => String(r[si] ?? "")))).filter(Boolean);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const fd = new FormData(e.currentTarget), er: Record<number, string> = {}, row: Cell[] = [];
    m.cols.forEach((c, i) => { const v = String(fd.get("f" + i) ?? "").trim(), k = kind(c);
      if (!v) er[i] = `${label(c)} is required.`; else if ((k === "n" || k === "m") && !Number.isFinite(Number(v))) er[i] = "Enter a number.";
      row.push(k === "n" || k === "m" ? Number(v) : v); });
    setErrs(er); if (Object.keys(er).length) return;
    setRows([row, ...rows]); setOpen(false); setToast(`${m.title}: record added (sample data, not saved to a server).`); setTimeout(() => setToast(""), 4000);
  }
  return (<div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">{m.title}</h1><p className="text-muted">{m.desc}</p></div>
      <div className="no-print flex gap-2">{PRINTABLE.has(slug) && <PrintButton />}{m.action === "Open POS" ? <Link href="/pos" className="btn"><Plus className="size-4" />Open POS</Link> : <button className="btn" onClick={() => { setErrs({}); setOpen(true); }}><Plus className="size-4" />{m.action}</button>}</div></div>
    <DataTable cols={m.cols} rows={rows} base={`/store/${slug}`} />
    <Modal open={open} onClose={() => setOpen(false)} title={m.action} wide>
      <form onSubmit={submit} noValidate className="grid gap-3 sm:grid-cols-2">
        {m.cols.map((c, i) => (<label key={c} className="block"><span className="mb-1 block text-xs font-medium text-muted">{label(c)}</span>
          {kind(c) === "s" ? <select name={"f" + i} className="input" defaultValue={statuses[0]}>{statuses.map((s) => <option key={s}>{s}</option>)}</select> : <input name={"f" + i} className="input" inputMode={kind(c) === "t" ? "text" : "decimal"} aria-invalid={!!errs[i]} />}
          <span role="alert" className="text-xs text-danger">{errs[i]}</span></label>))}
        <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={() => setOpen(false)} className="rounded-md border border-line px-3 py-2 hover:bg-line/40">Cancel</button><button className="btn">Save</button></div></form>
    </Modal>
    {toast && <div role="status" className="fixed inset-x-4 bottom-20 z-50 rounded-md border border-jade/40 bg-surface px-4 py-3 text-jade shadow-sm md:inset-x-auto md:bottom-4 md:right-4">{toast}</div>}
  </div>);
}
