"use client";
import { useState } from "react";
import { Check, Circle, X } from "lucide-react";
import { ProfileAvatar } from "./profile-avatar";
type Step = { who: string; role: string; s: "done" | "current" | "todo" };
type Req = { id: string; type: string; by: string; dept: string; date: string; amt: number; why: string; status: string; chain: Step[]; log: string[] };
const S = (...a: [string, string, Step["s"]][]): Step[] => a.map(([who, role, s]) => ({ who, role, s }));
const SEED: Req[] = [
  { id: "PO-2087", type: "Purchase order", by: "Meena Pillai", dept: "Procurement", date: "06 Dec 2026", amt: 482500, why: "Quarterly restock of staples from Hindustan Foods.", status: "Pending", chain: S(["Meena Pillai", "Requester", "done"], ["Rahul Rao", "Store manager", "current"], ["Kiran Das", "Finance", "todo"]), log: [] },
  { id: "ADJ-0231", type: "Stock adjustment", by: "Rahul Rao", dept: "Operations", date: "05 Dec 2026", amt: 1530, why: "6 units damaged in handling at Bengaluru DC.", status: "Pending", chain: S(["Rahul Rao", "Requester", "done"], ["Aarav Mehta", "Administrator", "current"]), log: [] },
  { id: "REF-0042", type: "Refund", by: "Sales desk", dept: "Sales", date: "05 Dec 2026", amt: 2400, why: "Customer returned a sealed carton within 7 days.", status: "Pending", chain: S(["Sales desk", "Requester", "done"], ["Rahul Rao", "Store manager", "current"]), log: [] }];
export function Approvals() {
  const [reqs, setReqs] = useState(SEED), [sel, setSel] = useState(SEED[0].id), [note, setNote] = useState("");
  const r = reqs.find((x) => x.id === sel)!;
  const upd = (fn: (r: Req) => Req) => setReqs(reqs.map((x) => (x.id === sel ? fn(x) : x)));
  const act = (a: "approve" | "reject" | "changes") => { if (a !== "approve" && !note.trim()) return alert0(); upd((x) => {
    const log = [...x.log, `${a === "approve" ? "Approved" : a === "reject" ? "Rejected" : "Changes requested"}${note ? ": " + note : ""}`];
    if (a !== "approve") return { ...x, status: a === "reject" ? "Rejected" : "Changes requested", log };
    const i = x.chain.findIndex((c) => c.s === "current"); const chain = x.chain.map((c, k) => (k === i ? { ...c, s: "done" as const } : k === i + 1 ? { ...c, s: "current" as const } : c));
    return { ...x, chain, log, status: i + 1 >= chain.length ? "Approved" : "Pending" }; }); setNote(""); };
  const [err, setErr] = useState(false); const alert0 = () => setErr(true);
  const tone = (s: string) => (s === "Approved" ? "text-jade bg-jade/10" : s === "Rejected" ? "text-danger bg-danger/10" : "text-warn bg-warn/10");
  return (<div className="space-y-4"><div><h1 className="text-[26px] font-semibold">Approvals</h1><p className="text-muted">Every request that needs a decision, in one inbox.</p></div>
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface">{reqs.map((x) => (<li key={x.id}><button onClick={() => { setSel(x.id); setErr(false); }} className={`w-full p-3 text-left transition-colors duration-150 hover:bg-line/30 ${x.id === sel ? "bg-orchid/10" : ""}`}>
        <div className="flex justify-between"><span className="font-medium">{x.id}</span><span className={`rounded-full px-2 py-0.5 text-xs ${tone(x.status)}`}>{x.status}</span></div><div className="flex items-center gap-1.5 text-xs text-muted">{x.type} · <ProfileAvatar name={x.by} size="sm"/>{x.by}</div></button></li>))}</ul>
      <section className="space-y-4 rounded-lg border border-line bg-surface p-5">
        <div><h2 className="text-lg font-semibold">{r.id} · {r.type}</h2><p className="mt-2 flex items-center gap-2 text-muted"><ProfileAvatar name={r.by} size="sm"/>{r.by} · {r.dept} · {r.date}</p></div>
        <div className="num text-2xl font-semibold">₹{r.amt.toLocaleString("en-IN")}</div><p>{r.why}</p>
        <ol className="space-y-3 border-l border-line pl-4">{r.chain.map((c) => (<li key={c.who + c.role} className="relative">
          <span className={`absolute -left-[25px] grid size-4 place-items-center rounded-full ${c.s === "done" ? "bg-jade text-white" : c.s === "current" ? "bg-warn text-white" : "bg-line"}`}>{c.s === "done" ? <Check className="size-3" /> : <Circle className="size-2" />}</span>
          <div className="flex items-center gap-2"><ProfileAvatar name={c.who} size="sm"/><span className="font-medium">{c.who}</span></div><div className="ml-9 text-xs text-muted">{c.role} · {c.s === "done" ? "Approved" : c.s === "current" ? "Waiting" : "Not started"}</div></li>))}</ol>
        {r.log.map((l, i) => <p key={i} className="rounded-md bg-line/40 p-2 text-muted">{l}</p>)}
        {r.status === "Pending" && <div className="space-y-2"><textarea value={note} onChange={(e) => { setNote(e.target.value); setErr(false); }} className="input" rows={2} placeholder="Comment (required to reject or request changes)" aria-label="Comment" />
          {err && <p role="alert" className="text-xs text-danger">Add a comment first.</p>}
          <div className="flex flex-wrap gap-2"><button className="btn" onClick={() => act("approve")}><Check className="size-4" />Approve</button>
            <button className="rounded-md border border-line px-3 py-2 hover:bg-line/40" onClick={() => act("changes")}>Request changes</button>
            <button className="rounded-md border border-danger/40 px-3 py-2 text-danger hover:bg-danger/10" onClick={() => act("reject")}><X className="inline size-4" /> Reject</button></div></div>}
      </section></div></div>);
}
