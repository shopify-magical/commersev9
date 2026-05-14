'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldCheck, User, Mail, Phone, Globe, Building2, Lock } from 'lucide-react'

const ASEAN_COUNTRIES = [
  { code: 'TH', name: 'Thailand', flag: '🇹🇭' },
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳' },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭' },
  { code: 'MM', name: 'Myanmar', flag: '🇲🇲' },
  { code: 'KH', name: 'Cambodia', flag: '🇰🇭' },
  { code: 'LA', name: 'Laos', flag: '🇱🇦' },
  { code: 'BN', name: 'Brunei', flag: '🇧🇳' },
]

export default function RegisterPage() {
  const router = useRouter()
  const [formData, setFormData] = useState({
    email: '', password: '', confirmPassword: '', name: '', phone: '',
    country: 'TH', role: 'CUSTOMER', businessName: '', businessType: 'SME',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const update = (field: string, value: string) => setFormData((prev) => ({ ...prev, [field]: value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      setLoading(false)
      return
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Registration failed')
        return
      }
      setSuccess(true)
      setTimeout(() => router.push('/login?registered=true'), 800)
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden bg-gradient-to-br from-forest-bg via-background to-muted/30 p-4 sm:p-6 lg:p-8">
      {/* Decorative orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 right-1/4 size-64 rounded-full bg-primary/8 blur-3xl opacity-20 animate-float" style={{ animationDelay: '2s' }} />
        <div className="absolute -bottom-20 left-1/4 size-64 rounded-full bg-gold/20 blur-3xl opacity-30 animate-float" style={{ animationDelay: '5s', animationDuration: '12s' }} />
      </div>

      {/* Brand header */}
      <div className="flex flex-col items-center gap-2 pt-8">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10">
          <ShieldCheck className="size-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          <span className="text-primary">ASEAN</span> Market
        </h1>
        <p className="text-sm text-muted-foreground">Create your seller account</p>
      </div>

      <Card className="relative w-full max-w-md border-border/60 bg-card/80 shadow-xl shadow-black/5 backdrop-blur-sm">
        {success && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-green-500/10 backdrop-blur-[2px]">
            <div className="text-center">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-green-500">
                <ShieldCheck className="size-5 text-white" />
              </div>
              <p className="font-medium text-green-700 dark:text-green-300">Redirecting to sign in...</p>
            </div>
          </div>
        )}

        <CardHeader className="pb-4 pt-6 text-center">
          <CardTitle className="text-xl font-bold">Create account</CardTitle>
          <CardDescription>Join the ASEAN marketplace community</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pb-6">
          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive ring-1 ring-destructive/20" role="alert" aria-live="assertive">
              <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="M8 12h8" /><path d="M12 8v8" />
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Role selector */}
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">I am a</Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: 'CUSTOMER', label: '🛒 Customer', desc: 'Buy products' },
                  { value: 'VENDOR', label: '🏪 Vendor', desc: 'Sell products' },
                ].map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => update('role', r.value)}
                    className={`rounded-lg border p-3 text-left text-sm transition-all ${
                      formData.role === r.value
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="font-medium">{r.label.split(' ').slice(1).join(' ')}</div>
                    <div className="text-[10px] text-muted-foreground">{r.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Full name */}
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-sm font-medium">Full name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input id="name" placeholder="Your full name" value={formData.name} onChange={(e) => update('name', e.target.value)} required className="pl-10" />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input id="email" type="email" placeholder="you@example.com" value={formData.email} onChange={(e) => update('email', e.target.value)} required className="pl-10" autoComplete="email" />
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-sm font-medium">Phone</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input id="phone" type="tel" placeholder="+66 123 456 789" value={formData.phone} onChange={(e) => update('phone', e.target.value)} className="pl-10" autoComplete="tel" />
              </div>
            </div>

            {/* Country */}
            <div className="space-y-1.5">
              <Label htmlFor="country" className="text-sm font-medium">Country</Label>
              <div className="relative">
                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <select id="country" value={formData.country} onChange={(e) => update('country', e.target.value)} className="w-full rounded-md border border-input bg-transparent pl-10 pr-3 py-2 text-sm shadow-xs focus:border-ring focus:outline-none focus:ring-[3px] focus:ring-ring/50">
                  {ASEAN_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Vendor fields */}
            {formData.role === 'VENDOR' && (
              <div className="space-y-2 rounded-lg border border-border/60 bg-muted/20 p-4 animate-fade-in">
                <div className="space-y-1.5">
                  <Label htmlFor="businessName" className="text-sm font-medium">Business Name</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input id="businessName" placeholder="Your business name" value={formData.businessName} onChange={(e) => update('businessName', e.target.value)} required className="pl-10" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Business Type</Label>
                  <Select value={formData.businessType} onValueChange={(v) => update('businessType', v)}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INDIVIDUAL">Individual</SelectItem>
                      <SelectItem value="SME">SME</SelectItem>
                      <SelectItem value="PARTNERSHIP">Partnership</SelectItem>
                      <SelectItem value="CORPORATION">Corporation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Password */}
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input id="password" type="password" placeholder="At least 6 characters" value={formData.password} onChange={(e) => update('password', e.target.value)} required minLength={6} className="pl-10" autoComplete="new-password" />
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword" className="text-sm font-medium">Confirm Password</Label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input id="confirmPassword" type="password" placeholder="Repeat your password" value={formData.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} required minLength={6} className="pl-10" autoComplete="new-password" />
              </div>
              {formData.confirmPassword && formData.password === formData.confirmPassword && (
                <p className="text-xs text-success flex items-center gap-1">
                  <ShieldCheck className="size-3" /> Passwords match
                </p>
              )}
            </div>

            <Button type="submit" className="mt-2 w-full shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25" size="lg" disabled={loading}>
              {loading ? (
                <>
                  <svg className="size-4 animate-spin" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  <span>Creating account...</span>
                </>
              ) : (
                'Create account'
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground pt-2">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-primary hover:text-primary/80 hover:underline underline-offset-4 transition-colors">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground/60 text-center pb-8">
        10 ASEAN countries &bull; Multi-currency &bull; Blockchain-verified
      </p>
    </div>
  )
}
