'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Mail, CheckCircle2, ArrowLeft } from 'lucide-react'

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (!email) {
      setError('Email is required')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'Failed to send reset email' }))
        setError(data.error || 'Failed to send reset email')
        return
      }
      setSent(true)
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
        <div className="absolute -top-20 left-1/3 size-64 rounded-full bg-primary/8 blur-3xl opacity-20 animate-float" />
        <div className="absolute -bottom-20 right-1/3 size-64 rounded-full bg-gold/20 blur-3xl opacity-30 animate-float" style={{ animationDelay: '4s', animationDuration: '11s' }} />
      </div>

      {/* Brand header */}
      <div className="flex flex-col items-center gap-2 pt-8">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10">
          <Mail className="size-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          <span className="text-primary">ASEAN</span> Market
        </h1>
        <p className="text-sm text-muted-foreground">Reset your password</p>
      </div>

      <Card className="relative w-full max-w-md border-border/60 bg-card/80 shadow-xl shadow-black/5 backdrop-blur-sm">
        <CardHeader className="pb-4 pt-6 text-center">
          <CardTitle className="text-xl font-bold">Reset password</CardTitle>
          <CardDescription>We&apos;ll send you a password reset link</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pb-6">
          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive ring-1 ring-destructive/20" role="alert" aria-live="assertive">
              <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="M8 12h8" /><path d="M12 8v8" />
              </svg>
              {error}
            </div>
          )}

          {sent ? (
            <div className="text-center space-y-4 py-4 animate-fade-in">
              <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success/10">
                <CheckCircle2 className="size-6 text-success" />
              </div>
              <p className="text-sm text-muted-foreground">
                If an account with that email exists, we&apos;ve sent a password reset link.
              </p>
              <p className="text-xs text-muted-foreground/70">Check your inbox (and spam folder)</p>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/login">Back to sign in</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-sm font-medium">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  autoFocus
                />
                <p className="text-xs text-muted-foreground/70">
                  We'll send a secure reset link to this email
                </p>
              </div>

              <Button type="submit" className="mt-2 w-full shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25" size="lg" disabled={loading}>
                {loading ? (
                  <>
                    <svg className="size-4 animate-spin" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    <span>Sending...</span>
                  </>
                ) : (
                  'Send reset link'
                )}
              </Button>

              <Button variant="outline" className="w-full" asChild>
                <Link href="/login">
                  <ArrowLeft className="mr-2 size-4" /> Back to sign in
                </Link>
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground/60 text-center pb-8">
        Secured with JWT encryption
      </p>
    </div>
  )
}
