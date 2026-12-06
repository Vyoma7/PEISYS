"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Printer } from "lucide-react";
import { useSales } from "@/lib/sales-store";
import { Invoice, Receipt } from "./documents";
export function PrintDoc({ id, type, auto }: { id: string; type: "receipt" | "invoice"; auto: boolean }) {
  const sale = useSales().find((s) => s.id === id);
  useEffect(() => { if (auto && sale) { const t = setTimeout(() => print(), 400); return () => clearTimeout(t); } }, [auto, !!sale]);
  const other = type === "receipt" ? "invoice" : "receipt";
  return (<div className="min-h-dvh bg-neutral-200 p-3 text-black">
    <style>{type === "receipt" ? "@page{size:80mm auto;margin:3mm}" : "@page{size:A4;margin:12mm}"}</style>
    <div className="no-print mx-auto mb-3 flex max-w-[794px] flex-wrap items-center gap-2 text-[13px]">
      <button onClick={() => print()} className="inline-flex items-center gap-1 rounded-md bg-neutral-900 px-3 py-1.5 text-white"><Printer className="size-4" />Print</button>
      <Link href={`/print/${encodeURIComponent(id)}?t=${other}`} className="rounded-md border border-neutral-400 px-3 py-1.5">View {other}</Link>
      <span className="text-neutral-600">Live: updates when this sale changes.</span></div>
    {sale ? <div className={type === "receipt" ? "mx-auto max-w-[302px]" : ""}>{type === "receipt" ? <Receipt sale={sale} /> : <Invoice sale={sale} />}</div>
      : <p className="text-center text-neutral-600">{id} isn't in this browser's data.</p>}
  </div>);
}
