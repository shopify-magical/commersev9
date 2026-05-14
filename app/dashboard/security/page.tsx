'use client'

import { useState, Suspense } from 'react'
import useSWR from 'swr'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const fetcher = (url: string) => fetch(url).then(r => r.json())

interface Alert {
  id: string
  type: string
  message: string
  details: Record<string, unknown>
  timestamp: string
  severity: 'low' | 'medium' | 'high' | 'critical'
}

interface Metrics {
  totalEvents: number
  threatsDetected: number
  alertsGenerated: number
  uptimeMinutes: number
}

const severityColor: Record<string, 'default' | 'secondary' | 'warning' | 'destructive' | 'outline'> = {
  low: 'secondary',
  medium: 'warning',
  high: 'default',
  critical: 'destructive',
}

const typeIcons: Record<string, string> = {
  log: '📋',
  auth: '🔑',
  web: '🌐',
  network: '🔗',
  process: '⚙️',
  file: '📁',
}

export default function SecurityPage() {
  const [severityFilter, setSeverityFilter] = useState<string>('all')

  const { data: alerts = [], mutate: mutateAlerts } = useSWR<Alert[]>('/api/security/alerts', fetcher, {
    refreshInterval: 10000,
    revalidateOnFocus: true,
  })
  const { data: metrics = null } = useSWR<Metrics | null>('/api/security/metrics', fetcher, {
    refreshInterval: 10000,
    revalidateOnFocus: true,
  })

  async function clearAlerts() {
    await fetch('/api/security/alerts', { method: 'DELETE' })
    mutateAlerts([], false)
  }

  const filtered = severityFilter === 'all'
    ? alerts
    : alerts.filter((a) => a.severity === severityFilter)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">🛡️ Security Monitor</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => mutateAlerts()}>
            Refresh
          </Button>
          <Button variant="destructive" size="sm" onClick={clearAlerts}>
            Clear all
          </Button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Events</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{metrics?.totalEvents ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Threats Detected</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-destructive">{metrics?.threatsDetected ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{metrics?.alertsGenerated ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Uptime</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{metrics?.uptimeMinutes ?? 0}<span className="text-sm font-normal text-muted-foreground">m</span></p>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex flex-wrap gap-2">
        {['all', 'critical', 'high', 'medium', 'low'].map((s) => (
          <Button
            key={s}
            variant={severityFilter === s ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSeverityFilter(s)}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </Button>
        ))}
      </div>

      {/* Alerts */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Alerts</CardTitle>
        </CardHeader>
        <CardContent>
{filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              {severityFilter === 'all'
                ? 'No alerts yet. Start the security monitor to see events.'
                : `No ${severityFilter} severity alerts.`}
            </p>
          ) : (
            <div className="space-y-2">
              {filtered.map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-lg border p-3 text-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span>{typeIcons[alert.type] || '🔔'}</span>
                      <span className="font-medium truncate">{alert.message}</span>
                    </div>
                    <Badge variant={severityColor[alert.severity] || 'outline'} className="shrink-0">
                      {alert.severity}
                    </Badge>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{alert.type.toUpperCase()}</span>
                    <span>&middot;</span>
                    <span>{new Date(alert.timestamp).toLocaleString()}</span>
                  </div>
                  {alert.details && (
                    <pre className="mt-2 rounded bg-muted p-2 text-xs overflow-x-auto">
                      {JSON.stringify(alert.details, null, 2).slice(0, 500)}
                    </pre>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
