import { NextResponse, type NextRequest } from "next/server";

function hasAuthSession(request: NextRequest) {
  return Boolean(
    request.cookies.get("authjs.session-token")?.value ||
      request.cookies.get("__Secure-authjs.session-token")?.value
  );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthenticated = hasAuthSession(request);
  const isAuthPage = pathname === "/login" || pathname === "/register";

  if (!isAuthenticated && !isAuthPage) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isAuthenticated && isAuthPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-gela-pathname', pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    "/",
    "/courses/:path*",
    "/lessons/:path*",
    "/quizzes/:path*",
    "/assignments/:path*",
    "/gradebook/:path*",
    "/calendar/:path*",
    "/messages/:path*",
    "/parent/:path*",
    "/profile/:path*",
    "/login",
    "/register",
  ],
};
