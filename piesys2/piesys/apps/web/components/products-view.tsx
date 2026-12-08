"use client";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { inrP } from "@/lib/api";
import { AddProductModal, DraftProduct } from "./add-product";
import { Empty, Pager } from "./states";

type P = DraftProduct;
const SIZE = 24;
const samples: P[] = [
  { id: "PRD-SAMPLE01", sku: "COF-250", name: "Arabica Coffee Beans 250g", short_name: "Arabica 250g", description: "Medium roast whole beans.", type: "Stock Item", category: "Beverages", hsn: "0901", gst_rate: 5, unit: "pcs", cost_paise: 42000, price_paise: 59900, reorder_level: 12, status: "active", on_hand: 36, tags: ["coffee", "popular"], notes: "", version: 1, image_names: [], details: {} },
  { id: "PRD-SAMPLE02", sku: "MUG-CER", name: "Ceramic Coffee Mug", short_name: "Coffee Mug", description: "Reusable ceramic mug.", type: "Non-consumable", category: "Kitchenware", hsn: "6912", gst_rate: 18, unit: "pcs", cost_paise: 18000, price_paise: 34900, reorder_level: 8, status: "active", on_hand: 3, tags: ["ceramic"], notes: "", version: 1, image_names: [], details: {} },
  { id: "PRD-SAMPLE03", sku: "TEA-GRN-100", name: "Green Tea 100g", short_name: "Green Tea", description: "Loose leaf green tea.", type: "Consumable", category: "Beverages", hsn: "0902", gst_rate: 5, unit: "pcs", cost_paise: 15000, price_paise: 24900, reorder_level: 10, status: "active", on_hand: 0, tags: ["tea"], notes: "", version: 1, image_names: [], details: {} },
];
const initials = (n: string) => n.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
const pill = (x: P) => (x.status !== "active" ? [x.status, "bg-line text-muted"] : x.on_hand <= 0 ? ["Out of stock", "bg-danger/10 text-danger"] : x.on_hand <= x.reorder_level ? ["Low stock", "bg-warn/10 text-warn"] : ["In stock", "bg-jade/10 text-jade"]);

export function ProductsView() {
  const [q, setQ] = useState(""), [dq, setDq] = useState(""), [page, setPage] = useState(1), [products, setProducts] = useState<P[]>(samples);
  const [open, setOpen] = useState(false), [note, setNote] = useState("");
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("add") === "1") {
      setOpen(true);
      url.searchParams.delete("add");
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    }
  }, []);
  const filtered = useMemo(() => products.filter((p) => `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(dq.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name)), [products, dq]);
  const pageItems = filtered.slice((page - 1) * SIZE, page * SIZE);
  function addProduct(product: P) { setProducts((current) => [product, ...current]); setOpen(false); setNote("Product saved to sample data."); setTimeout(() => setNote(""), 4000); setPage(1); }
  return <div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">Products</h1><p className="text-muted">The item master. Every other module reads these records.</p></div><button className="btn" onClick={() => setOpen(true)}><Plus className="size-4" />Add product</button></div>
    <div className="relative w-full sm:w-80"><Search className="absolute left-3 top-2.5 size-4 text-muted" /><input value={q} onChange={(e) => setQ(e.target.value)} className="input rounded-full pl-9" placeholder="Search products, SKU or barcode" aria-label="Search products" /></div>
    {note && <p role="status" className="text-jade">{note}</p>}
    {!pageItems.length ? <div className="rounded-lg border border-line bg-surface"><Empty title={dq ? "No products match your search." : "No products yet."} hint={dq ? undefined : "Add your first product to start tracking stock."} /></div>
      : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{pageItems.map((x) => { const [t, c] = pill(x); return (
        <li key={x.id} className="overflow-hidden rounded-xl border border-line bg-surface transition-shadow duration-150 hover:shadow-md">
          <div className="relative grid h-40 place-items-center bg-orchid/10"><span className="text-4xl font-semibold text-orchid/70">{initials(x.name)}</span><span className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${c}`}>{t}</span></div>
          <div className="space-y-2 p-4"><div><div className="truncate font-medium" title={x.name}>{x.name}</div><div className="truncate text-xs text-muted">{x.sku} · {x.category || "Uncategorised"}</div><div className="truncate text-xs text-muted">{x.type} · ID {x.id} · v{x.version}</div></div>
            <div className="flex items-baseline gap-2"><span className="num text-lg font-semibold">{inrP(x.price_paise)}</span><span className="num text-xs text-muted">cost {inrP(x.cost_paise)}</span></div>
            <div className="flex justify-between border-t border-line pt-2 text-xs text-muted"><span>GST {x.gst_rate}%</span><span>HSN {x.hsn || "–"}</span><span className="num">{x.on_hand} {x.unit}</span></div>
            {x.tags.length > 0 && <div className="flex flex-wrap gap-1">{x.tags.map((tag) => <span key={tag} className="rounded-full bg-line/50 px-2 py-0.5 text-xs text-muted">{tag}</span>)}</div>}
          </div>
        </li>); })}</ul>}
    {filtered.length > 0 && <div className="rounded-lg border border-line bg-surface"><Pager page={page} size={SIZE} total={filtered.length} set={setPage} /></div>}
    <AddProductModal open={open} onClose={() => setOpen(false)} onSaved={addProduct} existingSkus={products.map((product) => product.sku)} />
  </div>;
}
