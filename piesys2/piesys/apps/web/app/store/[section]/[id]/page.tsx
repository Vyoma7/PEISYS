import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "@/components/print-button";
import { MODULES } from "@/lib/modules";
export default async function Detail({ params }: { params: Promise<{ section: string; id: string }> }) {
  const { section, id } = await params; const m = MODULES[section]; const key = decodeURIComponent(id);
  const row = m?.rows.find((r) => String(r[0]) === key); if (!m || !row) notFound();
  const lab = (c: string) => (/[#₹!]$/.test(c) ? c.slice(0, -1) : c);
  const val = (c: string, v: string | number) => (c.endsWith("₹") ? "₹" + Number(v).toLocaleString("en-IN") : String(v));
  return (<div className="space-y-5">
    <Link href={`/store/${section}`} className="no-print inline-flex items-center gap-1 text-muted hover:text-ink"><ArrowLeft className="size-4" />{m.title}</Link>
    <div className="flex items-center justify-between"><h1 className="text-[26px] font-semibold">{key}</h1>{section === "purchase-orders" && <PrintButton />}</div>
    <dl className="grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
      {m.cols.map((c, i) => (<div key={c} className="bg-surface p-4"><dt className="text-xs text-muted">{lab(c)}</dt><dd className="num mt-1 break-words font-medium">{val(c, row[i])}</dd></div>))}</dl>
    <section className="rounded-lg border border-line bg-surface p-4"><h2 className="mb-2 text-sm font-medium">Activity</h2>
      <ul className="space-y-2 text-muted">{["Created by Meena Pillai · 02 Dec 2026", "Reviewed by Rahul Rao · 04 Dec 2026", "Last updated by system · 06 Dec 2026"].map((a) => <li key={a}>{a}</li>)}</ul>
      <p className="mt-3 text-xs text-muted">Sample history. Real audit events arrive with the backend.</p></section>
  </div>);
}
