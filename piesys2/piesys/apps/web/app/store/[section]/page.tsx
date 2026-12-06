import { notFound } from "next/navigation";
import { ModuleView } from "@/components/module-view";
import { MODULES } from "@/lib/modules";
export default async function Section({ params }: { params: Promise<{ section: string }> }) {
  const slug = (await params).section; const m = MODULES[slug]; if (!m) notFound();
  return <ModuleView m={m} slug={slug} />;
}
