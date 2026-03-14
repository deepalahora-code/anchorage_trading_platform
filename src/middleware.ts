import { NextResponse, type NextRequest } from "next/server";
import { refreshSession } from "@/lib/supabase/middleware";
import { getUserContext, type SupabaseUserContextClient } from "@/lib/utils/get-user-context";

const PUBLIC_EXACT = new Set(["/login", "/signup", "/onboarding"]);

function isPublicRoute(pathname: string) {
  if (PUBLIC_EXACT.has(pathname)) return true;
  if (pathname.startsWith("/api/auth/")) return true;
  if (pathname.startsWith("/api/webhooks/")) return true;
  return false;
}

function withSessionCookies(target: NextResponse, source: NextResponse) {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
  return target;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const { supabase, response } = await refreshSession(request);

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return withSessionCookies(NextResponse.redirect(loginUrl), response);
  }

  const userContext = await getUserContext(supabase as unknown as SupabaseUserContextClient);

  if (!userContext?.institution?.id) {
    return withSessionCookies(NextResponse.redirect(new URL("/onboarding", request.url)), response);
  }

  const kycStatus = userContext.institution.kyc_status;
  const role = userContext.userRecord.role;

  if (pathname.startsWith("/app/settings/audit") && role !== "admin") {
    return withSessionCookies(NextResponse.redirect(new URL("/app/dashboard", request.url)), response);
  }

  if (pathname.startsWith("/app/trading") && kycStatus !== "approved") {
    const complianceUrl = new URL("/app/compliance", request.url);
    complianceUrl.searchParams.set("reason", "kyc_pending");
    return withSessionCookies(NextResponse.redirect(complianceUrl), response);
  }

  if (pathname.startsWith("/app/") && kycStatus === "pending") {
    const allowedPendingRoutes = pathname === "/app/compliance" || pathname.startsWith("/app/settings");

    if (!allowedPendingRoutes) {
      const complianceUrl = new URL("/app/compliance", request.url);
      complianceUrl.searchParams.set("reason", "kyc_pending");
      return withSessionCookies(NextResponse.redirect(complianceUrl), response);
    }
  }

  if (pathname.startsWith("/app/") && kycStatus === "rejected" && pathname !== "/app/compliance") {
    const complianceUrl = new URL("/app/compliance", request.url);
    complianceUrl.searchParams.set("reason", "kyc_rejected");
    return withSessionCookies(NextResponse.redirect(complianceUrl), response);
  }

  const { data: factorsData } = await supabase.auth.mfa.listFactors();
  const hasTotpEnrolled = (factorsData?.all ?? []).some((factor) => factor.factor_type === "totp");

  if (!hasTotpEnrolled && pathname !== "/setup-mfa") {
    return withSessionCookies(NextResponse.redirect(new URL("/setup-mfa", request.url)), response);
  }

  return withSessionCookies(NextResponse.next(), response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]
};
