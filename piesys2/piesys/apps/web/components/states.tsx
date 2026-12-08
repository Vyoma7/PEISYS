import { ApiError } from "@/lib/api";
export const Skeleton = ({ rows = 6 }: { rows?: number }) => (<div className="divide-y divide-line" aria-busy="true">{Array.from({ length: rows }).map((_, i) => <div key={i} className="h-11 animate-pulse bg-line/20" />)}</div>);
export const Empty = ({ title, hint, children }: { title: string; hint?: string; children?: React.ReactNode }) => (<div className="p-10 text-center"><div className="font-medium">{title}</div>{hint && <p className="mt-1 text-muted">{hint}</p>}<div className="mt-3">{children}</div></div>);
export const Failed = ({ e, retry }: { e: ApiError; retry: () => void }) => (<div className="p-10 text-center" role="alert"><div className="font-medium">{e.status === 403 ? "You don't have access to this." : "Couldn't load this."}</div><p className="mt-1 text-muted">{e.message}</p>{e.status !== 403 && <button onClick={retry} className="mt-3 rounded-md border border-line px-3 py-1.5 hover:bg-line/40">Try again</button>}</div>);
export function Pager({ page, size, total, set }: { page: number; size: number; total: number; set: (n: number) => void }) {
  const from = total ? (page - 1) * size + 1 : 0, to = Math.min(page * size, total);
  return (<div className="flex items-center justify-between p-3 text-xs text-muted"><span className="num">{from}–{to} of {total}</span>
    <div className="flex gap-2"><button disabled={page <= 1} onClick={() => set(page - 1)} className="rounded-md border border-line px-3 py-1 hover:bg-line/40 disabled:opacity-40">Previous</button><button disabled={to >= total} onClick={() => set(page + 1)} className="rounded-md border border-line px-3 py-1 hover:bg-line/40 disabled:opacity-40">Next</button></div></div>);
}
