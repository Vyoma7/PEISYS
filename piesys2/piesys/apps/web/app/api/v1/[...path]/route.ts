import { NextRequest, NextResponse } from "next/server";
import { API } from "@/lib/session";
async function proxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  try {
    const r = await fetch(`${API}/v1/${path.map(encodeURIComponent).join("/")}${req.nextUrl.search}`, {
      method: req.method, cache: "no-store",
      headers: { "Content-Type": "application/json", cookie: req.headers.get("cookie") ?? "", "X-Forwarded-For": req.headers.get("x-forwarded-for") ?? "" },
      body: req.method === "GET" ? undefined : await req.text() });
    const body = await r.text();
    if (r.status === 404 && !body.trim().startsWith("{")) // chi's plain "404 page not found": the API build is older than this app
      return NextResponse.json({ error: "The API is running an older version without this endpoint. Rebuild it: docker compose up --build" }, { status: 503 });
    return new NextResponse(body, { status: r.status, headers: { "Content-Type": "application/json" } });
  } catch { return NextResponse.json({ error: "Can't reach the API. Is it running on " + API + "?" }, { status: 502 }); }
}
export { proxy as GET, proxy as POST, proxy as PUT };
