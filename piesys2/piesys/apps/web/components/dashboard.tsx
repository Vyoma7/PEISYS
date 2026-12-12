"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, Boxes, IndianRupee, PackageX, Plus, ShoppingCart } from "lucide-react";
import { api } from "@/lib/api";
import { inr, today, totals, useSales } from "@/lib/sales-store";
import { DashCharts } from "./dash-charts";
type S = { product_id: string; sku: string; name: string; warehouse: string; qty: number; reorder_level: number };
const DEMO_STOCK:S[]=[
  {product_id:"demo-dash-1",sku:"AMU-BTR-500",name:"Amul Butter 500g",warehouse:"Bengaluru DC",qty:30,reorder_level:20},
  {product_id:"demo-dash-2",sku:"TAT-SAL-1K",name:"Tata Salt 1kg",warehouse:"Hosur Hub",qty:12,reorder_level:25},
  {product_id:"demo-dash-3",sku:"SURF-EX-2K",name:"Surf Excel 2kg",warehouse:"Mysuru Store",qty:0,reorder_level:12},
  {product_id:"demo-dash-4",sku:"AAS-ATT-10K",name:"Aashirvaad Atta 10kg",warehouse:"Chennai DC",qty:48,reorder_level:20},
];
const Tile = ({ I, l, v, c, href }: any) => (<Link href={href} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-4 transition-colors duration-150 hover:border-orchid"><span className={`grid size-10 place-items-center rounded-lg bg-current/10 ${c}`}><I className="size-5" /></span><div className="min-w-0"><div className="text-xs text-muted">{l}</div><div className="num truncate text-xl font-semibold text-ink">{v}</div></div></Link>);
const tone = (s: string) => (s === "Paid" ? "bg-jade/10 text-jade" : s === "Refunded" ? "bg-danger/10 text-danger" : "bg-warn/10 text-warn");
export function Dashboard({ name, org }: { name: string; org: string }) {
  const [stock, setStock] = useState<S[] | null>(null), [products, setProducts] = useState<number | null>(null), [down, setDown] = useState(false);
  useEffect(() => { Promise.all([api<{ items: S[] }>("/stock?size=100"), api<{ total: number }>("/products?size=1")]).then(([s, p]) => { setStock(s.items); setProducts(p.total); }).catch(() => setDown(true)); }, []);
  const sales = useSales(), h = new Date().getHours(), hi = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const todays = sales.filter((s) => s.date === today() && s.status !== "Refunded").reduce((a, s) => a + totals(s.lines).total, 0);
  const demoMode=down||stock?.length===0,shownStock=demoMode?DEMO_STOCK:stock??[];
  const attn = shownStock.filter((x) => x.qty <= x.reorder_level).sort((a, b) => a.qty / Math.max(a.reorder_level, 1) - b.qty / Math.max(b.reorder_level, 1)).slice(0, 6);
  const low = shownStock.filter((x) => x.qty > 0 && x.qty <= x.reorder_level).length, out = shownStock.filter((x) => x.qty <= 0).length, v = (n: number | null) => (n === null ? "–" : n);
  return (<div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">{hi}, {name}</h1><p className="text-muted">{org} · {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p></div>
      <div className="flex gap-2"><Link href="/store/products" className="inline-flex items-center gap-2 rounded-md border border-line px-3 py-2 hover:bg-line/40"><Plus className="size-4" />Add product</Link><Link href="/pos" className="btn"><ShoppingCart className="size-4" />New sale</Link></div></div>
    {demoMode && <p className="rounded-lg border border-info/30 bg-info/5 p-3 text-sm text-muted"><span className="font-medium text-info">Demo preview</span> — Dashboard examples are for display only and are not saved to the API.{down?" Live stock data is unavailable.":""}</p>}
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4"><Tile I={Boxes} l="Products" v={v(down?64:products)} c="text-orchid" href="/store/products" /><Tile I={AlertTriangle} l="Low stock lines" v={v(low)} c="text-warn" href="/store/inventory" /><Tile I={PackageX} l="Out of stock lines" v={v(out)} c="text-danger" href="/store/inventory" /><Tile I={IndianRupee} l="Today's sales" v={inr(todays|| (demoMode&&sales.length?totals(sales[0].lines).total:0))} c="text-jade" href="/store/sales" /></div>
    <div className="grid gap-4 xl:grid-cols-3">
      <section className="rounded-xl border border-line bg-surface xl:col-span-2"><div className="flex items-center justify-between border-b border-line p-4"><h2 className="text-sm font-medium">Needs attention</h2><Link href="/store/inventory" className="inline-flex items-center gap-1 text-xs text-orchid hover:underline">Inventory<ArrowRight className="size-3" /></Link></div>
        {!stock && !down ? <div className="h-40 animate-pulse bg-line/20" /> : !attn.length ? <p className="p-6 text-muted">{down ? "Connect the API to see stock alerts." : "Nothing is below its reorder level."}</p> :
          <ul className="divide-y divide-line">{attn.map((x) => (<li key={x.product_id + x.warehouse} className="flex items-center gap-3 p-3"><div className="min-w-0 flex-1"><div className="truncate font-medium">{x.name}</div><div className="text-xs text-muted">{x.warehouse} · reorder at {x.reorder_level}</div></div>
            <span className={`num font-semibold ${x.qty <= 0 ? "text-danger" : "text-warn"}`}>{x.qty}</span><span className={`rounded-full px-2 py-0.5 text-xs ${x.qty <= 0 ? "bg-danger/10 text-danger" : "bg-warn/10 text-warn"}`}>{x.qty <= 0 ? "Out" : "Low"}</span></li>))}</ul>}</section>
      <section className="rounded-xl border border-line bg-surface"><div className="flex items-center justify-between border-b border-line p-4"><h2 className="text-sm font-medium">Recent sales</h2><Link href="/store/sales" className="inline-flex items-center gap-1 text-xs text-orchid hover:underline">All<ArrowRight className="size-3" /></Link></div>
        <ul className="divide-y divide-line">{sales.slice(0, 5).map((s) => (<li key={s.id} className="flex items-center gap-3 p-3"><div className="min-w-0 flex-1"><div className="font-medium">{s.id}</div><div className="truncate text-xs text-muted">{s.customer} · {s.payment}</div></div><span className="num text-sm">{inr(totals(s.lines).total)}</span><span className={`rounded-full px-2 py-0.5 text-xs ${tone(s.status)}`}>{s.status}</span></li>))}</ul></section></div>
    <DashCharts />
  </div>);
}
