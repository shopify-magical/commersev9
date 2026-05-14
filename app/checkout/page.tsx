'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter } from 'next/navigation'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createOrder } from '@/app/lib/orders'
import { getTenantId } from '@/app/lib/auth'
import { PAYMENT_METHODS } from '@/app/lib/payments'
import { getCarriers, getRates, ASEAN_COUNTRIES } from '@/app/lib/delivery'
import type { Carrier, RateOption } from '@/app/lib/delivery'
import { QrCode, ArrowRight, Wallet, Truck, MapPin, Package, CreditCard, Lock } from 'lucide-react'

const currencies = [
  { code: 'THB', symbol: '฿', name: 'Thai Baht' },
  { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah' },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar' },
  { code: 'VND', symbol: '₫', name: 'Vietnamese Dong' },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso' },
]

export default function CheckoutPage() {
  const router = useRouter()
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [currency, setCurrency] = useState('THB')
  const [method, setMethod] = useState('promptpay')
  const [ppId, setPpId] = useState('')
  const [step, setStep] = useState(1)
  const [showDelivery, setShowDelivery] = useState(false)
  const [carriers, setCarriers] = useState<Carrier[]>([])
  const [rates, setRates] = useState<RateOption[]>([])
  const [selectedRate, setSelectedRate] = useState<string>('')
  const [loadingRates, setLoadingRates] = useState(false)

  const [delivery, setDelivery] = useState({
    recipientName: '', recipientAddress: '', recipientPhone: '',
    recipientCountry: 'TH', recipientProvince: '', recipientCity: '',
    recipientPostalCode: '', weightKg: '1',
  })

  const selectedMethod = PAYMENT_METHODS.find(m => m.id === method)

  useEffect(() => { getCarriers().then(setCarriers) }, [])

  useEffect(() => {
    if (!delivery.recipientCountry || !delivery.weightKg) return
    const timer = setTimeout(async () => {
      setLoadingRates(true)
      const r = await getRates({
        destCountry: delivery.recipientCountry,
        destProvince: delivery.recipientProvince,
        destCity: delivery.recipientCity,
        weightKg: parseFloat(delivery.weightKg) || 1,
      })
      setRates(r)
      setLoadingRates(false)
    }, 500)
    return () => clearTimeout(timer)
  }, [delivery.recipientCountry, delivery.recipientProvince, delivery.recipientCity, delivery.weightKg])

  function handleProceed() {
    if (!amount || parseFloat(amount) <= 0) return
    setStep(2)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!ppId.trim()) return

    const tenantId = getTenantId() || ''
    const order = createOrder({ total: parseFloat(amount), currency, paymentMethod: method, note, tenantId })
    const params = new URLSearchParams({ orderId: order.id, ppId: ppId.trim() })

    if (showDelivery && delivery.recipientName) {
      params.set('deliveryName', delivery.recipientName)
      params.set('deliveryAddress', delivery.recipientAddress)
      params.set('deliveryPhone', delivery.recipientPhone)
      params.set('deliveryCountry', delivery.recipientCountry)
      params.set('deliveryCity', delivery.recipientCity)
      params.set('carrier', selectedRate)
    }

    router.push(`/payment?${params}`)
  }

<Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="animate-pulse space-y-4"><Skeleton className="h-64 w-full max-w-lg" /><Skeleton className="h-16 w-full max-w-lg" /></div></div>}>
     <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-forest-bg via-background to-muted/30 p-4 py-12">
       {/* Brand header */}
      <div className="mb-8 flex flex-col items-center gap-2">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
          <QrCode className="size-5 text-primary" />
        </div>
        <h1 className="text-xl font-bold tracking-tight">
          <span className="text-primary">ASEAN</span> Checkout
        </h1>
        <p className="text-sm text-muted-foreground">Secure multi-currency payments</p>
      </div>

      <Card className="w-full max-w-lg border-border/60 bg-card/80 shadow-xl shadow-black/5 backdrop-blur-sm">
        {/* Step indicator */}
        <div className="flex border-b border-border/40 bg-muted/20 px-6 py-4">
          {['Amount', 'Payment', 'Confirm'].map((s, i) => (
            <div key={s} className="flex items-center gap-2 flex-1">
              <div className={`flex size-8 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                i + 1 <= step
                  ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/25'
                  : 'bg-muted text-muted-foreground'
              }`}>
                {i + 1}
              </div>
              <span className={`text-xs font-medium ${i + 1 <= step ? 'text-foreground' : 'text-muted-foreground'}`}>
                {s}
              </span>
              {i < 2 && <div className="ml-2 h-px flex-1 bg-border/60" />}
            </div>
          ))}
        </div>

        <CardHeader className="pb-4 pt-6">
          <CardTitle className="text-lg font-bold">
            {step === 1 ? 'Set up your payment' : 'Review & confirm'}
          </CardTitle>
          <CardDescription>
            {step === 1 ? 'Enter the amount and choose your payment method' : 'Verify details before proceeding'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 pb-6">
          {step === 1 ? (
            <form className="space-y-5 animate-fade-in" onSubmit={(e) => { e.preventDefault(); handleProceed() }}>
              {/* Amount */}
              <div className="space-y-1.5">
                <Label htmlFor="amount" className="text-sm font-medium">Amount</Label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-lg font-semibold">
                    {currencies.find(c => c.code === currency)?.symbol}
                  </span>
                  <Input
                    id="amount" type="number" step="0.01" min="1" required
                    value={amount} onChange={e => setAmount(e.target.value)}
                    className="pl-10 text-lg font-semibold" placeholder="0.00"
                  />
                </div>
              </div>

              {/* Currency */}
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Currency</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {currencies.map(c => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.symbol} {c.code} — {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Payment Method */}
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">Payment Method</Label>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.slice(0, 6).map(m => (
                    <button
                      key={m.id} type="button"
                      onClick={() => setMethod(m.id)}
                      className={`flex items-center gap-2 rounded-lg border p-3 text-left text-sm transition-all ${
                        method === m.id
                          ? 'border-primary bg-primary/5 ring-1 ring-primary/30 shadow-sm'
                          : 'border-border hover:border-primary/50 hover:bg-accent/50'
                      }`}
                    >
                      <span className="text-lg">{m.icon}</span>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{m.name}</p>
                        <p className="text-[10px] text-muted-foreground">{m.country}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Delivery toggle */}
              <div className="space-y-3">
                <button
                  type="button" onClick={() => setShowDelivery(!showDelivery)}
                  className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Truck className="size-4" />
                  {showDelivery ? 'Hide delivery address' : 'Add delivery address (optional)'}
                </button>

                {showDelivery && (
                  <div className="space-y-4 rounded-xl border border-border/60 bg-muted/20 p-4 animate-fade-in">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs font-medium">Recipient Name</Label>
                        <Input size={1} value={delivery.recipientName} onChange={e => setDelivery(p => ({...p, recipientName: e.target.value}))} placeholder="e.g. Somchai" />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium">Phone</Label>
                        <Input size={1} value={delivery.recipientPhone} onChange={e => setDelivery(p => ({...p, recipientPhone: e.target.value}))} placeholder="+66 123 456 789" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Address</Label>
                      <Input size={1} value={delivery.recipientAddress} onChange={e => setDelivery(p => ({...p, recipientAddress: e.target.value}))} placeholder="Street, district, building..." />
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs font-medium">Country</Label>
                        <select value={delivery.recipientCountry} onChange={e => setDelivery(p => ({...p, recipientCountry: e.target.value}))} className="h-8 w-full rounded-md border border-input bg-transparent px-2 text-xs focus:border-ring focus:outline-none focus:ring-[2px] focus:ring-ring/50">
                          {ASEAN_COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.flag} {c.name}</option>)}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium">Province</Label>
                        <Input size={1} value={delivery.recipientProvince} onChange={e => setDelivery(p => ({...p, recipientProvince: e.target.value}))} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium">City</Label>
                        <Input size={1} value={delivery.recipientCity} onChange={e => setDelivery(p => ({...p, recipientCity: e.target.value}))} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-xs font-medium">Postal Code</Label>
                        <Input size={1} value={delivery.recipientPostalCode} onChange={e => setDelivery(p => ({...p, recipientPostalCode: e.target.value}))} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-medium">Weight (kg)</Label>
                        <Input type="number" step="0.1" min="0.1" value={delivery.weightKg} onChange={e => setDelivery(p => ({...p, weightKg: e.target.value}))} />
                      </div>
                    </div>

                    {/* Shipping rates */}
                    {loadingRates ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <svg className="size-4 animate-spin" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                        Loading carrier rates...
                      </div>
                    ) : rates.length > 0 ? (
                      <div className="space-y-1.5">
                        <Label className="text-xs font-medium">Available Carriers</Label>
                        {rates.map(rate => (
                          <button key={`${rate.carrierId}-${rate.serviceId}`} type="button"
                            onClick={() => setSelectedRate(rate.carrierId)}
                            className={`flex w-full items-center justify-between rounded-lg border p-2.5 text-left text-xs transition-all ${
                              selectedRate === rate.carrierId
                                ? 'border-primary bg-primary/5 shadow-sm'
                                : 'border-border hover:bg-accent/50'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <Package className="size-3.5 text-muted-foreground" />
                              <span className="font-medium">{rate.carrierName}</span>
                              <span className="text-muted-foreground">· {rate.serviceName}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{rate.currency === 'THB' ? '฿' : currencies.find(c => c.code === rate.currency)?.symbol || '$'}{rate.price.toFixed(2)}</span>
                              <Badge variant="outline" className="text-[9px]">{rate.estimatedDays}</Badge>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Note */}
              <div className="space-y-1.5">
                <Label htmlFor="note" className="text-sm font-medium">Order Note (optional)</Label>
                <Input id="note" value={note} onChange={e => setNote(e.target.value)} placeholder="What are you paying for?" />
              </div>

              <Button type="submit" className="w-full shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25">
                Continue <ArrowRight className="ml-2 size-4" />
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5 animate-fade-in">
              {/* Summary card */}
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-semibold">{currencies.find(c => c.code === currency)?.symbol}{parseFloat(amount || '0').toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Payment</span>
                  <span className="flex items-center gap-1.5">
                    {selectedMethod?.icon} {selectedMethod?.name}
                  </span>
                </div>
                {showDelivery && delivery.recipientName && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Deliver to</span>
                    <span className="text-right text-xs">
                      {delivery.recipientName}<br/>
                      {delivery.recipientCity}, {delivery.recipientCountry}
                    </span>
                  </div>
                )}
                {note && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Note</span>
                    <span className="text-sm">{note}</span>
                  </div>
                )}
              </div>

              {/* Payment ID */}
              <div className="space-y-1.5">
                <Label htmlFor="ppId">
                  <Lock className="mr-1 size-3 inline align-middle" />
                  {method === 'promptpay' ? 'PromptPay ID' : 'Wallet / Account ID'}
                </Label>
                <Input id="ppId" value={ppId} onChange={e => setPpId(e.target.value)}
                  placeholder={method === 'promptpay' ? 'Phone, Tax ID, or e-Wallet ID' : 'Your account identifier'} required />
                <p className="text-xs text-muted-foreground/70">
                  {method === 'promptpay'
                    ? 'The merchant\'s PromptPay ID to receive payment'
                    : `Enter your ${selectedMethod?.name} account identifier`}
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(1)} className="flex-1">
                  ← Back
                </Button>
                <Button type="submit" className="flex-1 gap-2 shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25">
                  <QrCode className="size-4" /> Generate QR
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <p className="mt-6 text-center text-xs text-muted-foreground/60">
        <Lock className="mr-1 inline size-3 align-middle" />
        Secured with AES-256 encryption &bull; 12 ASEAN payment methods supported
      </p>
    </div>
  </Suspense>
}


