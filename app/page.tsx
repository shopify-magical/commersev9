'use client'

import { useState, Suspense } from 'react'
import useSWR from 'swr'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ArrowRight, Globe, QrCode, ShieldCheck, Users, Truck, Sparkles } from 'lucide-react'
import { fetcher } from '@/lib/fetcher'

const features = [
  { title: 'Multi-Currency', description: 'Pay in THB, IDR, MYR, SGD, VND, and more', icon: Globe },
  { title: 'PromptPay Ready', description: 'Instant QR payments across Thailand', icon: QrCode },
  { title: 'Blockchain Verified', description: 'Every product traceable on-chain', icon: ShieldCheck },
  { title: 'ASEAN Wide', description: 'Connect with buyers across 10 Southeast Asian countries', icon: Users },
]

interface Vendor {
  id: string
  name: string
  type: string
}

interface Product {
  id: string
  vendorId: string
  vendorName?: string
  name: string
  description: string
  price: number
  currency: string
  category: string
  subCategory: string
  certified: boolean
  attributes: Record<string, any>
  stock: number
}

export default function Home() {
  const { data, error, isLoading } = useSWR('/api/products', fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: true,
    refreshInterval: 60000,
    fallbackData: { products: [] },
  })
  const { data: vendorsData } = useSWR('/api/products/vendors', fetcher, { fallbackData: { vendors: [] } })

  const products: Product[] = data?.products || []
  const vendors: Vendor[] = vendorsData?.vendors || []
  const [activeVendor, setActiveVendor] = useState<string | null>(null)
  const filtered = activeVendor ? products.filter(p => p.vendorId === activeVendor) : products

  return (
    <div className="flex flex-1 flex-col bg-background">
      {/* Hero Section */}
      <section className="relative border-b border-border/50 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.03] via-transparent to-primary/[0.03]" />
        <div className="absolute inset-0 bg-[url('/grid-pattern.svg')] opacity-[0.03]" />
        <div className="mx-auto max-w-7xl px-4 py-24 text-center relative">
          {/* Floating decorations */}
          <div className="absolute top-0 left-1/4 -translate-x-1/2 -translate-y-1/2">
            <div className="size-32 rounded-full bg-primary/5 blur-[80px] animate-pulse" />
          </div>
          <div className="absolute bottom-0 right-1/4 translate-x-1/2 translate-y-1/2">
            <div className="size-32 rounded-full bg-gold/10 blur-[80px] animate-pulse" style={{ animationDelay: '2s' }} />
          </div>

          <div className="relative">
            <Badge variant="secondary" className="mb-6 animate-fade-in">
              <Truck className="mr-2 size-3" />
              Now serving 10 ASEAN countries
            </Badge>
            <h1
              className="animate-fade-in-up text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl"
              style={{ animationDelay: '100ms' }}
            >
              Trade Across{' '}
              <span className="bg-gradient-to-r from-primary via-primary/80 to-primary/60 bg-clip-text text-transparent">
                Southeast Asia
              </span>
            </h1>
            <p
              className="animate-fade-in-up mx-auto mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl"
              style={{ animationDelay: '200ms' }}
            >
              Cross-border marketplace with blockchain verification and local payment methods.
              Buy and sell across 10 countries with confidence.
            </p>
            <div
              className="animate-fade-in-up mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
              style={{ animationDelay: '300ms' }}
            >
              <Button size="lg" className="shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/20" asChild>
                <Link href="/checkout">
                  Start Shopping <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/dashboard">Seller Dashboard</Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="relative border-t border-border/50 bg-muted/30">
          <div className="mx-auto max-w-7xl px-4 py-8">
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
              {[
                { label: 'Countries', value: '10', icon: Globe },
                { label: 'Products Listed', value: '2,450+', icon: Sparkles },
                { label: 'Payment Methods', value: '12', icon: QrCode },
                { label: 'Verified Vendors', value: '350+', icon: ShieldCheck },
              ].map((stat, i) => {
                const Icon = stat.icon
                return (
                  <div
                    key={stat.label}
                    className="text-center animate-fade-in-up"
                    style={{ animationDelay: `${i * 100 + 300}ms` }}
                  >
                    <div className="mx-auto mb-2 flex size-10 items-center justify-center rounded-full bg-primary/10">
                      <Icon className="size-5 text-primary" />
                    </div>
                    <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="border-b border-border/50 bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 py-20">
          <div className="text-center mb-14">
            <Badge variant="outline" className="mb-4 animate-fade-in">Features</Badge>
            <h2 className="animate-fade-in-up text-2xl font-bold tracking-tight sm:text-3xl">
              Why ASEAN Market?
            </h2>
            <p className="animate-fade-in-up mt-3 max-w-lg mx-auto text-sm text-muted-foreground">
              Built for cross-border commerce across Southeast Asia
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f, i) => {
              const Icon = f.icon
              return (
                <div
                  key={f.title}
                  className="group relative rounded-xl border border-border/60 bg-card/50 p-6 transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 animate-fade-in-up"
                  style={{ animationDelay: `${i * 100 + 100}ms` }}
                >
                  <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-5" />
                  </div>
                  <h3 className="mt-4 font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.description}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto w-full max-w-7xl px-4 py-20">
        <div className="flex items-center justify-between mb-10 animate-fade-in-up">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Marketplace Products</h2>
            <p className="mt-1 text-sm text-muted-foreground">Fresh products from verified vendors</p>
          </div>
          <Badge variant="secondary">{filtered.length} listed</Badge>
        </div>

        {vendors.length > 0 && (
          <div className="mb-8 flex flex-wrap gap-2 animate-fade-in-up">
            <Button
              variant={!activeVendor ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveVendor(null)}
            >
              All Products
            </Button>
            {vendors.map(v => (
              <Button
                key={v.id}
                variant={activeVendor === v.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveVendor(v.id)}
              >
                {v.name}
              </Button>
            ))}
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Card key={i} className="p-4 space-y-3">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </Card>
            ))}
          </div>
) : filtered.length === 0 ? (
           <div className="rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
             <ShieldCheck className="mx-auto mb-4 size-12 text-muted-foreground/30" />
             <p>No products available yet</p>
             <p className="mt-1 text-xs">Check back soon — new products are added regularly</p>
           </div>
         ) : (
           <Suspense fallback={<div className="animate-pulse space-y-4"><Skeleton className="h-48 w-full" /><Skeleton className="h-4 w-2/3" /></div>}>
             <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p, i) => {
              const attrs = p.attributes || {}
              const detail = attrs.farmer || attrs.breed || attrs.material || ''
              return (
                <div
                  key={p.id}
                  className="group animate-fade-in-up"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <Card className="overflow-hidden border-border/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/5">
                    <div className="relative h-36 bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center">
                      <ShieldCheck className="size-10 text-muted-foreground/20" />
                      {p.certified && (
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-green-500/90 px-2 py-0.5 text-[10px] font-medium text-white">
                          <ShieldCheck className="size-3" /> Certified
                        </span>
                      )}
                      <span className="absolute top-3 right-3 text-[10px] bg-background/80 px-2 py-0.5 rounded-full text-muted-foreground">
                        {p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
                      </span>
                    </div>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-muted-foreground uppercase tracking-wider">
                          {p.subCategory || p.category}
                        </span>
                      </div>
                      <h3 className="font-semibold leading-tight group-hover:text-primary transition-colors">
                        {p.name}
                      </h3>
                      {detail && <p className="text-xs text-muted-foreground line-clamp-1">{detail}</p>}
                      <div className="flex items-center justify-between pt-1">
                        <p className="text-lg font-bold">{p.currency} {p.price?.toLocaleString()}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )
            })}
</div>
           </Suspense>
         )}
       </section>

      {/* CTA Section */}
      <section className="border-t border-border/50 bg-gradient-to-br from-primary/[0.02] via-transparent to-forest-light/[0.05]">
        <div className="mx-auto max-w-7xl px-4 py-20 text-center">
          <div className="animate-fade-in">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to start selling?
            </h2>
            <p className="mt-3 max-w-lg mx-auto text-sm text-muted-foreground">
              Join merchants across Southeast Asia. Set up your store in minutes.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Button size="lg" className="shadow-lg shadow-primary/25" asChild>
                <Link href="/register">
                  Create your store <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
