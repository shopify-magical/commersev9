export type OrderStatus = 'PENDING' | 'PAID' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'

export interface OrderItem {
  id: string
  name: string
  price: number
  qty: number
}

export interface Order {
  id: string
  items: OrderItem[]
  total: number
  currency: string
  paymentMethod: string
  status: OrderStatus
  note: string
  createdAt: string
  paidAt?: string
}

const STORAGE_KEY = 'marketplace_orders'
const ID_KEY = 'marketplace_order_counter'

function tenantKey(tenantId: string, key: string): string {
  return `${key}_${tenantId}`
}

function incrementCounter(tenantId: string): number {
  if (typeof window === 'undefined') return 1
  const key = tenantKey(tenantId, ID_KEY)
  const raw = localStorage.getItem(key) || '0'
  const n = parseInt(raw, 10) + 1
  localStorage.setItem(key, String(n))
  return n
}

export function getOrders(tenantId: string): Order[] {
  if (typeof window === 'undefined') return []
  const key = tenantKey(tenantId, STORAGE_KEY)
  const raw = localStorage.getItem(key)
  return raw ? JSON.parse(raw) : []
}

export function saveOrders(tenantId: string, orders: Order[]) {
  const key = tenantKey(tenantId, STORAGE_KEY)
  localStorage.setItem(key, JSON.stringify(orders))
}

export async function createOrder(params: {
  total: number
  currency: string
  paymentMethod: string
  note: string
  items: { id: string; name: string; price: number; qty: number }[]
  tenantId: string
}): Promise<Order> {
  const counter = incrementCounter(params.tenantId)
  const id = `ORD-${Date.now().toString(36).toUpperCase()}-${counter}`

  const order: Order = {
    id,
    items: params.items || [],
    total: params.total,
    currency: params.currency,
    paymentMethod: params.paymentMethod,
    status: 'PENDING',
    note: params.note,
    createdAt: new Date().toISOString(),
  }

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        total: params.total,
        currency: params.currency,
        paymentMethod: params.paymentMethod,
        note: params.note,
        items: params.items,
      }),
    })
    if (res.ok) {
      const data = await res.json()
      if (data.success && data.order) {
        order.id = data.order.id
      }
    }
  } catch {
    // API unavailable — fall through to localStorage
  }

  const orders = getOrders(params.tenantId)
  orders.unshift(order)
  saveOrders(params.tenantId, orders)
  return order
}

export function updateOrderStatus(orderId: string, status: OrderStatus, tenantId: string) {
  const orders = getOrders(tenantId)
  const idx = orders.findIndex(o => o.id === orderId)
  if (idx === -1) return
  orders[idx].status = status
  if (status === 'PAID') orders[idx].paidAt = new Date().toISOString()
  saveOrders(tenantId, orders)
}

export function getOrder(orderId: string, tenantId: string): Order | undefined {
  return getOrders(tenantId).find(o => o.id === orderId)
}