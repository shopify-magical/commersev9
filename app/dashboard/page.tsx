'use client'

import React, { useState, useRef, useEffect, Suspense } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { useAuth } from '@/hooks/use-auth'
import { ShoppingCart, Package, ShieldAlert, TrendingUp, Terminal, Sparkles, BarChart2, AlertTriangle } from 'lucide-react'

async function RenderAgentContent({ content }: { content: string }) {
  const { parseAgentContent } = await import('@/components/chat-inline-renderer')
  return <div className="space-y-2">{parseAgentContent(content)}</div>
}

type Agent = 'unified'

const quickActions = [
  { label: 'Show stats', icon: TrendingUp },
  { label: 'List orders', icon: ShoppingCart },
  { label: 'Security alerts', icon: ShieldAlert },
  { label: 'Product catalog', icon: Package },
]

const statCards = [
  { label: 'Total Revenue', value: '$12,847', change: '+12.5%', icon: BarChart2, color: 'text-green-500', bg: 'bg-green-500/10' },
  { label: 'Active Orders', value: '247', change: '+8.2%', icon: ShoppingCart, color: 'text-primary', bg: 'bg-primary/10' },
  { label: 'Active Products', value: '856', change: '+3.1%', icon: Package, color: 'text-amber-500', bg: 'bg-amber-500/10' },
  { label: 'Security Score', value: '94/100', change: '+2.0%', icon: ShieldAlert, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
]

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const suggestions = [
  'Show me my dashboard stats',
  'List recent orders',
  'Any security alerts?',
  'Show product catalog',
  'How many pending orders?',
  'Analyze latest security threats',
]

function StatCard({ label, value, change, icon: Icon, color, bg }: { label: string; value: string; change: string; icon: any; color: string; bg: string }) {
  const IconComp = Icon
  return (
    <Card className="border-border/60 bg-card/80 backdrop-blur-sm transition-shadow hover:shadow-md">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div className={`rounded-xl p-2 ${bg}`}>
            <IconComp className={`size-5 ${color}`} />
          </div>
          <Badge variant="outline" className={color.includes('green') ? 'text-green-600' : color.includes('primary') ? 'text-primary' : 'text-amber-600'}>
            {change}
          </Badge>
        </div>
        <p className="mt-3 text-2xl font-bold tracking-tight">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  )
}

export default function DashboardPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!loading) inputRef.current?.focus()
  }, [loading])

  useEffect(() => {
    if (messages.length === 0 && !authLoading && isAuthenticated) {
      setMessages([
        { role: 'assistant', content: `Welcome to your command center, ${user?.email?.split('@')[0] || 'merchant'}.\n\nI can help you manage orders, products, security, and analytics — all in one place.\n\nTry asking me something like "show stats" or "list recent orders".` },
      ])
    }
  }, [isAuthenticated, authLoading])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMsg: ChatMessage = { role: 'user', content: input }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent: 'unified',
          messages: [...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
        }),
      })

      if (!res.ok) throw new Error('Failed to get response')

      const reader = res.body?.getReader()
      if (!reader) throw new Error('No response body')

      const decoder = new TextDecoder()
      let fullContent = ''

      setMessages((prev) => [...prev, { role: 'assistant', content: '' }])

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n').filter((l) => l.startsWith('data: '))

        for (const line of lines) {
          const data = line.slice(6)
          if (data === '[DONE]') continue
          try {
            const parsed = JSON.parse(data)
            const delta = parsed.choices?.[0]?.delta?.content || ''
            fullContent += delta
            setMessages((prev) => {
              const updated = [...prev]
              updated[updated.length - 1] = { role: 'assistant', content: fullContent }
              return updated
            })
          } catch {}
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <Spinner className="mx-auto mb-4 size-8 text-primary" />
          <p className="text-sm text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Dashboard Header */}
      <div className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10">
                <Terminal className="size-5 text-primary" />
              </div>
              <div>
                <h1 className="text-lg font-bold tracking-tight">Command Center</h1>
                <p className="text-xs text-muted-foreground">Unified AI agent for orders, products, security & analytics</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="gap-1.5 text-xs bg-green-500/10 text-green-700 border-green-200 dark:bg-green-500/15 dark:text-green-400">
                <span className="size-2 rounded-full bg-green-500 animate-pulse" />
                Connected
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Stat Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          {statCards.map((stat, i) => (
            <div key={stat.label} className="animate-fade-in-up" style={{ animationDelay: `${i * 100}ms` }}>
              <StatCard {...stat} />
            </div>
          ))}
        </div>

        {/* AI Chat + Quick Stats */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Chat Panel */}
          <div className="lg:col-span-2">
            <Card className="border-border/60 bg-card/80 shadow-sm">
              <CardHeader className="pb-3 pt-5">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="size-4 text-primary" />
                  AI Command Center
                </CardTitle>
                <CardDescription>Ask about orders, products, security, and analytics</CardDescription>
              </CardHeader>
              <CardContent className="pb-3">
                <div className="flex-1 overflow-y-auto max-h-[400px] space-y-4 pb-4 pr-2">
                  {messages.map((msg, i) => {
                    const isUser = msg.role === 'user'
                    return (
                      <div key={i} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] space-y-1 ${isUser ? 'items-end' : 'items-start'}`}>
                          {!isUser && (
                            <div className="flex items-center gap-1.5 mb-1">
                              <div className="flex size-4 items-center justify-center rounded-full bg-primary/10">
                                <Sparkles className="size-2.5 text-primary" />
                              </div>
                              <span className="text-[10px] text-muted-foreground font-medium">AI Assistant</span>
                            </div>
                          )}
                          <div
                            className={`rounded-xl px-4 py-2.5 text-sm ${
                              isUser
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-muted/50 border border-border'
                            }`}
                          >
                            {msg.content === '' && loading ? (
                              <div className="flex items-center gap-2">
                                <Spinner className="size-3" />
                                <span className="text-xs text-muted-foreground">Thinking...</span>
                              </div>
                            ) : isUser ? (
                              <p className="whitespace-pre-wrap">{msg.content}</p>
                            ) : (
                              <Suspense fallback={<div className="h-4 w-32 bg-muted/50 rounded animate-pulse" />}>
                                <RenderAgentContent content={msg.content} />
                              </Suspense>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}

                  {messages.length <= 1 && (
                    <div className="space-y-2 animate-fade-in-up" style={{ animationDelay: '300ms' }}>
                      <p className="text-[10px] text-muted-foreground">Try asking:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {suggestions.map((s) => (
                          <Button
                            key={s}
                            variant="outline"
                            size="sm"
                            className="text-[10px] h-7 px-2"
                            onClick={() => { setInput(s); inputRef.current?.focus() }}
                          >
                            {s}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div ref={bottomRef} />
                </div>

                <form onSubmit={handleSubmit} className="flex gap-2 pt-3 border-t border-border/60 pt-4">
                  <Input
                    ref={inputRef}
                    placeholder="Ask anything... (e.g. 'show orders', 'security alerts', 'stats')"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    disabled={loading}
                    className="flex-1"
                  />
                  <Button type="submit" disabled={loading || !input.trim()} size="sm">
                    {loading ? <Spinner className="size-3" /> : 'Send'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="space-y-4">
            <Card className="border-border/60 bg-card/80 shadow-sm">
              <CardHeader className="pb-3 pt-5">
                <CardTitle className="text-base">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {quickActions.map((action, i) => (
                  <Button
                    key={action.label}
                    variant="outline"
                    className="w-full justify-start h-10 px-3"
                    onClick={() => { inputRef.current?.focus() }}
                  >
                    <action.icon className="mr-2 size-4" />
                    {action.label}
                  </Button>
                ))}
              </CardContent>
            </Card>

            {/* Alerts */}
            <Card className="border-border/60 bg-card/80 shadow-sm">
              <CardHeader className="pb-3 pt-5">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="size-4 text-warning" />
                  Recent Alerts
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3">
                  <p className="text-xs font-medium text-destructive">3 failed login attempts detected</p>
                  <p className="text-[10px] text-muted-foreground">from IP 103.45.xx.xx · 2h ago</p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                  <p className="text-xs font-medium text-amber-700">Low stock alert: 5 products below threshold</p>
                  <p className="text-[10px] text-muted-foreground">Review inventory levels</p>
                </div>
                <div className="rounded-lg border border-green-200 bg-green-50/50 p-3">
                  <p className="text-xs font-medium text-green-700">15 new orders in the last 24h</p>
                  <p className="text-[10px] text-muted-foreground">Revenue up 12.5% vs last week</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}