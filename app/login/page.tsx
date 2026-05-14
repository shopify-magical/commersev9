'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { ShieldCheck, Eye, EyeOff, Lock, Mail } from 'lucide-react'

const socialProviders = [
  { id: 'google', label: 'Google', icon: <svg className="size-5" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A9.97 9.97 0 0 0 0 12c0 1.61.39 3.14 1.07 4.55l2.77-2.18z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>, ariaLabel: 'Sign in with Google' },
  { id: 'microsoft', label: 'Microsoft', icon: <svg className="size-5" viewBox="0 0 24 24"><rect x="1" y="1" width="10" height="10" fill="#F25022"/><rect x="13" y="1" width="10" height="10" fill="#7FBA00"/><rect x="1" y="13" width="10" height="10" fill="#00A4EF"/><rect x="13" y="13" width="10" height="10" fill="#FFB900"/></svg>, ariaLabel: 'Sign in with Microsoft' },
  { id: 'github', label: 'GitHub', icon: <svg className="size-5" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>, ariaLabel: 'Sign in with GitHub' },
]

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [passwordFocused, setPasswordFocused] = useState(false)

  function getPasswordStrength(pw: string): { score: number; label: string; color: string; bgColor: string } {
    let score = 0
    if (pw.length >= 6) score += 1
    if (pw.length >= 10) score += 1
    if (/[A-Z]/.test(pw)) score += 1
    if (/[0-9]/.test(pw)) score += 1
    if (/[^A-Za-z0-9]/.test(pw)) score += 1
    if (score <= 1) return { score, label: 'Weak', color: 'text-destructive', bgColor: 'bg-destructive/10' }
    if (score <= 2) return { score, label: 'Fair', color: 'text-warning', bgColor: 'bg-warning/10' }
    if (score <= 3) return { score, label: 'Good', color: 'text-primary', bgColor: 'bg-primary/10' }
    return { score, label: 'Strong', color: 'text-success', bgColor: 'bg-success/10' }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (!email || !password) {
      setError('Email and password are required')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, remember_me: rememberMe }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Invalid credentials')
        return
      }
      setSuccess(true)
      setTimeout(() => router.push('/dashboard'), 600)
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const strength = password ? getPasswordStrength(password) : null

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden bg-gradient-to-br from-forest-bg via-background to-muted/30 p-4 sm:p-6 lg:p-8">
      {/* Decorative background orbs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-20 left-1/4 size-64 rounded-full bg-primary/8 blur-3xl opacity-20 animate-float" />
        <div className="absolute -bottom-20 right-1/4 size-64 rounded-full bg-gold/20 blur-3xl opacity-30 animate-float" style={{ animationDelay: '3s', animationDuration: '10s' }} />
        <div className="absolute top-1/2 left-1/3 size-40 rounded-full bg-forest-light/10 blur-2xl opacity-40" />
      </div>

      {/* Logo / Brand at top */}
      <div className="flex flex-col items-center gap-2 pt-8">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10">
          <ShieldCheck className="size-6 text-primary" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          <span className="text-primary">ASEAN</span> Market
        </h1>
        <p className="text-sm text-muted-foreground">Welcome back — sign in to continue</p>
      </div>

      <Card className="relative w-full max-w-md border-border/60 bg-card/80 shadow-xl shadow-black/5 backdrop-blur-sm">
        {/* Success overlay animation */}
        {success && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-green-500/10 backdrop-blur-[2px]">
            <div className="text-center">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-green-500">
                <ShieldCheck className="size-5 text-white" />
              </div>
              <p className="font-medium text-green-700 dark:text-green-300">Redirecting...</p>
            </div>
          </div>
        )}

        <CardHeader className="pb-4 pt-6 text-center">
          <CardTitle className="text-xl font-bold">Sign in</CardTitle>
          <CardDescription className="text-sm">
            Enter your credentials to access your account
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pb-6">
          {/* Error banner */}
          {error && (
            <div
              className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive ring-1 ring-destructive/20"
              role="alert"
              aria-live="assertive"
            >
              <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" /><path d="M8 12h8" /><path d="M12 8v8" />
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Email */}
            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-sm font-medium">
                Email address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  autoFocus
                  className="pl-10"
                  aria-describedby="email-help"
                />
              </div>
              <p id="email-help" className="text-xs text-muted-foreground/70">
                We'll never share your email with anyone else
              </p>
            </div>

            {/* Password */}
            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-sm font-medium">
                Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="pr-10"
                  aria-describedby={
                    passwordFocused && strength
                      ? 'password-strength password-hint'
                      : 'password-hint'
                  }
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              <p id="password-hint" className="text-xs text-muted-foreground/70">
                Minimum 6 characters
              </p>

              {/* Password strength indicator */}
              {strength && passwordFocused && (
                <div
                  className="space-y-1 rounded-md p-2 transition-all animate-fade-in"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Strength</span>
                    <span className={`font-medium ${strength.color}`}>{strength.label}</span>
                  </div>
                  <div
                    className="h-1.5 w-full rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={strength.score}
                    aria-valuemin={1}
                    aria-valuemax={5}
                    aria-label="Password strength"
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${strength.color}`}
                      style={{ width: `${(strength.score / 5) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Remember me */}
            <div className="flex items-center justify-between pt-1">
              <label
                htmlFor="remember"
                className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <input
                  id="remember"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary shadow-sm focus:ring-2 focus:ring-ring/50 focus:ring-offset-2"
                />
                Remember me
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-primary hover:underline hover:text-primary/80 transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            {/* Submit button */}
            <Button
              type="submit"
              className="mt-2 w-full shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/25"
              size="lg"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Spinner className="size-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-card px-2 text-muted-foreground">or continue with</span>
            </div>
          </div>

{/* Social login buttons */}
          <div className="grid grid-cols-3 gap-2">
            {socialProviders.map((provider) => (
              <button
                key={provider.id}
                type="button"
                className="flex flex-col items-center gap-1.5 rounded-lg border border-border bg-transparent p-3 text-xs font-medium text-muted-foreground transition-all hover:border-primary/50 hover:bg-accent hover:text-foreground group"
                aria-label={provider.ariaLabel}
              >
                {provider.icon}
                <span>{provider.label}</span>
              </button>
            ))}
          </div>

          {/* Sign up link */}
          <p className="text-center text-sm text-muted-foreground pt-2">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="font-medium text-primary hover:text-primary/80 hover:underline underline-offset-4 transition-colors">
              Create account
            </Link>
          </p>
        </CardContent>
      </Card>

      {/* Footer text */}
      <p className="text-xs text-muted-foreground/60 text-center pb-8">
        Secured with JWT encryption &bull; 10 ASEAN countries supported
      </p>
    </div>
  )
}
