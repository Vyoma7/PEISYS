import { NextResponse } from "next/server";
import { API } from "@/lib/session";
export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const body = await req.json().catch(() => ({}));
  if (action === "forgot") return NextResponse.json({ message: "If that email exists, a reset link is on its way." }); // needs mail service
  if (!["login", "logout", "signup"].includes(action)) return NextResponse.json({ error: "Unknown action" }, { status: 404 });
  try {
    const r = await fetch(`${API}/v1/auth/${action}`, { method: "POST", headers: { "Content-Type": "application/json", cookie: req.headers.get("cookie") ?? "", "X-Forwarded-For": req.headers.get("x-forwarded-for") ?? "" }, body: JSON.stringify(body) });
    const out = NextResponse.json(await r.json().catch(() => ({})), { status: r.status });
    r.headers.getSetCookie().forEach((c) => out.headers.append("set-cookie", c));
    return out;
  } catch { return NextResponse.json({ error: "Can't reach the server. Try again shortly." }, { status: 502 }); }
}
