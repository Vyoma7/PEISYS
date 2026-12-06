import { redirect } from "next/navigation";
import Link from "next/link";
import { Search, LayoutDashboard, Package, Receipt, CheckSquare, FileUp } from "lucide-react";
import { canAccess, getSession } from "@/lib/session";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logout } from "@/components/logout";
import { Sidebar, MobileMenu } from "@/components/sidebar";
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession(); if (!s) redirect("/login"); if (!canAccess(s, "store")) redirect("/apps");
  return (
    <div className="flex min-h-dvh">
      <Sidebar name={s.name} />
      <div className="min-w-0 flex-1">
        <header className="no-print flex h-14 items-center gap-2 border-b border-line bg-surface px-3 sm:px-6">
          <MobileMenu />
          <div className="relative min-w-0 max-w-sm flex-1"><Search className="absolute left-2.5 top-2.5 size-4 text-muted" /><input className="input pl-8" placeholder="Search products, orders, suppliers" aria-label="Search" /></div>
          <div className="ml-auto flex items-center gap-1"><ThemeToggle /><Logout /></div>
        </header>
        <main className="mx-auto w-full max-w-[1600px] p-4 pb-24 sm:p-6 md:pb-6">{children}</main>
        <nav aria-label="Primary" className="no-print fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-line bg-surface pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
          {[["Home", "", LayoutDashboard], ["Stock", "/inventory", Package], ["Sales", "/sales", Receipt], ["Approvals", "/approvals", CheckSquare], ["Docs", "/documents", FileUp]].map(([l, h, I]: any) => (
            <Link key={l} href={`/store${h}`} className="flex flex-col items-center gap-0.5 px-2 text-xs text-muted"><I className="size-5" />{l}</Link>))}
        </nav>
      </div>
    </div>);
}
