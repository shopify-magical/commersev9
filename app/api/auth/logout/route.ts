import { NextRequest, NextResponse } from 'next/server'

export async function POST(_request: NextRequest) {
  const response = NextResponse.json({ message: 'Logged out successfully' })
  ;['auth_token', 'auth_status', 'token', 'tenant_slug'].forEach((name) => {
    response.cookies.set(name, '', {
      httpOnly: name === 'auth_token',
      sameSite: 'strict',
      maxAge: 0,
      path: '/',
    })
  })
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  return response
}
