import { decodeJwt } from 'jose'

// Client-side helper to get tenantId from the auth cookie
export function getTenantId(): string | null {
  try {
    const match = document.cookie.match(/(?:^|;\s*)auth_token=([^;]+)/)
    if (!match) return null
    const payload = decodeJwt(match[1])
    return (payload.tenantId as string) || null
  } catch {
    return null
  }
}