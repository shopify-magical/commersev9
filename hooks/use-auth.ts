'use client';

import { useEffect, useState } from 'react';
import { jwtVerify } from 'jose';

const JWT_SECRET = process.env.NEXT_PUBLIC_JWT_SECRET || '';

function getCookieToken(): string | null {
  if (typeof window === 'undefined') return null;
  const cookies = document.cookie.split('; ').reduce<Record<string, string>>((acc, c) => {
    const [key, val] = c.split('=');
    if (key) acc[key] = val || '';
    return acc;
  }, {});
  return cookies['auth_token'] || cookies['token'] || null;
}

async function decodeToken(token: string): Promise<AuthUser | null> {
  try {
    if (!JWT_SECRET) {
      // Fallback: legacy unsigned base64 tokens (for backward compat during migration)
      const base64 = token.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/');
      if (!base64) return null;
      const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
      return JSON.parse(atob(padded));
    }
    const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET));
    return payload as unknown as AuthUser;
  } catch {
    return null;
  }
}

export interface AuthUser {
  userId: string;
  email?: string;
  role: string;
  country: string;
  tenantSlug?: string;
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true) }, []);

  useEffect(() => {
    if (!mounted) return;
    async function loadUser() {
      const t = getCookieToken();
      if (t) {
        const u = await decodeToken(t);
        if (u) { setUser(u); setToken(t); }
      }
      setLoading(false);
    }
    loadUser();
  }, [mounted]);

  return {
    user: mounted ? user : null,
    token: mounted ? token : null,
    loading: loading || !mounted,
    isAuthenticated: mounted ? !!token : false,
  };
}

export function getAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return { 'Content-Type': 'application/json' };
  const token = getCookieToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export { getCookieToken, decodeToken };
