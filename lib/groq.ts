const GROQ_API = 'https://api.groq.com/openai/v1/chat/completions'

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface GroqConfig {
  model?: string
  temperature?: number
  maxTokens?: number
}

const defaultConfig: GroqConfig = {
  model: 'llama-3.3-70b-versatile',
  temperature: 0.7,
  maxTokens: 1024,
}

export async function chat(
  messages: ChatMessage[],
  config: GroqConfig = {}
) {
  const { model, temperature, maxTokens } = { ...defaultConfig, ...config }

  const res = await fetch(GROQ_API, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Groq API error ${res.status}: ${err}`)
  }

  const data = await res.json()
  return data.choices[0].message.content as string
}

export async function chatStream(
  messages: ChatMessage[],
  config: GroqConfig = {}
) {
  const { model, temperature, maxTokens } = { ...defaultConfig, ...config }

  const res = await fetch(GROQ_API, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: true,
    }),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Groq API error ${res.status}: ${err}`)
  }

  return res.body
}
