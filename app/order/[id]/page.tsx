'use client'

import { useParams, useRouter } from 'next/navigation'
import { getOrder } from '@/app/lib/orders'
import { getTenantId } from '@/app/lib/auth'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ArrowLeft, Calendar, Clock, Hash, Banknote, FileText, Package } from 'lucide-react'

const statusConfig: Record<string, { label: string; color: 'default' | 'secondary' | 'destructive' | 'outline'; icon: string }> = {
  pending: { label: 'Pending', color: 'secondary', icon: '⏳' },
  paid: { label: 'Paid', color: 'default', icon: '✅' },
  processing: { label: 'Processing', color: 'default', icon: '🔄' },
  shipped: { label: 'Shipped', color: 'default', icon: '📦' },
  delivered: { label: 'Delivered', color: 'default', icon: '🎉' },
  cancelled: { label: 'Cancelled', color: 'destructive', icon: '❌' },
}

const statusSteps = ['pending', 'paid', 'processing', 'shipped', 'delivered']

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  if (!mounted) return null

  const order = getOrder(id, getTenantId()!)
  const status = statusConfig[order?.status || 'pending']
  const currentIdx = statusSteps.indexOf(order?.status || 'pending')

  if (!order) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="animate-scale-in">
          <Card className="w-full max-w-sm border-destructive/30">
            <CardContent className="pt-6 text-center">
              <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-destructive/10">
                <Package className="size-7 text-destructive" />
              </div>
              <p className="font-medium">Order not found</p>
              <p className="mt-1 text-sm text-muted-foreground">This order may have been deleted or never existed</p>
              <Button variant="outline" onClick={() => router.push('/orders')} className="mt-6">
                <ArrowLeft className="mr-2 size-4" /> View Orders
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 items-start justify-center p-4 pt-12">
      <div className="w-full max-w-lg space-y-5 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => router.push('/orders')}>
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Order Detail</h1>
            <p className="text-xs text-muted-foreground">{order.id}</p>
          </div>
        </div>

        <Card className="overflow-hidden border-border/60 shadow-sm">
          <CardHeader className="border-b border-border/40 bg-muted/20 pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
                  <Package className="size-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">
                    {status.icon} {status.label}
                  </CardTitle>
                  <CardDescription>{order.id}</CardDescription>
                </div>
              </div>
              <Badge variant={status.color} className="text-xs">
                {status.label}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-5 pt-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Banknote className="size-3.5" /> Amount
                </div>
                <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  ฿{order.total.toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Hash className="size-3.5" /> Method
                </div>
                <p className="mt-1 font-medium capitalize">{order.paymentMethod}</p>
              </div>
            </div>

            {order.note && (
              <div className="rounded-lg bg-muted/30 p-3">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <FileText className="size-3.5" /> Note
                </div>
                <p className="mt-1 text-sm">{order.note}</p>
              </div>
            )}

            <Separator />

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Calendar className="size-3.5" /> Timeline
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Created</span>
                  <span>{new Date(order.createdAt).toLocaleString()}</span>
                </div>
                {order.paidAt && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Paid</span>
                    <span>{new Date(order.paidAt).toLocaleString()}</span>
                  </div>
                )}
              </div>
            </div>

            <Separator />

            <div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
                <Clock className="size-3.5" /> Status Progress
              </div>
              <div className="flex items-center justify-between">
                {statusSteps.map((step, i) => {
                  const config = statusConfig[step]
                  const done = i <= currentIdx
                  return (
                    <div key={step} className="flex flex-col items-center gap-1.5">
                      <div className={`flex size-7 items-center justify-center rounded-full text-xs transition-all ${
                        done
                          ? i === currentIdx
                            ? 'bg-primary text-primary-foreground ring-2 ring-primary/30'
                            : 'bg-primary/20 text-primary'
                          : 'bg-muted text-muted-foreground'
                      }`}>
                        {config.icon}
                      </div>
                      <span className={`text-[10px] ${done ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
                        {config.label}
                      </span>
                      {i < statusSteps.length - 1 && (
                        <div className={`h-px w-8 sm:w-12 ${done && i < currentIdx ? 'bg-primary/40' : 'bg-border'}`} />
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        <Button variant="outline" onClick={() => router.push('/orders')} className="w-full gap-2">
          <ArrowLeft className="size-4" /> View All Orders
        </Button>
      </div>
    </div>
  )
}
