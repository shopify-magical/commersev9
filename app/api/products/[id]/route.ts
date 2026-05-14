import { NextRequest, NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';
const JWT_SECRET = process.env.JWT_SECRET
  ? new TextEncoder().encode(process.env.JWT_SECRET)
  : null;

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!JWT_SECRET) {
    return NextResponse.json({ error: 'JWT_SECRET not configured' }, { status: 500 });
  }

  const token = request.cookies.get('auth_token')?.value || request.cookies.get('token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let user: Record<string, unknown> = {};
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    user = payload as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid token' }, { status: 403 });
  }

  if (user.role !== 'VENDOR' && user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Only vendors and admins can update products' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const tenantId = user.tenantId as string | undefined;

    if (!API_BASE) {
      return NextResponse.json({ error: 'API_BASE not configured' }, { status: 503 });
    }

    const res = await fetch(`${API_BASE}/api/products/${id}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(tenantId ? { 'x-tenant-id': tenantId } : {}),
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: 'Failed to update product' }, { status: 502 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!JWT_SECRET) {
    return NextResponse.json({ error: 'JWT_SECRET not configured' }, { status: 500 });
  }

  const token = request.cookies.get('auth_token')?.value || request.cookies.get('token')?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let user: Record<string, unknown> = {};
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    user = payload as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid token' }, { status: 403 });
  }

  if (user.role !== 'VENDOR' && user.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Only vendors and admins can delete products' }, { status: 403 });
  }

  try {
    const tenantId = user.tenantId as string | undefined;

    if (!API_BASE) {
      return NextResponse.json({ error: 'API_BASE not configured' }, { status: 503 });
    }

    const res = await fetch(`${API_BASE}/api/products/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...(tenantId ? { 'x-tenant-id': tenantId } : {}),
      },
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 502 });
  }
}
