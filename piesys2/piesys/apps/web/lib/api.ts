export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`/api/v1${path}`, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status, j.error ?? (r.status === 404 ? "API route not found. Check app/api/v1/[...path]/route.ts exists, then restart pnpm dev." : "Something went wrong."));
  return j as T;
}
export const inrP = (p: number) => "₹" + (p / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const toPaise = (s: string): number | null => { const [a, b = ""] = s.trim().split("."); return /^\d+$/.test(a) && /^\d{0,2}$/.test(b) ? Number(a) * 100 + Number(b.padEnd(2, "0")) : null; };
