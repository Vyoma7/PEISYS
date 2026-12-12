"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, ChevronDown } from "lucide-react";
import { ProfileAvatar } from "./profile-avatar";
import { LayoutDashboard, Package, Tags, ArrowLeftRight, ClipboardList, ShoppingCart, Truck, Receipt, Warehouse, UserCog, CheckSquare, BarChart3, Zap, Settings, FileUp, ShieldCheck, Grid2X2, PanelLeftClose, PanelLeftOpen } from "lucide-react";
export const NAV = [
  ["Overview", [["Dashboard", "", LayoutDashboard]]],
  ["Inventory", [["Inventory", "inventory", Package], ["Products", "products", Tags], ["Stock transfers", "transfers", ArrowLeftRight], ["Stock adjustments", "adjustments", ClipboardList]]],
  ["Procurement", [["Purchase orders", "purchase-orders", ShoppingCart], ["Suppliers", "suppliers", Truck], ["Documents", "documents", FileUp]]],
  ["Sales", [["Quotations", "sales?tab=Quotations", FileUp], ["Sales orders", "sales?tab=Sales%20Orders", ShoppingCart], ["Deliveries", "sales?tab=Deliveries", Truck]]],
  ["Billing", [["Invoices", "billing?tab=Invoices", Receipt], ["Recurring invoices", "billing?tab=Recurring%20Invoices", ClipboardList], ["Credit notes", "billing?tab=Credit%20Notes", FileUp], ["Returns", "billing?tab=Returns", ArrowLeftRight], ["Payments", "billing?tab=Payments", ShoppingCart], ["Receivables", "billing?tab=Receivables", Receipt]]],
  ["Operations", [["Warehouses", "warehouses", Warehouse], ["Approvals", "approvals", CheckSquare], ["Reports", "reports", BarChart3], ["Automation", "automation", Zap]]],
  ["Administration", [["Employees", "employees", UserCog], ["Roles & access", "roles", ShieldCheck], ["Settings", "settings", Settings]]],
] as const;
export function Sidebar({ name }: { name: string }) {
  const path = usePathname(), query = useSearchParams(); const [c, setC] = useState(false), [expanded, setExpanded] = useState<Record<string, boolean>>({Sales:true,Billing:true});
  useEffect(() => setC(localStorage.sidebar ? localStorage.sidebar === "1" : innerWidth < 1100), []);
  const toggle = () => setC((v) => { localStorage.sidebar = v ? "0" : "1"; return !v; });
  return (
    <aside className={`no-print sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface p-2 transition-[width] duration-200 ease-out md:flex ${c ? "w-14" : "w-60"}`}>
      <div className={`mb-2 flex items-center ${c ? "flex-col gap-1" : "justify-between"}`}>
        <Link href="/apps" title="All apps" className="flex items-center gap-2 rounded-md p-2 hover:bg-line/40"><Grid2X2 className="size-4 shrink-0 text-orchid" />{!c && <span className="font-semibold">PIESYS Store</span>}</Link>
        <button onClick={toggle} aria-label={c ? "Expand sidebar" : "Collapse sidebar"} className="rounded-md p-2 text-muted hover:bg-line/40">{c ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}</button>
      </div>
      <nav className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        {NAV.map(([g, items]) => (<div key={g} className="mb-3">
          {c ? <div className="mx-2 mb-1 border-t border-line" /> : g === "Sales" || g === "Billing" ? <div className="flex items-center justify-between px-2 pb-1 text-xs text-muted"><Link href={`/store/${g.toLowerCase()}?tab=Dashboard`} className="hover:text-ink">{g}</Link><button type="button" aria-label={`${expanded[g]?"Collapse":"Expand"} ${g} menu`} aria-expanded={expanded[g]} onClick={()=>setExpanded(v=>({...v,[g]:!v[g]}))}><ChevronDown className={`size-3 transition-transform ${expanded[g]?"":"-rotate-90"}`}/></button></div> : <div className="px-2 pb-1 text-xs text-muted">{g}</div>}
          {(c || (g !== "Sales" && g !== "Billing") || expanded[g]) && items.map(([label, slug, I]) => { const [route,tab] = slug.split("?tab="); const href = `/store${route ? "/" + route : ""}${tab ? `?tab=${tab}` : ""}`; const on = path === `/store${route ? "/" + route : ""}` && (tab ? query.get("tab") === decodeURIComponent(tab) || (!query.get("tab") && tab === "Dashboard") : true);
            return (<Link key={label} href={href} title={c ? label : undefined} aria-current={on ? "page" : undefined}
              className={`relative flex items-center gap-2 rounded-md px-2.5 py-1.5 transition-colors duration-150 hover:bg-line/40 ${on ? "bg-orchid/10 text-orchid" : "text-muted hover:text-ink"}`}>
              {on && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded bg-orchid" />}<I className="size-4 shrink-0" />{!c && label}</Link>); })}
        </div>))}
      </nav>
      {!c && <div className="flex items-center gap-2 border-t border-line px-2 pt-3"><ProfileAvatar name={name} size="sm"/><div className="min-w-0"><div className="truncate font-medium">{name}</div><div className="text-xs text-muted">Super administrator</div></div></div>}
    </aside>);
}

export function MobileMenu() {
  const [o, setO] = useState(false); const path = usePathname(), query = useSearchParams(); const [expanded, setExpanded] = useState<Record<string, boolean>>({Sales:true,Billing:true});
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setO(false); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  return (<div className="no-print md:hidden">
    <button aria-label="Open menu" onClick={() => setO(true)} className="rounded-md p-2 text-muted hover:bg-line/50"><Menu className="size-5" /></button>
    <div className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-200 ${o ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={() => setO(false)} />
    <aside aria-hidden={!o} className={`fixed left-0 top-0 z-50 flex h-dvh w-72 max-w-[85vw] flex-col bg-surface p-3 transition-transform duration-200 ease-out ${o ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="mb-2 flex items-center justify-between"><Link href="/apps" onClick={() => setO(false)} className="flex items-center gap-2 p-2 font-semibold"><Grid2X2 className="size-4 text-orchid" />PIESYS Store</Link><button aria-label="Close menu" onClick={() => setO(false)} className="rounded-md p-2 text-muted"><X className="size-4" /></button></div>
      <nav className="no-scrollbar flex-1 overflow-y-auto">{NAV.map(([g, items]) => (<div key={g} className="mb-3"><div className="px-2 pb-1 text-xs text-muted">{g === "Sales" || g === "Billing" ? <div className="flex items-center justify-between"><Link href={`/store/${g.toLowerCase()}?tab=Dashboard`} onClick={()=>setO(false)} className="hover:text-ink">{g}</Link><button type="button" aria-label={`${expanded[g]?"Collapse":"Expand"} ${g} menu`} aria-expanded={expanded[g]} onClick={()=>setExpanded(v=>({...v,[g]:!v[g]}))}><ChevronDown className={`size-3 transition-transform ${expanded[g]?"":"-rotate-90"}`}/></button></div> : g}</div>
        {(g !== "Sales" && g !== "Billing" || expanded[g]) && items.map(([label, slug, I]) => { const [route,tab] = slug.split("?tab="); const href = `/store${route ? "/" + route : ""}${tab ? `?tab=${tab}` : ""}`; const on = path === `/store${route ? "/" + route : ""}` && (tab ? query.get("tab") === decodeURIComponent(tab) || (!query.get("tab") && tab === "Dashboard") : true); return (<Link key={label} href={href} onClick={() => setO(false)} tabIndex={o ? 0 : -1}
          className={`flex items-center gap-2 rounded-md px-2.5 py-2 ${on ? "bg-orchid/10 text-orchid" : "text-muted"}`}><I className="size-4" />{label}</Link>); })}</div>))}</nav>
    </aside></div>);
}
