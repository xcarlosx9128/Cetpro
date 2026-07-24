import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

import { pathForRole, type RoleName } from "@/lib/routes";

const protectedPrefixes: Record<string, RoleName[]> = {
  "/admin": ["ADMINISTRADOR"],
  "/director": ["DIRECTOR"],
  "/docente": ["DOCENTE"],
  "/ugel": ["ESPECIALISTA_UGEL"],
  "/drel": ["ESPECIALISTA_DREL"]
};

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const role = req.nextauth.token?.rol as RoleName | undefined;

    if (pathname === "/login" && role) {
      return NextResponse.redirect(new URL(pathForRole(role), req.url));
    }

    if (pathname === "/" && role) {
      return NextResponse.redirect(new URL(pathForRole(role), req.url));
    }

    for (const [prefix, roles] of Object.entries(protectedPrefixes)) {
      if (pathname.startsWith(prefix) && (!role || !roles.includes(role))) {
        return NextResponse.redirect(new URL(pathForRole(role), req.url));
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized({ token, req }) {
        const { pathname } = req.nextUrl;
        if (
          pathname === "/" ||
          pathname.startsWith("/login") ||
          pathname.startsWith("/buscar") ||
          pathname.startsWith("/verificar") ||
          pathname.startsWith("/api/auth")
        ) {
          return true;
        }
        if (Object.keys(protectedPrefixes).some((prefix) => pathname.startsWith(prefix))) {
          return Boolean(token);
        }
        return true;
      }
    }
  }
);

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"]
};
