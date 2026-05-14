import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || ''
const JWT_SECRET = process.env.JWT_SECRET
    ? new TextEncoder().encode(process.env.JWT_SECRET)
    : null

const PUBLIC_API_ROUTES = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/reset',
  '/api/auth/forgot-password',
  '/api/health',
  '/api/products',
  '/api/promptpay/generate',
  '/api/promptpay/verify',
  '/api/delivery',
  '/api/ai/chat',
]

const PROTECTED_ROUTES = ['/dashboard', '/orders']

// Security headers applied to all responses
function setSecurityHeaders(response: NextResponse) {
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  return response
}

export async function proxy(request: NextRequest) {
   const { pathname } = request.nextUrl

   if (
     pathname.startsWith('/_next') ||
     pathname.startsWith('/favicon') ||
     pathname.startsWith('/api/health')
   ) {
     return NextResponse.next()
   }

   // Guard: JWT_SECRET must be configured for any request needing auth
   if (!JWT_SECRET && (pathname.startsWith('/api/') || PROTECTED_ROUTES.some(r => pathname === r || pathname.startsWith(r + '/')))) {
     return NextResponse.json(
       { error: 'JWT_SECRET environment variable is not configured', code: 'SERVER_ERROR' },
       { status: 500 }
     )
   }

   const token =
     request.cookies.get('auth_token')?.value ||
     request.cookies.get('token')?.value ||
     request.headers.get('authorization')?.replace('Bearer ', '')

  // For API routes: attach user context if a valid JWT exists (optional for public routes)
  if (pathname.startsWith('/api/')) {
    const isPublic = PUBLIC_API_ROUTES.some(r => pathname === r || pathname.startsWith(r + '/'))

    if (token) {
      try {
        const { payload } = await jwtVerify(token, JWT_SECRET!)
        const requestHeaders = new Headers(request.headers)
        requestHeaders.set('x-user-id', (payload as any).userId || '')
        requestHeaders.set('x-user-role', (payload as any).role || '')
        requestHeaders.set('x-user-country', (payload as any).country || '')
        requestHeaders.set('x-user-tenant-id', (payload as any).tenantId || '')
        requestHeaders.set('x-user-name', (payload as any).name || '')

        const response = NextResponse.next({ request: { headers: requestHeaders } })
        return setSecurityHeaders(response)
      } catch {
        // Invalid token — fall through to auth check below
      }
    }

    if (!isPublic) {
      const response = NextResponse.json({ error: 'Unauthorized', code: 'UNAUTHORIZED' }, { status: 401 })
      return setSecurityHeaders(response)
    }

    return setSecurityHeaders(NextResponse.next())
  }

  // Protected pages
  const needsAuth = PROTECTED_ROUTES.some(r => pathname === r || pathname.startsWith(r + '/'))
  if (needsAuth) {
    if (!token) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('returnUrl', pathname)
      const response = NextResponse.redirect(loginUrl)
      return setSecurityHeaders(response)
    }
    try {
      await jwtVerify(token, JWT_SECRET!)
    } catch {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('returnUrl', pathname)
      const response = NextResponse.redirect(loginUrl)
      return setSecurityHeaders(response)
    }
  }

  // Prevent logged-in users from seeing the login page
  if (pathname === '/login' && token) {
    try {
      await jwtVerify(token, JWT_SECRET!)
      const response = NextResponse.redirect(new URL('/dashboard', request.url))
      return setSecurityHeaders(response)
    } catch { /* token expired — let them log in */ }
  }

  return setSecurityHeaders(NextResponse.next())
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|public/).*)'],
}
