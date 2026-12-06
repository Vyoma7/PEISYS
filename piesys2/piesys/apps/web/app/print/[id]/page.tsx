import { redirect } from "next/navigation";
import { PrintDoc } from "@/components/print-doc";
import { getSession } from "@/lib/session";
export default async function PrintPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string; print?: string }> }) {
  if (!(await getSession())) redirect("/login");
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  return <PrintDoc id={decodeURIComponent(id)} type={sp.t === "invoice" ? "invoice" : "receipt"} auto={sp.print === "1"} />;
}
