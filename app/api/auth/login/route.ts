import { NextRequest, NextResponse } from 'next/server'
import { authenticateUser } from '@/lib/auth'

const CSRF_SECRET = process.env.CSRF_SECRET || 'csrf-dev-secret-change-in-production'

export async function POST(request: NextRequest) {
  try {
    // CSRF token validation for state-changing operations
    const csrfToken = request.headers.get('x-csrf-token')
    const cookieCsrf = request.cookies.get('csrf_token')?.value
    if (process.env.NODE_ENV === 'production' && csrfToken !== cookieCsrf) {
      return NextResponse.json({ error: 'Invalid CSRF token', code: 'CSRF_ERROR' }, { status: 403 })
    }

    const { email, password, remember_me } = await request.json()

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required', code: 'VALIDATION_ERROR' }, { status: 400 })
    }

    const result = await authenticateUser(email, password)
    if ('error' in result) {
      return NextResponse.json({ error: result.error, code: 'AUTH_FAILED' }, { status: 401 })
    }

    const { user, token } = result
    const maxAge = remember_me ? 30 * 24 * 60 * 60 : 7 * 24 * 60 * 60

    const response = NextResponse.json({ success: true, token, user })

    // Secure auth cookies
    response.cookies.set('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge,
      priority: 'high',
    })
    response.cookies.set('token', token, {
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge,
    })
    response.cookies.set('auth_status', 'authenticated', {
      httpOnly: false,
      sameSite: 'strict',
      path: '/',
      maxAge,
    })
    if (user.tenantId) {
      response.cookies.set('tenant_slug', user.tenantId, { httpOnly: false, path: '/', maxAge })
    }

    // Set security headers
    response.headers.set('X-Content-Type-Options', 'nosniff')
    response.headers.set('X-Frame-Options', 'DENY')
    response.headers.set('X-XSS-Protection', '1; mode=block')
    response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')

    return response
  } catch {
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get('auth_token')?.value
    if (!token) {
      return NextResponse.json({ authenticated: false, session: null })
    }

    const { verifyToken } = await import('@/lib/auth')
    const payload = await verifyToken(token)
    if (!payload) {
      return NextResponse.json({ authenticated: false, session: null })
    }

    const response = NextResponse.json({ authenticated: true, session: payload })
    response.headers.set('X-Content-Type-Options', 'nosniff')
    response.headers.set('X-Frame-Options', 'DENY')
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
    return response
  } catch {
    return NextResponse.json({ authenticated: false, session: null })
  }
}
