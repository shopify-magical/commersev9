import { NextRequest, NextResponse } from 'next/server'
import { registerUser } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const { email, password, name, phone, country, role, businessName, businessType } = await request.json()

    if (!email || !password || !name) {
      return NextResponse.json({ error: 'Email, password, and name are required', code: 'VALIDATION_ERROR' }, { status: 400 })
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters', code: 'VALIDATION_ERROR' }, { status: 400 })
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: 'Invalid email format', code: 'VALIDATION_ERROR' }, { status: 400 })
    }

    const result = await registerUser({ email, password, name, phone, country, role })
    if ('error' in result) {
      return NextResponse.json({ error: result.error, code: 'REGISTRATION_FAILED' }, { status: 409 })
    }

    const { user, token } = result
    const maxAge = 7 * 24 * 60 * 60

    const response = NextResponse.json({ success: true, token, user, vendor: null }, { status: 201 })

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

    // Security headers
    response.headers.set('X-Content-Type-Options', 'nosniff')
    response.headers.set('X-Frame-Options', 'DENY')
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')

    return response
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json({ error: 'Internal server error', code: 'INTERNAL_ERROR' }, { status: 500 })
  }
}
