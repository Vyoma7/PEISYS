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
const ON = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"], TN = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
const two = (n: number) => (n < 20 ? ON[n] : TN[Math.floor(n / 10)] + (n % 10 ? " " + ON[n % 10] : ""));
const three = (n: number) => (n >= 100 ? ON[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " : "") : "") + (n % 100 ? two(n % 100) : "");
const words = (n: number) => { if (!n) return "Zero"; const p: string[] = [], cr = Math.floor(n / 1e7), lk = Math.floor(n / 1e5) % 100, th = Math.floor(n / 1e3) % 100, r = n % 1000; if (cr) p.push(three(cr) + " Crore"); if (lk) p.push(two(lk) + " Lakh"); if (th) p.push(two(th) + " Thousand"); if (r) p.push(three(r)); return p.join(" "); };
const inWords = (p: number) => `${words(Math.floor(p / 100))} Rupees${p % 100 ? " and " + words(p % 100) + " Paise" : ""} Only`;
export function Invoice({ sale }: { sale: Sale }) {
  const t = totals(sale.lines); const cn = sale.status === "Refunded", title = cn ? "Credit Note" : "Tax Invoice";
  const th = "border border-black/25 bg-black/[0.04] p-1.5 text-left font-semibold", td = "border border-black/25 p-1.5 align-top";
  return (<div className="relative mx-auto w-full max-w-[794px] overflow-hidden bg-white p-8 text-[12px] leading-5 text-black" style={{ printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>
    <div aria-hidden className="pointer-events-none absolute inset-0 grid select-none place-items-center"><span className="-rotate-[28deg] whitespace-nowrap text-[130px] font-bold tracking-[0.2em] text-black/[0.05]">PIESYS</span></div>
    <div className="relative">
      <div className="flex items-start justify-between border-b-2 border-black pb-3"><div><div className="text-2xl font-bold tracking-wide">PIESYS</div><div className="text-[11px] text-black/60">Retail Pvt Ltd</div></div>
        <div className="text-right"><div className="text-base font-semibold">{title}/Bill of Supply/Cash Memo</div><div className="text-[11px] text-black/60">(Original for Recipient)</div></div></div>
      <div className="mt-4 grid grid-cols-2 gap-6"><div><div className="font-semibold">Sold By</div><div>{SELLER.name}</div><div>{SELLER.addr}</div><div>GST Registration No: {SELLER.gstin}</div></div>
        <div className="text-right"><div className="font-semibold">Billing Address</div><div>{sale.customer}</div><div>Karnataka, India</div><div className="mt-1">State/UT Code: 29</div></div></div>
      <div className="mt-4 grid grid-cols-2 gap-6"><div><div><b>Payment:</b> {sale.payment} ({sale.status})</div><div><b>Place of supply:</b> Karnataka</div></div>
        <div className="text-right"><div><b>Order Number:</b> {sale.id}</div><div><b>Order Date:</b> {sale.date}</div><div><b>Invoice Number:</b> {sale.id}</div><div><b>Invoice Date:</b> {sale.date}</div></div></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full border-collapse whitespace-nowrap"><thead><tr>{["Sl. No", "Description", "Unit Price", "Qty", "Net Amount", "Tax Rate", "Tax Type", "Tax Amount", "Total Amount"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>{sale.lines.map((l, i) => { const c = calc(l); return (<tr key={l.sku}><td className={td}>{i + 1}</td><td className={`${td} whitespace-normal`}>{l.name}<div className="text-[10px] text-black/60">HSN: {l.hsn}</div></td><td className={td}>{inr(l.rate)}</td><td className={td}>{l.qty}</td><td className={td}>{inr(c.base)}</td><td className={td}>{l.gst}%</td><td className={td}>{l.gst ? "CGST + SGST" : "Exempt"}</td><td className={td}>{inr(c.tax)}</td><td className={td}>{inr(c.amount)}</td></tr>); })}
          <tr className="font-semibold"><td className={td} colSpan={4}>TOTAL</td><td className={td}>{inr(t.sub)}</td><td className={td} colSpan={2} /><td className={td}>{inr(t.tax)}</td><td className={td}>{inr(t.total)}</td></tr></tbody></table></div>
      <div className="mt-3 border border-black/25 p-2"><b>Amount in Words:</b> {inWords(t.total)}</div>
      <div className="mt-6 flex items-end justify-between"><div className="max-w-[60%] text-[11px] text-black/60">Whether tax is payable under reverse charge: No. This is a computer-generated document. Seller details shown are sample data.</div>
        <div className="text-right"><div className="font-semibold">For {SELLER.name}</div><div className="mt-10 border-t border-black pt-1">Authorized Signatory</div></div></div>
    </div></div>);
}
