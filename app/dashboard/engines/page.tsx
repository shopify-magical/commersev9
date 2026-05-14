'use client'

import React, { useState, Suspense } from 'react'
import useSWR from 'swr'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { useAuth, getAuthHeaders } from '@/hooks/use-auth'
import { useWebSocket } from '@/hooks/use-websocket'
import { can, type Role } from '@/lib/rbac/permissions'
import {
  Cpu, Activity, Box, Play, Square, RefreshCw, Plus, Settings, BarChart3,
  Globe, FileText, Server, Clock, Zap, AlertTriangle, MessageSquare, Shield, ShoppingCart
} from 'lucide-react'

type EngineStatus = 'idle' | 'deploying' | 'running' | 'stopped' | 'failed' | 'decommissioned'
type EngineType = 'chat' | 'analytics' | 'security' | 'sales' | 'manager' | 'custom'

interface Engine {
  id: string
  name: string
  type: EngineType
  status: EngineStatus
  version: string
  description: string
  createdAt: string
  tags: string[]
  config: Record<string, unknown>
}

const statusColor: Record<string, string> = {
  running: 'bg-green-500',
  idle: 'bg-gray-400',
  deploying: 'bg-blue-500 animate-pulse',
  stopped: 'bg-red-400',
  failed: 'bg-red-600',
  decommissioned: 'bg-gray-600',
}

const typeIcons: Record<string, React.ElementType> = {
  chat: MessageSquare,
  analytics: BarChart3,
  security: Shield,
  sales: ShoppingCart,
  manager: Settings,
  custom: Box,
}

const fetcher = async (url: string) => {
  const headers = getAuthHeaders()
  const res = await fetch(url, { headers })
  if (!res.ok) throw new Error('Failed to fetch')
  return res.json()
}

export default function EnginesPage() {
  const { user } = useAuth()
  const { status: wsStatus } = useWebSocket()
  const [showCreate, setShowCreate] = useState(false)
  const [newEngine, setNewEngine] = useState({ name: '', type: 'chat' as EngineType, description: '' })
  const permission = can(user?.role as Role | undefined)

  const { data, error, isLoading, mutate } = useSWR(
    user ? '/api/engines' : null,
    fetcher,
    {
      dedupingInterval: 5000,
      focusThrottleInterval: 30000,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
    }
  )

  const engines: Engine[] = data?.engines || []

  async function handleAction(engineId: string, action: string) {
    try {
      const headers = { ...getAuthHeaders(), 'Content-Type': 'application/json' }
      await fetch(`/api/engines/${engineId}/deploy`, {
        method: 'POST', headers,
        body: JSON.stringify({ action }),
      })
      mutate()
    } catch {}
  }

  async function handleCreate() {
    if (!newEngine.name.trim()) return
    try {
      const headers = { ...getAuthHeaders(), 'Content-Type': 'application/json' }
      await fetch('/api/engines', {
        method: 'POST', headers,
        body: JSON.stringify(newEngine),
      })
      setNewEngine({ name: '', type: 'chat', description: '' })
      setShowCreate(false)
      mutate()
    } catch {}
  }

  if (!user) return <div className="flex flex-1 items-center justify-center"><Spinner className="size-6" /></div>

  return (
    <Suspense fallback={<div className="flex items-center justify-center py-12"><Spinner className="size-6" /></div>}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Agentic Engines</h1>
            <p className="text-sm text-muted-foreground">Manage your AI agent lifecycle</p>
          </div>
          <div className="flex items-center gap-3">
            <Badge variant={wsStatus === 'connected' ? 'secondary' : 'outline'} className="gap-1.5">
              <span className={`size-1.5 rounded-full ${wsStatus === 'connected' ? 'bg-green-500' : 'bg-gray-400'} ${wsStatus === 'connecting' ? 'animate-pulse' : ''}`} />
              {wsStatus === 'connected' ? 'Live' : wsStatus === 'connecting' ? 'Connecting' : 'Offline'}
            </Badge>
            {permission('create', 'engines') && (
              <Button size="sm" onClick={() => setShowCreate(!showCreate)}>
                <Plus className="size-4 mr-1" /> New Engine
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => mutate()}>
              <RefreshCw className="size-4 mr-1" /> Refresh
            </Button>
          </div>
        </div>

        {showCreate && (
          <div className="animate-fade-in-up">
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Name</label>
                    <Input placeholder="Engine name" value={newEngine.name} onChange={e => setNewEngine({ ...newEngine, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Type</label>
                    <select className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm" value={newEngine.type} onChange={e => setNewEngine({ ...newEngine, type: e.target.value as EngineType })}>
                      <option value="chat">Chat</option>
                      <option value="analytics">Analytics</option>
                      <option value="security">Security</option>
                      <option value="sales">Sales</option>
                      <option value="manager">Manager</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div className="flex items-end gap-2">
                    <Button size="sm" onClick={handleCreate} disabled={!newEngine.name.trim()}>Create</Button>
                    <Button variant="ghost" size="sm" onClick={() => setShowCreate(false)}>Cancel</Button>
                  </div>
                </div>
                <Input placeholder="Description (optional)" value={newEngine.description} onChange={e => setNewEngine({ ...newEngine, description: e.target.value })} />
              </CardContent>
            </Card>
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-40 rounded-xl" />)}
          </div>
        ) : error ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-sm text-destructive">Failed to load engines.</p>
            </CardContent>
          </Card>
        ) : engines.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Box className="size-12 text-muted-foreground/30 mb-4" />
              <p className="text-sm text-muted-foreground">No engines yet. Create your first AI agent.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {engines.map((engine, i) => {
              const Icon = typeIcons[engine.type] || Box
              return (
                <div
                  key={engine.id}
                  className="animate-fade-in-up"
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <Card className="group">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Icon className="size-4" />
                          </div>
                          <div>
                            <CardTitle className="text-sm">{engine.name}</CardTitle>
                            <p className="text-xs text-muted-foreground">{engine.type} · v{engine.version}</p>
                          </div>
                        </div>
                        <div className={`size-2 rounded-full ${statusColor[engine.status]}`} />
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-xs text-muted-foreground line-clamp-2">{engine.description || 'No description'}</p>
                      <div className="flex flex-wrap gap-1">
                        {engine.tags?.map(t => <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>)}
                      </div>
                      <div className="flex gap-1 pt-1">
                        {engine.status === 'running' && (
                          <Button variant="outline" size="sm" className="text-xs" onClick={() => handleAction(engine.id, 'stop')}>
                            <Square className="size-3 mr-1" /> Stop
                          </Button>
                        )}
                        {engine.status === 'stopped' && (
                          <Button variant="outline" size="sm" className="text-xs" onClick={() => handleAction(engine.id, 'start')}>
                            <Play className="size-3 mr-1" /> Start
                          </Button>
                        )}
                        {engine.status === 'idle' && permission('deploy', 'engines') && (
                          <Button variant="outline" size="sm" className="text-xs" onClick={() => handleAction(engine.id, 'deploy')}>
                            <Zap className="size-3 mr-1" /> Deploy
                          </Button>
                        )}
                        <Button variant="ghost" size="sm" className="text-xs">
                          <Settings className="size-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Suspense>
  )
}
