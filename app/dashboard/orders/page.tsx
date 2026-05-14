'use client'

import { useState, Suspense } from 'react'
import useSWR from 'swr'
import { useAuth, getAuthHeaders } from '@/hooks/use-auth'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useLanguage } from '@/contexts/language-context'
import { Skeleton } from '@/components/ui/skeleton'
import { Package, RefreshCw, Filter } from 'lucide-react'

type OrderStatus = 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled'

const STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

const statusColor: Record<string, 'warning' | 'secondary' | 'default' | 'success' | 'destructive' | 'outline'> = {
  pending: 'warning',
  paid: 'secondary',
  processing: 'default',
  shipped: 'default',
  delivered: 'success',
  cancelled: 'destructive',
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: '⏳ Pending',
  paid: '💳 Paid',
  processing: '⚙️ Processing',
  shipped: '🚚 Shipped',
  delivered: '✅ Delivered',
  cancelled: '❌ Cancelled',
}

const statuses: (OrderStatus | 'ALL')[] = ['ALL', 'pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled']

interface Order {
  id: string
  customerName?: string
  email?: string
  items?: Record<string, unknown>[]
  total: number
  status: OrderStatus
  createdAt: string
  currency?: string
}

const fetcher = async (url: string) => {
  const headers = getAuthHeaders()
  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error('Failed to fetch')
  return res.json()
}

export default function DashboardOrdersPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const { t } = useLanguage()
  const [filter, setFilter] = useState<OrderStatus | 'ALL'>('ALL')
  const [updating, setUpdating] = useState<string | null>(null)

  const { data, error, isLoading, mutate } = useSWR(
    isAuthenticated ? '/api/orders' : null,
    fetcher,
    {
      dedupingInterval: 5000,
      focusThrottleInterval: 30000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
    }
  )

  const orders: Order[] = data?.orders || []

  const updateStatus = async (orderId: string, newStatus: OrderStatus) => {
    setUpdating(orderId)
    try {
      const headers = getAuthHeaders()
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status: newStatus }),
      })
      if (res.ok) mutate()
    } catch (err) {
      console.error('Error updating order:', err)
    } finally {
      setUpdating(null)
    }
  }

  const filtered = filter === 'ALL' ? orders : orders.filter((o) => o.status === filter)

  if (authLoading || isLoading) {
    return (
      <Suspense fallback={null}>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-8 w-24" />
          </div>
          <Card>
            <CardContent className="p-4 space-y-3">
              {[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </CardContent>
          </Card>
        </div>
      </Suspense>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12 text-sm text-destructive">
        Failed to load orders. Please try again.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{t.orders}</h1>
        <div className="flex items-center gap-2">
          <Filter className="size-4 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">Filter by status:</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {statuses.map((s) => (
          <Button
            key={s}
            variant={filter === s ? 'default' : 'outline'}
            size="sm"
            className="gap-1.5"
            onClick={() => setFilter(s)}
          >
            {s === 'ALL' ? 'All Orders' : STATUS_LABELS[s] || s}
            {filter === s && orders.filter(o => s === 'ALL' || o.status === s).length > 0 && (
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                {orders.filter(o => s === 'ALL' || o.status === s).length}
              </Badge>
            )}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader className="border-b border-border/50">
          <CardTitle className="flex items-center gap-2">
            <Package className="size-5" />
            All Orders ({filtered.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-sm text-muted-foreground">
              <Package className="size-8 mb-2 text-muted-foreground/30" />
              <p>No orders found</p>
              {filter !== 'ALL' && (
                <Button variant="link" size="sm" onClick={() => setFilter('ALL')}>Clear filter</Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Items</th>
                    <th className="px-4 py-3 font-medium">Total</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((order) => {
                    const nextStatuses = STATUS_FLOW[order.status] || []
                    return (
                      <tr key={order.id} className="border-b last:border-0 hover:bg-muted/40 transition-colors">
                        <td className="px-4 py-3 font-medium">#{order.id?.slice(0, 8)}</td>
                        <td className="px-4 py-3 text-muted-foreground">{order.customerName || order.email || '-'}</td>
                        <td className="px-4 py-3 text-muted-foreground">{order.items?.length || 0}</td>
                        <td className="px-4 py-3 font-medium">{order.currency || 'THB'} {order.total?.toLocaleString() || 0}</td>
                        <td className="px-4 py-3">
                          <Badge variant={statusColor[order.status] || 'outline'} className="gap-1.5">
                            {STATUS_LABELS[order.status] || order.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                          {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
                        </td>
<td className="px-4 py-3">
                           <div className="flex gap-1">
                             {nextStatuses.map((ns) => (
                               <Button
                                 key={ns}
                                 variant="outline"
                                 size="sm"
                                 disabled={updating === order.id}
                                 onClick={() => updateStatus(order.id, ns)}
                               >
                                 {updating === order.id ? <RefreshCw className="size-3 animate-spin" /> : ns === 'cancelled' ? 'Cancel' : `→ ${ns[0].toUpperCase() + ns.slice(1)}`}
                               </Button>
                             ))}
                           </div>
                         </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
