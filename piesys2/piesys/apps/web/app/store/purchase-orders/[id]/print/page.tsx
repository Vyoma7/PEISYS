"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, ApiError, inrP } from "@/lib/api";

type PO = { purchase_order: Record<string, any>; supplier: { name: string; billing_address: string; tax_registration_number: string }; items: Record<string, any>[] };

export default function PurchaseOrderPrintPage() {
  const { id } = useParams<{ id: string }>();
  const [record, setRecord] = useState<PO | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { api<PO>(`/purchase-orders/${id}`).then(setRecord).catch(e => setError((e as ApiError).message)); }, [id]);
  useEffect(() => { if (record) { const timer = window.setTimeout(() => window.print(), 300); return () => window.clearTimeout(timer); } }, [record]);
  if (error) return <main className="p-8 text-danger">{error}</main>;
  if (!record) return <main className="p-8 text-muted">Loading purchase order…</main>;
  const { purchase_order: po, supplier, items } = record;
  return <main className="mx-auto max-w-4xl space-y-6 bg-white p-8 text-black print:max-w-none print:p-0">
    <header className="flex justify-between border-b pb-4"><div><h1 className="text-2xl font-bold">Purchase Order</h1><p>{po.po_number}</p></div><button onClick={() => window.print()} className="rounded border px-3 py-2 print:hidden">Print / Save PDF</button></header>
    <section className="grid grid-cols-2 gap-6"><div><h2 className="font-semibold">Supplier</h2><p>{supplier.name}</p><p className="whitespace-pre-line">{supplier.billing_address}</p><p>{supplier.tax_registration_number}</p></div><div className="text-right"><p><b>Date:</b> {String(po.po_date).slice(0, 10)}</p><p><b>Expected delivery:</b> {po.expected_delivery_date ? String(po.expected_delivery_date).slice(0, 10) : "—"}</p><p><b>Status:</b> {po.status}</p><p><b>Department:</b> {po.department || "—"}</p></div></section>
    <table className="w-full border-collapse text-left text-sm"><thead><tr className="border-b">{["Item", "Code", "Qty", "Unit", "Unit price", "Tax", "Total"].map(x => <th key={x} className="py-2 pr-2">{x}</th>)}</tr></thead><tbody>{items.map(item => <tr key={item.id} className="border-b"><td className="py-2 pr-2">{item.product_name}</td><td className="pr-2">{item.product_code}</td><td className="pr-2">{item.ordered_quantity}</td><td className="pr-2">{item.unit}</td><td className="pr-2">{inrP(item.unit_price_paise)}</td><td className="pr-2">{item.tax_rate}%</td><td>{inrP(item.line_total_paise)}</td></tr>)}</tbody></table>
    <section className="ml-auto grid max-w-sm grid-cols-2 gap-2"><span>Subtotal</span><b className="text-right">{inrP(po.subtotal_paise)}</b><span>Taxes</span><b className="text-right">{inrP(po.cgst_paise + po.sgst_paise + po.igst_paise + po.cess_paise)}</b><span>Charges</span><b className="text-right">{inrP(po.freight_paise + po.packaging_paise + po.insurance_paise + po.other_charges_paise)}</b><span className="border-t pt-2 font-bold">Grand total</span><b className="border-t pt-2 text-right">{inrP(po.grand_total_paise)}</b></section>
    {po.remarks && <section><h2 className="font-semibold">Remarks</h2><p>{po.remarks}</p></section>}
  </main>;
}
