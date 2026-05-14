'use client'

import { useState, useEffect, Suspense } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ErrorBoundary } from '@/components/error-boundary'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth, type AuthUser } from '@/hooks/use-auth'
import { useLanguage } from '@/contexts/language-context'
import { LanguageSwitcher } from '@/components/language-switcher'
import { ThemeToggle } from '@/components/theme-toggle'

const navItems = [
  { href: '/dashboard', labelKey: 'overview', icon: '◉' },
  { href: '/dashboard/orders', labelKey: 'orders', icon: '◎' },
  { href: '/dashboard/products', labelKey: 'products', icon: '◇' },
  { href: '/dashboard/delivery', labelKey: 'delivery', icon: '🚚' },
  { href: '/dashboard/fleet', labelKey: 'fleet', icon: '🚛' },
  { href: '/dashboard/security', labelKey: 'security', icon: '🛡️' },
  { href: '/dashboard/agents', labelKey: 'agents', icon: '✦' },
]

interface SidebarProps {
  loading: boolean
  mounted: boolean
  user: AuthUser | null
  isAuthenticated: boolean
  t: Record<string, string>
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
}

function DashboardSidebar({ loading, mounted, user, isAuthenticated, t, sidebarOpen, setSidebarOpen }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

  if (loading || !mounted || !user) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-8 w-48 mx-auto" />
          <Skeleton className="h-4 w-64 mx-auto" />
          <div className="grid grid-cols-2 gap-4 mt-8">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}
          </div>
        </div>
      </div>
    )
  }

  return (
    <aside className={cn(
      'fixed inset-y-0 left-0 z-50 w-56 shrink-0 border-r border-border bg-background flex flex-col transition-transform md:static md:z-auto md:translate-x-0',
      sidebarOpen ? 'translate-x-0' : '-translate-x-full'
    )}>
      <div className="flex h-14 items-center justify-between border-b border-border px-4">
        <span className="text-sm font-medium">{t.dashboard}</span>
        <button onClick={() => setSidebarOpen(false)} className="text-muted-foreground hover:text-foreground md:hidden">✕</button>
      </div>
      <nav className="flex flex-col gap-1 p-3 flex-1">
        {navItems.map((item) => {
          const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                active
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
            >
              <span className="text-base">{item.icon}</span>
              {t[item.labelKey] || item.labelKey}
            </Link>
          )
        })}
      </nav>
      <div className="border-t border-border p-3 space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs text-muted-foreground">{user?.role} | {user?.country}</span>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>
        <Button variant="outline" size="sm" className="w-full" asChild>
          <Link href="/">Back to store</Link>
        </Button>
        <Button variant="ghost" size="sm" className="w-full text-destructive" onClick={async () => {
          await fetch('/api/auth/logout', { method: 'POST' })
          router.push('/login')
        }}>
          {t.logout}
        </Button>
      </div>
    </aside>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isAuthenticated, loading } = useAuth()
  const { t } = useLanguage()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])
  useEffect(() => { if (!loading && mounted && !isAuthenticated) router.push('/login') }, [loading, mounted, isAuthenticated, router])

  return (
    <div className="flex flex-1">
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      <DashboardSidebar loading={loading} mounted={mounted} user={user} isAuthenticated={isAuthenticated} t={t} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

      <main className="flex-1 min-w-0">
        <div className="flex items-center gap-3 border-b border-border px-4 h-14 md:hidden">
          <button onClick={() => setSidebarOpen(true)} className="text-muted-foreground hover:text-foreground">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12h18M3 6h18M3 18h18" />
            </svg>
          </button>
          <span className="text-sm font-medium">{t.dashboard}</span>
        </div>
        <div className="p-4 md:p-6">
          <Suspense fallback={<div className="space-y-4"><Skeleton className="h-8 w-48" /><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map(i => <Skeleton key={i} className="h-40 rounded-xl" />)}</div></div>}>
            <ErrorBoundary>
              <div key={pathname} className="animate-fade-in-up">
                {children}
              </div>
            </ErrorBoundary>
          </Suspense>
        </div>
      </main>
    </div>
  )
}