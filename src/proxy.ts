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

  if (!isAuthenticated && pathname !== "/login") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (isAuthenticated && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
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
  ],
};
