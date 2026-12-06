import { calc, inr, totals, type Sale } from "@/lib/sales-store";
const SELLER = { name: "PIESYS Retail Pvt Ltd", addr: "12 MG Road, Bengaluru, Karnataka 560001", gstin: "29AABCP1234F1Z5" };
export function Receipt({ sale }: { sale: Sale }) {
  const t = totals(sale.lines); const refunded = sale.status === "Refunded";
  return (<div className="w-full bg-white p-4 font-mono text-[12px] leading-5 text-black">
    <div className="text-center font-semibold">{SELLER.name}</div><div className="text-center">{SELLER.addr}</div><div className="text-center">GSTIN {SELLER.gstin}</div>
    <div className="my-2 border-t border-dashed border-black" />
    <div className="flex justify-between"><span>{refunded ? "CREDIT NOTE" : "RECEIPT"} {sale.id}</span><span>{sale.date}</span></div><div>Customer: {sale.customer}</div>
    <div className="my-2 border-t border-dashed border-black" />
    {sale.lines.map((l) => (<div key={l.sku} className="mb-1"><div>{l.name}</div><div className="flex justify-between"><span>{l.qty} × {inr(l.rate)} ({l.gst}%)</span><span>{inr(calc(l).base)}</span></div></div>))}
    <div className="my-2 border-t border-dashed border-black" />
    <div className="flex justify-between"><span>Subtotal</span><span>{inr(t.sub)}</span></div><div className="flex justify-between"><span>CGST</span><span>{inr(t.cgst)}</span></div><div className="flex justify-between"><span>SGST</span><span>{inr(t.sgst)}</span></div>
    <div className="flex justify-between text-sm font-bold"><span>TOTAL</span><span>{inr(t.total)}</span></div>
    <div className="mt-1">Paid via {sale.payment} · {sale.status.toUpperCase()}</div>
    <div className="mt-3 text-center">Thank you. Visit again.</div></div>);
}
export function Invoice({ sale }: { sale: Sale }) {
  const t = totals(sale.lines); const title = sale.status === "Refunded" ? "Credit note" : "Tax invoice";
  const th = "border border-black/30 p-1.5 text-left font-medium", td = "border border-black/30 p-1.5";
  return (<div className="mx-auto w-full max-w-[794px] bg-white p-8 text-[12px] text-black">
    <div className="flex justify-between gap-4"><div><div className="text-lg font-semibold">{SELLER.name}</div><div>{SELLER.addr}</div><div>GSTIN {SELLER.gstin}</div></div>
      <div className="text-right"><div className="text-xl font-semibold uppercase">{title}</div><div>{sale.id}</div><div>{sale.date}</div></div></div>
    <div className="mt-4">Bill to: <b>{sale.customer}</b> · Payment: {sale.payment} · Status: {sale.status}</div>
    <div className="mt-4 overflow-x-auto"><table className="w-full border-collapse whitespace-nowrap"><thead><tr>{["Item", "HSN", "Qty", "Rate", "Taxable", "GST %", "CGST", "SGST", "Amount"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
      <tbody>{sale.lines.map((l) => { const c = calc(l); return (<tr key={l.sku}><td className={td}>{l.name}</td><td className={td}>{l.hsn}</td><td className={td}>{l.qty}</td><td className={td}>{inr(l.rate)}</td><td className={td}>{inr(c.base)}</td><td className={td}>{l.gst}</td><td className={td}>{inr(c.cgst)}</td><td className={td}>{inr(c.sgst)}</td><td className={td}>{inr(c.amount)}</td></tr>); })}</tbody></table></div>
    <div className="ml-auto mt-4 w-64 space-y-1"><div className="flex justify-between"><span>Taxable value</span><span>{inr(t.sub)}</span></div><div className="flex justify-between"><span>CGST</span><span>{inr(t.cgst)}</span></div><div className="flex justify-between"><span>SGST</span><span>{inr(t.sgst)}</span></div>
      <div className="flex justify-between border-t border-black pt-1 text-sm font-bold"><span>Total</span><span>{inr(t.total)}</span></div></div>
    <p className="mt-8 text-[11px] text-black/60">Place of supply: Karnataka. Computer-generated document. Seller details are sample data.</p></div>);
}
