import { redirect } from "next/navigation";
import { Pos } from "@/components/pos";
import { canAccess, getSession } from "@/lib/session";
export default async function PosPage() { const s = await getSession(); if (!s) redirect("/login"); if (!canAccess(s, "store")) redirect("/apps"); return <Pos />; }
