import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { canAccess, getSession } from "@/lib/session";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logout } from "@/components/logout";
import { Sidebar } from "@/components/sidebar";
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession(); if (!s) redirect("/login"); if (!canAccess(s, "store")) redirect("/apps");
  return (
    <div className="flex min-h-screen">
      <Sidebar name={s.name} />
      <div className="min-w-0 flex-1">
        <header className="flex h-14 items-center gap-3 border-b border-line bg-surface px-6">
          <div className="relative max-w-sm flex-1"><Search className="absolute left-2.5 top-2.5 size-4 text-muted" /><input className="input pl-8" placeholder="Search products, orders, suppliers" aria-label="Search" /></div>
          <div className="ml-auto flex items-center gap-1"><ThemeToggle /><Logout /></div>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>);
}
