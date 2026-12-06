"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { DataTable } from "./data-table";
import { PrintButton } from "./print-button";
import type { Mod } from "@/lib/modules";
type Cell = string | number;
const kind = (c: string) => (c.endsWith("#") ? "n" : c.endsWith("₹") ? "m" : c.endsWith("!") ? "s" : "t");
const label = (c: string) => (kind(c) === "t" ? c : c.slice(0, -1));
export function ModuleView({ m, slug }: { m: Mod; slug: string }) {
  const [rows, setRows] = useState<Cell[][]>(m.rows), [open, setOpen] = useState(false), [errs, setErrs] = useState<Record<number, string>>({}), [toast, setToast] = useState("");
  const statuses = Array.from(new Set(m.rows.map((r) => String(r[m.cols.findIndex((c) => kind(c) === "s")] ?? "")))).filter(Boolean);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const fd = new FormData(e.currentTarget); const er: Record<number, string> = {}; const row: Cell[] = [];
    m.cols.forEach((c, i) => { const v = String(fd.get("f" + i) ?? "").trim(); const k = kind(c);
      if (!v) er[i] = `${label(c)} is required.`; else if ((k === "n" || k === "m") && !Number.isFinite(Number(v))) er[i] = "Enter a number.";
      row.push(k === "n" || k === "m" ? Number(v) : v); });
    setErrs(er); if (Object.keys(er).length) return;
    setRows([row, ...rows]); setOpen(false); setToast(`${m.title}: record added (sample data, not saved to a server).`); setTimeout(() => setToast(""), 4000);
  }
  return (<div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">{m.title}</h1><p className="text-muted">{m.desc}</p></div>
      <div className="no-print flex gap-2"><PrintButton />{m.action === "Open POS" ? <Link href="/pos" className="btn"><Plus className="size-4" />Open POS</Link> : <button className="btn" onClick={() => { setErrs({}); setOpen(true); }}><Plus className="size-4" />{m.action}</button>}</div></div>
    <DataTable cols={m.cols} rows={rows} base={`/store/${slug}`} />
    <div className={`fixed inset-0 z-30 bg-black/30 transition-opacity duration-200 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={() => setOpen(false)} />
    <aside aria-hidden={!open} className={`fixed right-0 top-0 z-40 flex h-dvh w-96 max-w-full flex-col border-l border-line bg-surface transition-transform duration-200 ease-out ${open ? "translate-x-0" : "translate-x-full"}`}>
      <div className="flex items-center justify-between border-b border-line p-4"><h2 className="text-base font-semibold">{m.action}</h2><button aria-label="Close" onClick={() => setOpen(false)} className="rounded-md p-1 text-muted hover:bg-line/50"><X className="size-4" /></button></div>
      {open && <form onSubmit={submit} noValidate className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-4">
        {m.cols.map((c, i) => (<label key={c} className="block"><span className="mb-1 block text-xs font-medium text-muted">{label(c)}</span>
          {kind(c) === "s" ? <select name={"f" + i} className="input" defaultValue={statuses[0]}>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
            : <input name={"f" + i} className="input" inputMode={kind(c) === "t" ? "text" : "decimal"} aria-invalid={!!errs[i]} />}
          <span role="alert" className="text-xs text-danger">{errs[i]}</span></label>))}
        <button className="btn w-full">Save</button></form>}
    </aside>
    {toast && <div role="status" className="fixed inset-x-4 bottom-20 z-50 md:inset-x-auto md:bottom-4 md:right-4 rounded-md border border-jade/40 bg-surface px-4 py-3 text-jade shadow-sm">{toast}</div>}
  </div>);
}
