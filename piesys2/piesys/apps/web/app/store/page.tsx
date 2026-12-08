import { Dashboard } from "@/components/dashboard";
import { getSession } from "@/lib/session";
export default async function Page() { const s = await getSession(); return <Dashboard name={s?.name.split(" ")[0] ?? ""} org={s?.org ?? ""} />; }
