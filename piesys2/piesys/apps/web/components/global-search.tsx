"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Search } from "lucide-react";
import { NAV } from "./sidebar";
const ITEMS = [...NAV.flatMap(([g, its]) => its.map(([label, slug]) => ({ label, group: g as string, href: `/store${slug ? "/" + slug : ""}` }))), { label: "Point of sale", group: "Sales", href: "/pos" }, { label: "All apps", group: "PIESYS", href: "/apps" }];
export function GlobalSearch() {
  const r = useRouter(), ref = useRef<HTMLInputElement>(null), box = useRef<HTMLDivElement>(null), [q, setQ] = useState(""), [open, setOpen] = useState(false), [i, setI] = useState(0);
  const res = useMemo(() => ITEMS.filter((x) => (x.label + " " + x.group).toLowerCase().includes(q.toLowerCase())).slice(0, 8), [q]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); ref.current?.focus(); } }; const c = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    addEventListener("keydown", k); addEventListener("mousedown", c); return () => { removeEventListener("keydown", k); removeEventListener("mousedown", c); }; }, []);
  const go = (h: string) => { setOpen(false); setQ(""); ref.current?.blur(); r.push(h); };
  return (<div ref={box} className="relative min-w-0 max-w-md flex-1">
    <Search className="absolute left-3 top-2.5 size-4 text-muted" />
    <input ref={ref} value={q} role="combobox" aria-expanded={open} aria-controls="gs" aria-label="Search" placeholder="Search pages and actions" className="input rounded-full pl-9 pr-14" onFocus={() => setOpen(true)}
      onChange={(e) => { setQ(e.target.value); setI(0); setOpen(true); }}
      onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI((i + 1) % Math.max(res.length, 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI((i + res.length - 1) % Math.max(res.length, 1)); } else if (e.key === "Enter" && res[i]) go(res[i].href); else if (e.key === "Escape") { setOpen(false); ref.current?.blur(); } }} />
    <kbd className="pointer-events-none absolute right-3 top-2 hidden rounded border border-line px-1.5 py-0.5 text-[10px] text-muted sm:block">Ctrl K</kbd>
    {open && <div id="gs" role="listbox" className="absolute left-0 right-0 top-11 z-40 overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
      {res.length ? res.map((x, n) => (<button key={x.href} role="option" aria-selected={n === i} onMouseEnter={() => setI(n)} onClick={() => go(x.href)} className={`flex w-full items-center justify-between px-3 py-2 text-left ${n === i ? "bg-orchid/10 text-orchid" : ""}`}><span>{x.label}</span><span className="flex items-center gap-1 text-xs text-muted">{x.group}{n === i && <CornerDownLeft className="size-3" />}</span></button>)) : <p className="p-3 text-muted">No pages match.</p>}
      <p className="border-t border-line px-3 py-2 text-[11px] text-muted">Searches pages for now. Record search arrives with the backend.</p></div>}
  </div>);
}
