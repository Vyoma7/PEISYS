"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Search } from "lucide-react";
import { ProfileAvatar } from "./profile-avatar";
type Cell = string | number;
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
const tone = (s: string) =>
  /^(healthy|approved|received|active|paid|completed|enabled|posted|on track)/i.test(s) ? "text-jade bg-jade/10"
  : /^(rejected|out of stock|cancelled|overdue|suspended|failed|critical)/i.test(s) ? "text-danger bg-danger/10"
  : /^(pending|draft|low|in transit|partial|review|disabled)/i.test(s) ? "text-warn bg-warn/10" : "text-muted bg-line/50";
export function DataTable({ cols, rows, base }: { cols: string[]; rows: Cell[][]; base?: string }) {
  const kind = (c: string) => (c.endsWith("#") ? "n" : c.endsWith("₹") ? "m" : c.endsWith("!") ? "s" : "t");
  const label = (c: string) => (kind(c) === "t" ? c : c.slice(0, -1));
  const si = cols.findIndex((c) => kind(c) === "s");
  const [q, setQ] = useState(""), [f, setF] = useState("All"), [sort, setSort] = useState<[number, 1 | -1] | null>(null);
  const opts = useMemo(() => (si < 0 ? [] : ["All", ...Array.from(new Set(rows.map((r) => String(r[si]))))]), [rows, si]);
  const data = useMemo(() => {
    let d = rows.filter((r) => (f === "All" || String(r[si]) === f) && r.join(" ").toLowerCase().includes(q.toLowerCase()));
    if (sort) d = [...d].sort((a, b) => (a[sort[0]] > b[sort[0]] ? 1 : a[sort[0]] < b[sort[0]] ? -1 : 0) * sort[1]);
    return d;
  }, [rows, q, f, sort, si]);
  return (
    <div className="space-y-3">
      <div className="no-print flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64"><Search className="absolute left-2.5 top-2.5 size-4 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} className="input pl-8" placeholder="Filter rows" aria-label="Filter rows" /></div>
        {opts.map((o) => (<button key={o} onClick={() => setF(o)} className={`rounded-full border px-3 py-1 text-xs transition-colors duration-150 ${f === o ? "border-line bg-line/50 text-ink" : "border-line text-muted hover:text-ink"}`}>{o}</button>))}
        <span className="num ml-auto text-xs text-muted">{data.length} of {rows.length}</span>
      </div>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface">
        <table className="w-full whitespace-nowrap">
          <thead className="text-left text-xs text-muted"><tr>{cols.map((c, i) => (
            <th key={c} className={`p-3 ${kind(c) === "n" || kind(c) === "m" ? "text-right" : ""}`}>
              <button onClick={() => setSort(sort?.[0] === i ? [i, (sort[1] * -1) as 1 | -1] : [i, 1])} className="inline-flex items-center gap-1 hover:text-ink">{label(c)}
                {sort?.[0] === i && (sort[1] === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}</button></th>))}</tr></thead>
          <tbody>{data.map((r, ri) => (<tr key={ri} className="border-t border-line transition-colors duration-150 hover:bg-line/30">
            {r.map((v, i) => { const k = kind(cols[i]); return (
              <td key={i} className={`p-3 ${k === "n" || k === "m" ? "num text-right" : ""} ${i === 0 ? "font-medium" : ""}`}>
                {k === "m" ? inr(Number(v)) : k === "s" ? <span className={`rounded-full px-2 py-0.5 text-xs ${tone(String(v))}`}>{v}</span> : cols[i] === "Employee" ? <span className="inline-flex items-center gap-2"><ProfileAvatar name={String(v)} size="sm"/>{v}</span> : i === 0 && base ? <Link href={`${base}/${encodeURIComponent(String(v))}`} className="text-orchid hover:underline">{v}</Link> : v}</td>); })}</tr>))}
            {!data.length && <tr><td colSpan={cols.length} className="p-8 text-center text-muted">Nothing matches your filters.</td></tr>}</tbody>
        </table>
      </div>
    </div>);
}
