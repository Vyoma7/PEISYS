"use client";
import { useState } from "react";
import { UploadCloud } from "lucide-react";
type Doc = { name: string; type: string; conf: number; state: "Processing" | "Matched" | "Needs review"; note: string };
const SEED: Doc[] = [
  { name: "hindustan-foods-inv-8841.pdf", type: "Supplier invoice", conf: 98, state: "Matched", note: "Matches PO-2085 within 0.4%" },
  { name: "challan-sri-lakshmi.jpg", type: "Delivery challan", conf: 81, state: "Needs review", note: "Quantity differs from PO-2086 on 2 lines" }];
const tone = { Processing: "text-warn bg-warn/10", Matched: "text-jade bg-jade/10", "Needs review": "text-danger bg-danger/10" };
export function DocIntake() {
  const [docs, setDocs] = useState<Doc[]>(SEED);
  function take(files: FileList | null) {
    Array.from(files ?? []).forEach((f) => {
      const type = /inv/i.test(f.name) ? "Supplier invoice" : /challan|dc/i.test(f.name) ? "Delivery challan" : /po/i.test(f.name) ? "Purchase order" : "Unclassified";
      setDocs((d) => [{ name: f.name, type, conf: 0, state: "Processing", note: "Reading document…" }, ...d]);
      setTimeout(() => setDocs((d) => d.map((x) => x.name === f.name && x.state === "Processing" ? (type === "Unclassified" ? { ...x, conf: 52, state: "Needs review", note: "Couldn't identify the document type" } : { ...x, conf: 94, state: "Matched", note: "Extracted and matched (simulated)" }) : x)), 1500);
    });
  }
  return (<div className="space-y-4">
    <div><h1 className="text-[26px] font-semibold">Documents</h1><p className="text-muted">Upload an invoice, challan or PO. The system reads it, matches it, and asks you only about exceptions.</p></div>
    <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); take(e.dataTransfer.files); }}
      className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-line bg-surface p-6 text-center sm:p-10 transition-colors duration-150 hover:border-orchid">
      <UploadCloud className="size-6 text-orchid" /><span className="font-medium">Drop files here or click to upload</span><span className="text-xs text-muted">PDF, JPG or PNG. Processing is simulated until the document service is built.</span>
      <input type="file" multiple accept=".pdf,image/*" className="sr-only" onChange={(e) => take(e.target.files)} /></label>
    <div className="divide-y divide-line rounded-lg border border-line bg-surface">
      {docs.map((d, i) => (<div key={d.name + i} className="flex items-center gap-4 p-3"><div className="min-w-0 flex-1"><div className="truncate font-medium">{d.name}</div><div className="text-xs text-muted">{d.type} · {d.note}</div></div>
        <span className="num hidden text-xs text-muted sm:inline">{d.conf ? d.conf + "% confident" : ""}</span><span className={`rounded-full px-2 py-0.5 text-xs ${tone[d.state]}`}>{d.state}</span></div>))}</div>
  </div>);
}
