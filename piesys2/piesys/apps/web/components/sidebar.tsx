"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LayoutDashboard, Package, Tags, ArrowLeftRight, ClipboardList, ShoppingCart, Truck, Receipt, Users, Warehouse, UserCog, CheckSquare, BarChart3, Zap, Settings, Grid2X2, PanelLeftClose, PanelLeftOpen } from "lucide-react";
const NAV = [
  ["Overview", [["Dashboard", "", LayoutDashboard]]],
  ["Inventory", [["Inventory", "inventory", Package], ["Products", "products", Tags], ["Stock transfers", "transfers", ArrowLeftRight], ["Stock adjustments", "adjustments", ClipboardList]]],
  ["Procurement", [["Purchase orders", "purchase-orders", ShoppingCart], ["Suppliers", "suppliers", Truck]]],
  ["Sales", [["Sales & billing", "sales", Receipt], ["Customers", "customers", Users]]],
  ["Operations", [["Warehouses", "warehouses", Warehouse], ["Approvals", "approvals", CheckSquare], ["Reports", "reports", BarChart3], ["Automation", "automation", Zap]]],
  ["Administration", [["Employees", "employees", UserCog], ["Settings", "settings", Settings]]],
] as const;
export function Sidebar({ name }: { name: string }) {
  const path = usePathname(); const [c, setC] = useState(false);
  useEffect(() => setC(localStorage.sidebar === "1"), []);
  const toggle = () => setC((v) => { localStorage.sidebar = v ? "0" : "1"; return !v; });
  return (
    <aside className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-surface p-2 transition-[width] duration-200 ease-out md:flex ${c ? "w-14" : "w-60"}`}>
      <div className={`mb-2 flex items-center ${c ? "flex-col gap-1" : "justify-between"}`}>
        <Link href="/apps" title="All apps" className="flex items-center gap-2 rounded-md p-2 hover:bg-line/40"><Grid2X2 className="size-4 shrink-0 text-orchid" />{!c && <span className="font-semibold">PIESYS Store</span>}</Link>
        <button onClick={toggle} aria-label={c ? "Expand sidebar" : "Collapse sidebar"} className="rounded-md p-2 text-muted hover:bg-line/40">{c ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}</button>
      </div>
      <nav className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
        {NAV.map(([g, items]) => (<div key={g} className="mb-3">
          {c ? <div className="mx-2 mb-1 border-t border-line" /> : <div className="px-2 pb-1 text-xs text-muted">{g}</div>}
          {items.map(([label, slug, I]) => { const href = `/store${slug ? "/" + slug : ""}`; const on = path === href;
            return (<Link key={label} href={href} title={c ? label : undefined} aria-current={on ? "page" : undefined}
              className={`relative flex items-center gap-2 rounded-md px-2.5 py-1.5 transition-colors duration-150 hover:bg-line/40 ${on ? "bg-orchid/10 text-orchid" : "text-muted hover:text-ink"}`}>
              {on && <span className="absolute inset-y-1.5 left-0 w-0.5 rounded bg-orchid" />}<I className="size-4 shrink-0" />{!c && label}</Link>); })}
        </div>))}
      </nav>
      {!c && <div className="border-t border-line px-2 pt-3"><div className="truncate font-medium">{name}</div><div className="text-xs text-muted">Super administrator</div></div>}
    </aside>);
}
