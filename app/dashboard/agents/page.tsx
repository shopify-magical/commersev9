'use client'

import { useState, useRef, useEffect, Suspense } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'

type Agent = 'manager' | 'sales' | 'security'

const agents: { id: Agent; label: string; description: string; color: string }[] = [
  { id: 'manager', label: 'Manager Agent', description: 'Helps manage orders, products, and analytics', color: 'bg-indigo-600' },
  { id: 'sales', label: 'Sales Agent', description: 'Helps customers find products and complete purchases', color: 'bg-emerald-600' },
  { id: 'security', label: 'Security Analyst', description: 'Analyzes security alerts and threats', color: 'bg-red-600' },
]

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export default function AgentsPage() {
  const [activeAgent, setActiveAgent] = useState<Agent>('manager')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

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
          agent: activeAgent,
          messages: [...messages, userMsg].map((m) => ({ role: m.role, content: m.content })),
        }),
      })

      if (!res.ok) {
        throw new Error('Failed to get response')
      }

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
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <Suspense fallback={<div className="flex h-[calc(100vh-8rem)] items-center justify-center"><Spinner className="size-6" /></div>}>
      <div className="flex h-[calc(100vh-8rem)] gap-6">
      {/* Agent selector sidebar */}
      <div className="w-56 shrink-0 space-y-3">
        <h2 className="text-sm font-medium text-muted-foreground">AI Agents</h2>
        {agents.map((agent) => (
          <button
            key={agent.id}
            onClick={() => { setActiveAgent(agent.id); setMessages([]) }}
            className={`w-full rounded-lg border p-3 text-left transition-colors ${
              activeAgent === agent.id
                ? 'border-primary bg-accent'
                : 'border-border hover:bg-accent/50'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className={`h-2 w-2 rounded-full ${agent.color}`} />
              <span className="text-sm font-medium">{agent.label}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{agent.description}</p>
          </button>
        ))}
      </div>

      {/* Chat area */}
      <Card className="flex flex-1 flex-col">
        <CardHeader className="border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <div className={`h-2 w-2 rounded-full ${agents.find((a) => a.id === activeAgent)?.color}`} />
            <CardTitle className="text-sm">{agents.find((a) => a.id === activeAgent)?.label}</CardTitle>
            <Badge variant="outline" className="ml-auto text-xs">{loading ? 'Thinking...' : 'Ready'}</Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-1 flex-col p-0">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center gap-4">
                <p className="text-sm text-muted-foreground">
                  {activeAgent === 'manager' && 'Ask me about orders, products, and analytics.'}
                  {activeAgent === 'sales' && 'Ask me about products, payments, and customer questions.'}
                  {activeAgent === 'security' && 'Ask me about security alerts, threats, and log analysis.'}
                </p>
                {activeAgent === 'security' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      try {
                        const res = await fetch('/api/security/alerts?limit=10')
                        const data = await res.json()
                        const alertText = (data as Array<{ severity: string; type: string; message: string; timestamp: string }>).map((a) =>
                          `[${a.severity.toUpperCase()}] ${a.type}: ${a.message} (${new Date(a.timestamp).toLocaleString()})`
                        ).join('\n')
                        setMessages([
                          {
                            role: 'user',
                            content: `Analyze these security alerts:\n\`\`\`\n${alertText || 'No recent alerts.'}\n\`\`\``,
                          },
                        ])
                        setTimeout(() => {
                          document.querySelector('form')?.requestSubmit()
                        }, 100)
                      } catch {}
                    }}
                  >
                    Load recent alerts for analysis
                  </Button>
                )}
              </div>
            )}
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-xl px-4 py-2 text-sm ${
                    msg.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t p-4 flex gap-2">
            <Input
              placeholder="Type your message..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
/>
             <Button type="submit" disabled={loading || !input.trim()}>
               Send
             </Button>
           </form>
</CardContent>
       </Card>
     </div>
   </Suspense>
  )
}
