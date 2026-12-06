const KPIS = [["Inventory value", "₹1,84,62,310"], ["Products", "2,418"], ["Low stock", "37"], ["Out of stock", "9"], ["Pending POs", "14"], ["Today's sales", "₹3,42,980"]];
const LOW = [["Amul Butter 500g", "AMU-BTR-500", 24, 60], ["Tata Salt 1kg", "TAT-SLT-1K", 41, 120], ["Surf Excel 2kg", "SRF-EXL-2K", 8, 30], ["Aashirvaad Atta 10kg", "AAS-ATA-10", 15, 40]];
import { DashCharts } from "@/components/dash-charts";
export default function Dashboard() {
  return (<div className="space-y-6">
    <div><h1 className="text-[26px] font-semibold">Dashboard</h1><p className="text-muted">PIESYS Retail Pvt Ltd · All branches</p></div>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">{KPIS.map(([l, v]) => (
      <div key={l} className="min-w-0 rounded-lg border border-line bg-surface p-3 sm:p-4"><div className="truncate text-muted">{l}</div><div className="num mt-1 truncate text-xl font-semibold sm:text-2xl">{v}</div></div>))}</div>
    <DashCharts />
    <section className="rounded-lg border border-line bg-surface"><h2 className="border-b border-line p-4 text-sm font-medium">Low-stock alerts</h2>
      <div className="overflow-x-auto"><table className="w-full whitespace-nowrap"><thead className="text-left text-xs text-muted"><tr><th className="p-3">Product</th><th>SKU</th><th className="text-right">Available</th><th className="pr-4 text-right">Reorder level</th></tr></thead>
        <tbody>{LOW.map(([n, s, a, r]) => (<tr key={s} className="border-t border-line hover:bg-line/30"><td className="p-3">{n}</td><td className="text-muted">{s}</td><td className="num text-right text-danger">{a}</td><td className="num pr-4 text-right">{r}</td></tr>))}</tbody></table></div></section>
  </div>);
}
