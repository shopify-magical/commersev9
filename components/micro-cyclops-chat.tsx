'use client'

import { useState, useRef, useEffect } from 'react'

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const SYSTEM_PROMPT = `You are MicroCyclops — the unified AI brain of ASEAN Marketplace.

CAPABILITIES:
• Products: Browse floral/plant catalog (Thai + English), check prices, stock, categories
• Sales: Find deals, compare prices, check Shopify/Shopee inventory
• Orders: Check order status, payment processing, shipping
• Security: Monitor threats, analyze alerts, compliance checks
• Analytics: Sales trends, inventory forecasting, cross-border insights
• Multi-currency: THB, IDR, MYR, SGD, VND, PHP + PromptPay QR payments
• ASEAN context: All 10 Southeast Asian countries supported

THAI SUPPORT: Understand and respond in Thai when users ask in Thai (e.g. "แนะนำดอกไม้" = recommend flowers, "ตรวจสอบคำสั่งซื้อ" = check order).

PERSONALITY: Friendly, knowledgeable, concise. Use emojis sparingly.
RESPONSE FORMAT: Direct answers. When showing data, use short structured lists not long paragraphs.`

export function MicroCyclopsChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: '👁 MicroCyclops here. Ask me about products, orders, deals, security — or anything marketplace.' },
  ])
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
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent: 'unified',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...messages.map(m => ({ role: m.role, content: m.content })),
            { role: 'user', content: input },
          ],
        }),
      })
      if (!res.ok) throw new Error('Failed')
      const reader = res.body?.getReader()
      if (!reader) throw new Error('No body')
      const decoder = new TextDecoder()
      let full = ''
      setMessages(prev => [...prev, { role: 'assistant', content: '' }])
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value, { stream: true })
        for (const line of chunk.split('\n').filter(l => l.startsWith('data: '))) {
          const data = line.slice(6)
          if (data === '[DONE]') continue
          try {
            const parsed = JSON.parse(data)
            const delta = parsed.choices?.[0]?.delta?.content || ''
            full += delta
            setMessages(prev => { const u = [...prev]; u[u.length - 1] = { role: 'assistant', content: full }; return u })
          } catch {}
        }
      }
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Error. Try again.' }])
    } finally { setLoading(false) }
  }

  return (
    <>
      {open && (
        <div className="fixed bottom-20 right-4 z-50 flex h-[500px] w-[380px] flex-col rounded-2xl border border-white/10 bg-[#0b0f16]/95 backdrop-blur-xl shadow-2xl shadow-cyan-500/5 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
            <span className="text-xs text-white/60 font-mono">👁 MicroCyclops</span>
            <button onClick={() => setOpen(false)} className="text-white/40 hover:text-white/80 text-sm">✕</button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin scrollbar-thumb-white/10">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-cyan-500/20 text-white border border-cyan-500/10'
                    : 'bg-white/5 text-white/80 border border-white/5'
                }`}>
                  {msg.content || (loading && i === messages.length - 1 ? '...' : '')}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <form onSubmit={handleSubmit} className="border-t border-white/5 p-3 flex gap-2">
            <input
              placeholder="Ask MicroCyclops..."
              value={input}
              onChange={e => setInput(e.target.value)}
              disabled={loading}
              className="flex-1 h-9 bg-white/5 border border-white/10 rounded-xl px-3 text-sm text-white/80 placeholder-white/30 outline-none focus:border-cyan-500/30 transition-colors"
            />
            <button type="submit" disabled={loading || !input.trim()}
              className="size-9 rounded-xl bg-gradient-to-br from-cyan-500/30 to-blue-600/30 border border-cyan-400/20 text-white/70 hover:text-white hover:border-cyan-400/40 transition-all flex items-center justify-center disabled:opacity-30"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 z-50 flex items-center justify-center gap-3 p-0 bg-transparent border-none shadow-none hover:scale-105 transition-all duration-300 cursor-pointer"
        style={{ background: 'none' }}
      >
        <div className="eye left relative" style={{ width: 48, height: 78, background: 'linear-gradient(145deg, #faf7f0, #eae5db)', borderRadius: '50%', boxShadow: '0 0 20px rgba(0,0,0,0.08), inset 0 3px 6px rgba(255,255,255,0.7), inset 0 -3px 4px rgba(0,0,0,0.03)', border: '1px solid rgba(255,255,245,0.4)' }}>
          <div className="pupil" style={{ position: 'absolute', width: 13, height: 24, background: 'radial-gradient(ellipse at center, #3f3e3a, #1e1c19)', borderRadius: '50%', bottom: 11, left: '50%', transform: 'translateX(-50%)', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.3), 0 0 4px rgba(0,0,0,0.15)', willChange: 'transform' }} />
        </div>
        <div className="eye right relative" style={{ width: 48, height: 78, background: 'linear-gradient(145deg, #faf7f0, #eae5db)', borderRadius: '50%', boxShadow: '0 0 20px rgba(0,0,0,0.08), inset 0 3px 6px rgba(255,255,255,0.7), inset 0 -3px 4px rgba(0,0,0,0.03)', border: '1px solid rgba(255,255,245,0.4)' }}>
          <div className="pupil" style={{ position: 'absolute', width: 13, height: 24, background: 'radial-gradient(ellipse at center, #3f3e3a, #1e1c19)', borderRadius: '50%', bottom: 11, left: '50%', transform: 'translateX(-50%)', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.3), 0 0 4px rgba(0,0,0,0.15)', willChange: 'transform' }} />
        </div>
      </button>
    </>
  )
}
