import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";
import { jwtVerify } from "jose";
import {
  PREVIEW_COOKIE_NAME,
  getAdminCookieName,
  resolveTenantFromHost,
} from "./lib/tenant";

const intlMiddleware = createMiddleware(routing);

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "FATAL SECURITY ERROR: JWT_SECRET environment variable must be set in production!"
      );
    }
    return new TextEncoder().encode(
      "ewc_chittagong_dev_jwt_secret_key_secure_2026_xyz"
    );
  }
  return new TextEncoder().encode(secret);
}

function applyPreviewCookie(
  res: NextResponse,
  siteParam: string | null
): NextResponse {
  if (siteParam === "mst") {
    res.cookies.set({
      name: PREVIEW_COOKIE_NAME,
      value: "mst",
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
  } else if (siteParam === "ewc" || siteParam === "exit") {
    res.cookies.delete(PREVIEW_COOKIE_NAME);
  }
  return res;
}

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const siteParam = searchParams.get("site");
  const previewCookie = request.cookies.get(PREVIEW_COOKIE_NAME)?.value;
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    "";

  const { tenantId, isPreviewOverride } = resolveTenantFromHost(
    host,
    previewCookie,
    siteParam
  );
  const adminCookieName = getAdminCookieName(tenantId);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-tenant-id", tenantId);
  requestHeaders.set("x-tenant-preview", isPreviewOverride ? "1" : "0");

  // Forward URL locale segment to RootLayout for accurate <html lang="...">
  const firstSegment = pathname.split("/")[1] || "";
  const activeLocale = (routing.locales as readonly string[]).includes(firstSegment)
    ? firstSegment
    : routing.defaultLocale;
  requestHeaders.set("x-app-locale", activeLocale);

  // Admin Routes (Completely separate from multilingual public routes & tenant-isolated)
  if (pathname.startsWith("/admin")) {
    requestHeaders.set("x-admin-pathname", pathname);

    if (pathname.startsWith("/admin/login")) {
      const sessionCookie = request.cookies.get(adminCookieName)?.value;
      if (sessionCookie) {
        try {
          const { payload } = await jwtVerify(sessionCookie, getJwtSecret());
          const tokenTenant = (payload.tenant as string) || "ewc";
          if (tokenTenant === tenantId) {
            return applyPreviewCookie(
              NextResponse.redirect(new URL("/admin", request.url)),
              siteParam
            );
          }
          const res = NextResponse.next({ request: { headers: requestHeaders } });
          res.cookies.delete(adminCookieName);
          return applyPreviewCookie(res, siteParam);
        } catch {
          const res = NextResponse.next({ request: { headers: requestHeaders } });
          res.cookies.delete(adminCookieName);
          return applyPreviewCookie(res, siteParam);
        }
      }
      return applyPreviewCookie(
        NextResponse.next({ request: { headers: requestHeaders } }),
        siteParam
      );
    }

    const sessionCookie = request.cookies.get(adminCookieName)?.value;

    if (!sessionCookie) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return applyPreviewCookie(NextResponse.redirect(loginUrl), siteParam);
    }

    try {
      const { payload } = await jwtVerify(sessionCookie, getJwtSecret());
      const tokenTenant = (payload.tenant as string) || "ewc";
      if (tokenTenant !== tenantId) {
        throw new Error("Cross-tenant session mismatch");
      }
    } catch {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      const res = NextResponse.redirect(loginUrl);
      res.cookies.delete(adminCookieName);
      return applyPreviewCookie(res, siteParam);
    }

    return applyPreviewCookie(
      NextResponse.next({ request: { headers: requestHeaders } }),
      siteParam
    );
  }

  // Handle locale routing for public pages while passing tenant headers
  const modifiedRequest = new NextRequest(request, {
    headers: requestHeaders,
  });
  const intlRes = intlMiddleware(modifiedRequest);
  return applyPreviewCookie(intlRes, siteParam);
}

export const config = {
  matcher: [
    "/((?!api|_next|_vercel|brand|images|.*\\..*).*)",
  ],
};
