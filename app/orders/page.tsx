'use client'

import { useRouter } from 'next/navigation'
import { getOrders } from '@/app/lib/orders'
import { getTenantId } from '@/app/lib/auth'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Package, Search, ShoppingCart, ExternalLink } from 'lucide-react'

const statusVariant: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'secondary',
  paid: 'default',
  processing: 'default',
  shipped: 'default',
  delivered: 'default',
  cancelled: 'destructive',
}

export default function OrdersPage() {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => { setMounted(true) }, [])

  const tenantId = getTenantId()
  const orders = mounted ? getOrders(tenantId!) : []
  const filtered = orders.filter(o =>
    !search || o.id.toLowerCase().includes(search.toLowerCase()) || o.note?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="flex flex-1 justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl animate-fade-in-up">
        <Card className="border-border/60 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl">Orders</CardTitle>
                <CardDescription>{orders.length} total orders</CardDescription>
              </div>
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
                <Package className="size-5 text-primary" />
              </div>
            </div>
            <div className="relative mt-4">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search orders by ID or note..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
          </CardHeader>

          <CardContent>
            {filtered.length === 0 ? (
              <div className="py-12 text-center animate-fade-in">
                <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-muted">
                  <Package className="size-7 text-muted-foreground" />
                </div>
                <p className="font-medium">{search ? 'No matching orders' : 'No orders yet'}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {search ? 'Try a different search term' : 'Create your first order to get started'}
                </p>
                <Button onClick={() => router.push('/checkout')} className="mt-6 gap-2">
                  <ShoppingCart className="size-4" /> Create Order
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((order, i) => (
                  <div
                    key={order.id}
                    className="animate-fade-in-up"
                    style={{ animationDelay: `${i * 40}ms` }}
                  >
                    <button
                      onClick={() => router.push(`/order/${order.id}`)}
                      className="group flex w-full items-center gap-4 rounded-xl border border-border/50 p-4 text-left transition-all hover:border-primary/30 hover:bg-primary/[0.02] hover:shadow-sm"
                    >
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
                        <Package className="size-5 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs text-muted-foreground">{order.id}</p>
                        <p className="mt-0.5 font-semibold">฿{order.total.toLocaleString()}</p>
                        {order.note && (
                          <p className="truncate text-xs text-muted-foreground">{order.note}</p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <Badge variant={statusVariant[order.status] || 'outline'}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </Badge>
                        <p className="mt-1 text-[10px] text-muted-foreground">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <ExternalLink className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
