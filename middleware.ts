import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import { jwtVerify } from "jose"

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Public paths that do not require authentication
  const publicPaths = new Set([
    "/login",
    "/signup",
    "/owners/login",
    "/suppliers/login",
    "/suppliers/signup",
    "/health",
  ])

  // Allow ALL API routes (server-side rendering may call them)
  if (pathname.startsWith("/api")) {
    return NextResponse.next()
  }

  // Validate session cookie (JWT)
  const token = request.cookies.get("session")?.value
  let isAuthenticated = false
  if (token) {
    try {
      const secret = new TextEncoder().encode(process.env.JWT_SECRET || "dev_secret_change_me")
      await jwtVerify(token, secret)
      isAuthenticated = true
    } catch {
      isAuthenticated = false
    }
  }

  // If the user is authenticated and tries to access login/signup, redirect to home
  if (isAuthenticated && publicPaths.has(pathname)) {
    const url = request.nextUrl.clone()
    url.pathname = "/"
    return NextResponse.redirect(url)
  }

  // If not authenticated and path is protected, redirect to login (preserve next param)
  const isPublic = publicPaths.has(pathname)
  if (!isAuthenticated && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("next", pathname)
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images - .svg, .png, .jpg, .jpeg, .gif, .webp
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
