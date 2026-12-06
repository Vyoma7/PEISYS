const ROWS = [
  ["Amul Butter 500g", "AMU-BTR-500", "Dairy", "Bengaluru DC", 24, 4, 60, 255, 280],
  ["Tata Salt 1kg", "TAT-SLT-1K", "Grocery", "Bengaluru DC", 41, 0, 120, 22, 28],
  ["Surf Excel 2kg", "SRF-EXL-2K", "Household", "Hosur Hub", 8, 2, 30, 410, 465],
  ["Aashirvaad Atta 10kg", "AAS-ATA-10", "Grocery", "Bengaluru DC", 310, 20, 40, 395, 445],
] as const;
const status = (q: number, r: number) => q === 0 ? ["Out of stock", "text-danger"] : q <= r ? ["Low", "text-warn"] : ["Healthy", "text-jade"];
const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
export default function Inventory() {
  return (<div className="space-y-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[26px] font-semibold">Inventory</h1><p className="text-muted">Stock by product and warehouse</p></div><button className="btn">Add product</button></div>
    <div className="overflow-x-auto rounded-lg border border-line bg-surface"><table className="w-full whitespace-nowrap">
      <thead className="text-left text-xs text-muted"><tr>{["Product", "SKU", "Category", "Warehouse", "Available", "Reserved", "Reorder", "Cost", "Price", "Status"].map((h, i) => <th key={h} className={`p-3 ${i > 3 && i < 9 ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
      <tbody>{ROWS.map(([n, s, c, w, a, rs, ro, cost, p]) => { const [t, cl] = status(a, ro); return (
        <tr key={s} className="border-t border-line hover:bg-line/30"><td className="p-3 font-medium">{n}</td><td className="text-muted">{s}</td><td>{c}</td><td>{w}</td>
          <td className="num text-right">{a}</td><td className="num text-right">{rs}</td><td className="num text-right">{ro}</td><td className="num text-right">{inr(cost)}</td><td className="num text-right">{inr(p)}</td><td className={`p-3 ${cl}`}>{t}</td></tr>); })}</tbody></table></div>
  </div>);
}
