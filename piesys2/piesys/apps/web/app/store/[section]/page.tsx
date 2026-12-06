import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { DataTable } from "@/components/data-table";
import { MODULES } from "@/lib/modules";
export default async function Section({ params }: { params: Promise<{ section: string }> }) {
  const m = MODULES[(await params).section]; if (!m) notFound();
  return (<div className="space-y-4">
    <div className="flex items-end justify-between gap-4"><div><h1 className="text-[26px] font-semibold">{m.title}</h1><p className="text-muted">{m.desc}</p></div>
      <button className="btn"><Plus className="size-4" />{m.action}</button></div>
    <DataTable cols={m.cols} rows={m.rows} />
  </div>);
}
