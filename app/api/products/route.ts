import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';
const JWT_SECRET = process.env.JWT_SECRET
  ? new TextEncoder().encode(process.env.JWT_SECRET)
  : null;

// Cache header passthrough: keep Worker's s-maxage/SWR intact so the
// Cloudflare edge + CDN can serve cached product listings without
// hitting Next.js compute every time.
const PASSTHROUGH_HEADERS = ['cache-control', 'cdn-cache-control', 'etag', 'last-modified'];

function copyCacheHeaders(from: Response, to: NextResponse) {
  for (const h of PASSTHROUGH_HEADERS) {
    const v = from.headers.get(h);
    if (v) to.headers.set(h, v);
  }
}

function assertGateway() {
  if (!API_BASE) {
    throw new Error('NEXT_PUBLIC_API_URL not configured — products proxy requires Worker gateway');
  }
}

export async function GET(request: NextRequest) {
  try {
    assertGateway();
    const { searchParams } = new URL(request.url);
    const qs = searchParams.toString();
    const target = `${API_BASE}/api/products${qs ? `?${qs}` : ''}`;

    const res = await fetch(target, {
      headers: { 'Content-Type': 'application/json' },
      // Honor edge cache; SWR client handles revalidation.
      next: { revalidate: 60 },
    });
    const data = await res.json();
    const out = NextResponse.json(data, { status: res.status });
    copyCacheHeaders(res, out);
    return out;
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to fetch products';
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}

export async function POST(request: NextRequest) {
   try {
     assertGateway();
     if (!JWT_SECRET) {
       return NextResponse.json({ error: 'JWT_SECRET not configured' }, { status: 500 });
     }
     const token = request.cookies.get('auth_token')?.value || request.cookies.get('token')?.value;
     if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Decode user from token for role check (defense-in-depth; Worker should also enforce).
    let user: Record<string, unknown> = {};
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      user = payload as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: 'Invalid token' }, { status: 403 });
    }
    if (user.role !== 'VENDOR' && user.role !== 'SUPER_ADMIN') {
      return NextResponse.json({ error: 'Only vendors can create products' }, { status: 403 });
    }

    const tenantId = user.tenantId as string | undefined;

    const body = await request.json();
    if (!body?.name || body.price === undefined) {
      return NextResponse.json({ error: 'Name and price are required' }, { status: 400 });
    }

    const res = await fetch(`${API_BASE}/api/products`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(tenantId ? { 'x-tenant-id': tenantId } : {}),
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to create product';
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
