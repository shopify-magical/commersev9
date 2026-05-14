'use client'

import { useSearchParams, useRouter } from 'next/navigation'
import { useEffect, useState, Suspense } from 'react'
import { AnimatePresence } from 'framer-motion'
import { getOrder, updateOrderStatus, OrderStatus } from '@/app/lib/orders'
import { getTenantId } from '@/app/lib/auth'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { ArrowLeft, CheckCircle2, Clock, QrCode, ShieldCheck, Wallet } from 'lucide-react'
import Link from 'next/link'

function sanitizeSvg(svg: string): string {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
  const scripts = doc.querySelectorAll('script')
  scripts.forEach(s => s.remove())
  const foreignObjects = doc.querySelectorAll('foreignObject')
  foreignObjects.forEach(f => f.remove())
  const links = doc.querySelectorAll('a')
  links.forEach(a => {
    const href = a.getAttribute('href')
    if (href?.startsWith('javascript:')) a.remove()
  })
  for (const el of doc.querySelectorAll('*')) {
    for (const attr of [...el.attributes]) {
      if (attr.name.startsWith('on') || attr.name === 'xmlns') {
        el.removeAttribute(attr.name)
      }
    }
  }
  return new XMLSerializer().serializeToString(doc.documentElement)
}

const DEFAULT_MERCHANT_PPID = process.env.NEXT_PUBLIC_MERCHANT_PPID || '0840871065'

function PaymentContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const orderId = searchParams.get('orderId') || ''
  const ppId = searchParams.get('ppId') || ''

  const [order, setOrder] = useState<ReturnType<typeof getOrder> | null>(null)
  const [qrSvg, setQrSvg] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(false)
  const [paid, setPaid] = useState(false)
  const [countdown, setCountdown] = useState(300)

  const tenantId = getTenantId()

  useEffect(() => {
    if (!orderId) {
      router.replace('/checkout')
      return
    }

    const o = getOrder(orderId, tenantId!)
    if (!o) {
      setError('Order not found')
      setLoading(false)
      return
    }
    setOrder(o)

    const ppid = ppId || DEFAULT_MERCHANT_PPID

    ;(async () => {
      try {
        const svgRes = await fetch(
          `/api/promptpay/generate?ppid=${encodeURIComponent(ppid)}&amount=${encodeURIComponent(String(o.total))}&currency=${encodeURIComponent(o.currency || 'THB')}&acname=${encodeURIComponent(o.note || o.id)}`
        )
        if (!svgRes.ok) {
          const err = await svgRes.json().catch(() => ({ error: `HTTP ${svgRes.status}` }))
          throw new Error(err.error || 'Failed to generate QR')
        }
        const svg = await svgRes.text()
        setQrSvg(svg)
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Something went wrong')
      } finally {
        setLoading(false)
      }
    })()
  }, [orderId, ppId, router])

  // Countdown timer
  useEffect(() => {
    if (paid || loading || error) return
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [paid, loading, error])

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  async function handlePaid() {
    if (!order) return

    setVerifying(true)

    const ppid = ppId || DEFAULT_MERCHANT_PPID
    try {
      const payloadRes = await fetch('/api/promptpay/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ppid, amount: order.total, currency: order.currency || 'THB' }),
      })
      if (!payloadRes.ok) throw new Error('Failed to generate payload for verification')
      const { payload } = await payloadRes.json()

      const verifyRes = await fetch('/api/promptpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload }),
      })
      if (!verifyRes.ok) throw new Error('Verification service unavailable')
      const result = await verifyRes.json()

      if (!result.verified) {
        setError('Payment verification failed. Please try again.')
        return
      }

      const verifyAmount = result.data?.amount
      if (verifyAmount !== undefined && verifyAmount !== order.total) {
        setError(`Amount mismatch: expected ฿${order.total}, got ฿${verifyAmount}`)
        return
      }

      updateOrderStatus(order.id, 'paid' as OrderStatus, tenantId!)
      setPaid(true)
      setTimeout(() => router.push(`/order/${order.id}`), 1200)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Verification failed')
    } finally {
      setVerifying(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="text-center animate-scale-in">
          <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-2xl bg-primary/10">
            <QrCode className="size-10 text-primary animate-pulse" />
          </div>
          <Spinner className="mx-auto mb-4 size-6 text-primary" />
          <p className="text-sm text-muted-foreground">Generating your QR code...</p>
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="animate-fade-in-up">
          <Card className="w-full max-w-sm border-destructive/30">
            <CardContent className="pt-6 text-center">
              <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-destructive/10">
                <Clock className="size-7 text-destructive" />
              </div>
              <p className="font-medium text-destructive">{error || 'Order not found'}</p>
              <Button variant="outline" onClick={() => router.push('/checkout')} className="mt-6">
                <ArrowLeft className="mr-2 size-4" /> Back to Checkout
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 items-start justify-center p-4 py-12">
      <AnimatePresence mode="wait">
        {paid ? (
          <div key="success" className="text-center animate-scale-in">
            <div className="mx-auto mb-4 flex size-20 items-center justify-center rounded-full bg-success/10">
              <CheckCircle2 className="size-10 text-success" />
            </div>
            <h2 className="text-xl font-bold tracking-tight">Payment Successful!</h2>
            <p className="mt-1 text-sm text-muted-foreground">Redirecting to order details...</p>
          </div>
        ) : (
          <div key="payment" className="w-full max-w-sm animate-fade-in-up">
            <Card className="overflow-hidden border-border/60 shadow-lg shadow-black/5">
              <div className="bg-gradient-to-br from-primary/5 via-primary/[0.02] to-forest-light/10 px-6 pb-3 pt-6 text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 size-24 rounded-full bg-primary/10 blur-2xl" />
                <Badge variant="secondary" className="mb-3 relative">PromptPay</Badge>
                <h1 className="text-xl font-bold tracking-tight relative">Scan to Pay</h1>
                <p className="mt-1 text-xs text-muted-foreground relative">{order.id}</p>
              </div>
              <CardContent className="space-y-5 pt-5">
                <div className="flex justify-center">
                  <div
                    className="w-56 rounded-2xl bg-white p-3 shadow-lg ring-1 ring-black/5 dark:bg-neutral-900 dark:ring-white/10"
                    dangerouslySetInnerHTML={{ __html: sanitizeSvg(qrSvg) }}
                  />
                </div>

                <div className="text-center">
                  <p className="text-4xl font-bold tracking-tight text-foreground">
                    {(order.currency || 'THB') === 'THB' ? '฿' : order.currency}{' '}
                    {order.total.toLocaleString()}
                  </p>
                  {order.note && (
                    <p className="mt-1 text-sm text-muted-foreground">{order.note}</p>
                  )}
                </div>

                <div className="flex items-center justify-center gap-2 rounded-xl bg-muted/40 p-3 text-center text-xs">
                  <Wallet className="size-4 text-muted-foreground" />
                  <span>Scan with any Thai banking app to pay</span>
                </div>

                {countdown > 0 ? (
                  <p className="text-center text-xs text-muted-foreground/70">
                    QR code expires in <span className="font-medium text-destructive">{formatTime(countdown)}</span>
                  </p>
                ) : (
                  <p className="text-center text-xs text-destructive font-medium">
                    ⚠️ QR code has expired
                  </p>
                )}

                <Button
                  onClick={handlePaid}
                  className="w-full gap-2 text-base"
                  size="lg"
                  disabled={verifying || countdown === 0}
                >
                  {verifying ? (
                    <>
                      <Spinner className="size-5 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="size-5" />
                      I&apos;ve Paid
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <p className="mt-4 text-center text-xs text-muted-foreground/60">
              <Link href="/checkout" className="hover:text-foreground underline underline-offset-2">
                ← Back to checkout
              </Link>
            </p>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function PaymentPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-1 items-center justify-center p-4">
        <Spinner className="size-6 text-primary" />
      </div>
    }>
      <PaymentContent />
    </Suspense>
  )
}

