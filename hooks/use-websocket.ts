'use client'

import { useEffect, useRef, useState, useCallback } from 'react'

type WsMessage = {
  type: 'engine_update' | 'metric' | 'alert' | 'deploy_status'
  payload: unknown
}

type WsStatus = 'connecting' | 'connected' | 'disconnected' | 'error'

export function useWebSocket(url?: string) {
  const [status, setStatus] = useState<WsStatus>('disconnected')
  const [lastMessage, setLastMessage] = useState<WsMessage | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const listenersRef = useRef<((msg: WsMessage) => void)[]>([])
  const connectRef = useRef<() => void>(() => {})

  const connect = useCallback(() => {
    const wsUrl = url || `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/api/ws`
    setStatus('connecting')
    const ws = new WebSocket(wsUrl)
    wsRef.current = ws

    ws.onopen = () => setStatus('connected')
    ws.onclose = () => {
      setStatus('disconnected')
      wsRef.current = null
      setTimeout(() => connectRef.current(), 3000)
    }
    ws.onerror = () => setStatus('error')
    ws.onmessage = (event) => {
      try {
        const msg: WsMessage = JSON.parse(event.data)
        setLastMessage(msg)
        listenersRef.current.forEach(fn => fn(msg))
      } catch {}
    }
  }, [url])

  useEffect(() => {
    connectRef.current = connect
  }, [connect])

  useEffect(() => {
    connect()
    return () => { wsRef.current?.close() }
  }, [connect])

  const send = useCallback((msg: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg))
    }
  }, [])

  const subscribe = useCallback((fn: (msg: WsMessage) => void) => {
    listenersRef.current.push(fn)
    return () => { listenersRef.current = listenersRef.current.filter(f => f !== fn) }
  }, [])

  return { status, lastMessage, send, subscribe }
}
