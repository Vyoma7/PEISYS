import { NextResponse, type NextRequest } from "next/server";
export function middleware(req: NextRequest) {
  const has = req.cookies.has("piesys_session"); const p = req.nextUrl.pathname;
  const priv = p.startsWith("/apps") || p.startsWith("/store") || p.startsWith("/pos") || p.startsWith("/print");
  const pub = ["/login", "/signup", "/forgot-password"].includes(p);
  if (priv && !has) return NextResponse.redirect(new URL("/login", req.url));
  if ((pub || p === "/") && has) return NextResponse.redirect(new URL("/apps", req.url));
  if (p === "/") return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/", "/login", "/signup", "/forgot-password", "/apps/:path*", "/store/:path*", "/pos/:path*", "/print/:path*"] };
