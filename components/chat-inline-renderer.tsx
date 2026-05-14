'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ShoppingCart, Package, ShieldAlert, TrendingUp, ArrowRight, CheckCircle, XCircle, Clock } from 'lucide-react'

interface MetricData {
  label: string
  value: string | number
  trend?: string
  color?: string
}

interface OrderData {
  id: string
  customer?: string
  total: number
  status: string
  currency?: string
  items?: number
}

interface AlertData {
  id: string
  type: string
  message: string
  severity: string
  timestamp: string
}

interface ProductData {
  id: string
  name: string
  price: number
  stock: number
  status: string
}

export function MetricGrid({ metrics, columns = 4 }: { metrics: MetricData[]; columns?: number }) {
  return (
    <div className={`grid gap-3 grid-cols-2 lg:grid-cols-${columns}`}>
      {metrics.map((m) => (
        <div key={m.label} className="animate-fade-in-up">
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{m.label}</p>
              <p className="text-2xl font-bold mt-1">{m.value}</p>
              {m.trend && <p className="text-xs text-muted-foreground mt-1">{m.trend}</p>}
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  )
}

export function OrderTable({ orders }: { orders: OrderData[] }) {
  if (orders.length === 0) return <p className="text-sm text-muted-foreground py-4">No orders found.</p>
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50 text-left">
            <th className="px-3 py-2 font-medium text-xs text-muted-foreground">ID</th>
            <th className="px-3 py-2 font-medium text-xs text-muted-foreground">Customer</th>
            <th className="px-3 py-2 font-medium text-xs text-muted-foreground">Total</th>
            <th className="px-3 py-2 font-medium text-xs text-muted-foreground">Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b last:border-0 hover:bg-muted/30">
              <td className="px-3 py-2 font-mono text-xs">#{o.id.slice(0, 8)}</td>
              <td className="px-3 py-2">{o.customer || '-'}</td>
              <td className="px-3 py-2">{o.currency || 'THB'} {o.total.toLocaleString()}</td>
              <td className="px-3 py-2">
                <StatusBadge status={o.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ProductGrid({ products }: { products: ProductData[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {products.map((p) => (
        <Card key={p.id}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-1">
              <p className="font-medium text-sm">{p.name}</p>
              <Badge variant={p.status === 'active' ? 'secondary' : 'outline'} className="text-[10px]">{p.status}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">{p.id}</p>
            <p className="text-sm font-semibold mt-2">${p.price.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground">Stock: {p.stock}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

export function AlertList({ alerts }: { alerts: AlertData[] }) {
  const severityIcon = (s: string) => {
    switch (s) {
      case 'critical': return <XCircle className="size-3.5 text-destructive" />
      case 'high': return <ShieldAlert className="size-3.5 text-orange-500" />
      case 'medium': return <Clock className="size-3.5 text-yellow-500" />
      default: return <CheckCircle className="size-3.5 text-green-500" />
    }
  }
  return (
    <div className="space-y-2">
      {alerts.map((a) => (
        <div key={a.id} className="flex items-start gap-3 rounded-lg border p-3">
          {severityIcon(a.severity)}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Badge variant={
                a.severity === 'critical' ? 'destructive' :
                a.severity === 'high' ? 'default' :
                a.severity === 'medium' ? 'secondary' : 'outline'
              } className="text-[10px] uppercase">{a.severity}</Badge>
              <span className="text-xs text-muted-foreground">{a.type}</span>
            </div>
            <p className="text-sm mt-1">{a.message}</p>
            <p className="text-xs text-muted-foreground mt-1">{new Date(a.timestamp).toLocaleString()}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline' | 'success'; label: string }> = {
    PENDING: { variant: 'secondary', label: 'Pending' },
    PAID: { variant: 'outline', label: 'Paid' },
    PROCESSING: { variant: 'default', label: 'Processing' },
    SHIPPED: { variant: 'default', label: 'Shipped' },
    DELIVERED: { variant: 'success', label: 'Delivered' },
    CANCELLED: { variant: 'destructive', label: 'Cancelled' },
    active: { variant: 'secondary', label: 'Active' },
    inactive: { variant: 'outline', label: 'Inactive' },
  }
  const m = map[status] || { variant: 'outline' as const, label: status }
  return <Badge variant={m.variant}>{m.label}</Badge>
}

export function ActionChips({ actions, onAction }: { actions: string[]; onAction: (a: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((a) => (
        <Button key={a} variant="outline" size="sm" onClick={() => onAction(a)} className="text-xs gap-1">
          {a} <ArrowRight className="size-3" />
        </Button>
      ))}
    </div>
  )
}

export function parseAgentContent(content: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  const regex = /```(\w+)\n([\s\S]*?)```/g
  let lastIndex = 0
  let match

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<p key={`text-${lastIndex}`} className="text-sm whitespace-pre-wrap">{content.slice(lastIndex, match.index)}</p>)
    }

    const lang = match[1]
    const data = match[2]

    try {
      const parsed = JSON.parse(data)
      if (lang === 'metrics' || lang === 'stats') {
        parts.push(<div key={`block-${match.index}`} className="my-3"><MetricGrid metrics={Array.isArray(parsed) ? parsed : parsed.metrics || []} /></div>)
      } else if (lang === 'orders') {
        parts.push(<div key={`block-${match.index}`} className="my-3"><OrderTable orders={Array.isArray(parsed) ? parsed : parsed.orders || []} /></div>)
      } else if (lang === 'products') {
        parts.push(<div key={`block-${match.index}`} className="my-3"><ProductGrid products={Array.isArray(parsed) ? parsed : parsed.products || []} /></div>)
      } else if (lang === 'alerts') {
        parts.push(<div key={`block-${match.index}`} className="my-3"><AlertList alerts={Array.isArray(parsed) ? parsed : parsed.alerts || []} /></div>)
      } else {
        parts.push(<pre key={`block-${match.index}`} className="my-2 rounded-lg bg-muted p-3 text-xs overflow-x-auto">{data}</pre>)
      }
    } catch {
      parts.push(<pre key={`block-${match.index}`} className="my-2 rounded-lg bg-muted p-3 text-xs overflow-x-auto">{data}</pre>)
    }

    lastIndex = match.index + match[0].length
  }

  if (lastIndex < content.length) {
    parts.push(<p key={`text-${lastIndex}`} className="text-sm whitespace-pre-wrap">{content.slice(lastIndex)}</p>)
  }

  return parts.length > 0 ? parts : [<p key="text-only" className="text-sm whitespace-pre-wrap">{content}</p>]
}
