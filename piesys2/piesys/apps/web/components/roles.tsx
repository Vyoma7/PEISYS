"use client";
import { useState } from "react";
import { ProfileAvatar } from "./profile-avatar";
const ROLES = ["Store manager", "Inventory manager", "Procurement officer", "Sales executive", "Warehouse manager", "Accountant", "Auditor"];
const AREAS = ["Inventory", "Procurement", "Sales", "Warehouses", "Finance", "Settings"], ACTS = ["View", "Create", "Edit", "Approve", "Delete", "Export"];
const init = (r: string) => { const s = new Set<string>(); AREAS.forEach((a) => s.add(`${a}:View`)); if (r === "Procurement officer") ["Create", "Edit"].forEach((x) => s.add(`Procurement:${x}`)); if (r === "Auditor") AREAS.forEach((a) => s.add(`${a}:Export`)); return s; };
export function Roles() {
  const [role, setRole] = useState(ROLES[0]), [perm, setPerm] = useState<Record<string, Set<string>>>(() => Object.fromEntries(ROLES.map((r) => [r, init(r)])));
  const [req, setReq] = useState([["Priya Nair", "priya@sunrisefoods.in", "Sunrise Foods"], ["Arjun Patel", "arjun@patelmart.in", "Patel Mart"]]);
  const tog = (k: string) => setPerm((p) => { const s = new Set(p[role]); s.has(k) ? s.delete(k) : s.add(k); return { ...p, [role]: s }; });
  return (<div className="space-y-6"><div><h1 className="text-[26px] font-semibold">Roles & access</h1><p className="text-muted">Who can do what. Sample data; enforcement will live in the API, not here.</p></div>
    <section className="rounded-lg border border-line bg-surface"><h2 className="border-b border-line p-4 text-sm font-medium">Pending access requests</h2>
      {req.map(([n, e, o]) => (<div key={e} className="flex flex-wrap items-center gap-3 border-b border-line p-3 last:border-0"><ProfileAvatar name={n} size="md"/><div className="min-w-0 flex-1 basis-48"><div className="font-medium">{n} · {o}</div><div className="text-xs text-muted">{e}</div></div>
        <button className="btn" onClick={() => setReq(req.filter((x) => x[1] !== e))}>Approve</button><button className="rounded-md border border-line px-3 py-2 hover:bg-line/40" onClick={() => setReq(req.filter((x) => x[1] !== e))}>Reject</button></div>))}
      {!req.length && <p className="p-4 text-muted">No pending requests.</p>}</section>
    <section><div className="mb-3 flex flex-wrap gap-2">{ROLES.map((r) => (<button key={r} onClick={() => setRole(r)} className={`rounded-full border px-3 py-1 text-xs transition-colors duration-150 ${role === r ? "border-orchid bg-orchid/10 text-orchid" : "border-line text-muted"}`}>{r}</button>))}</div>
      <div className="overflow-x-auto rounded-lg border border-line bg-surface"><table className="w-full"><thead className="text-left text-xs text-muted"><tr><th className="p-3">Area</th>{ACTS.map((a) => <th key={a} className="p-3 text-center">{a}</th>)}</tr></thead>
        <tbody>{AREAS.map((a) => (<tr key={a} className="border-t border-line"><td className="p-3 font-medium">{a}</td>{ACTS.map((x) => (<td key={x} className="p-3 text-center"><input type="checkbox" className="size-4 accent-[rgb(var(--orchid))]" aria-label={`${role}: ${x} ${a}`} checked={perm[role].has(`${a}:${x}`)} onChange={() => tog(`${a}:${x}`)} /></td>))}</tr>))}</tbody></table></div></section></div>);
}
