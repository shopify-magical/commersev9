import fs from 'fs'
import path from 'path'

const ALERTS_FILE = '/tmp/local-security-alerts.json'

export interface SecurityAlert {
  id: string
  type: 'log' | 'auth' | 'web' | 'network' | 'process' | 'file'
  message: string
  details: Record<string, unknown>
  timestamp: string
  severity: 'low' | 'medium' | 'high' | 'critical'
}

export interface SecurityMetrics {
  totalEvents: number
  threatsDetected: number
  alertsGenerated: number
  startTime: string
  uptimeMinutes: number
}

export function readAlerts(): SecurityAlert[] {
  try {
    if (!fs.existsSync(ALERTS_FILE)) return []
    const data = fs.readFileSync(ALERTS_FILE, 'utf8')
    return JSON.parse(data) as SecurityAlert[]
  } catch {
    return []
  }
}

export function getRecentAlerts(count = 20): SecurityAlert[] {
  const alerts = readAlerts()
  return alerts.slice(-count).reverse()
}

export function getAlertsBySeverity(severity: SecurityAlert['severity']): SecurityAlert[] {
  return readAlerts().filter((a) => a.severity === severity)
}

export function getMetrics(): SecurityMetrics {
  const alerts = readAlerts()
  const threats = alerts.filter((a) => a.severity === 'high' || a.severity === 'critical')
  const startTime = alerts.length > 0 ? alerts[0].timestamp : new Date().toISOString()
  const uptimeMinutes = Math.floor(
    (Date.now() - new Date(startTime).getTime()) / 60000
  )

  return {
    totalEvents: alerts.length,
    threatsDetected: threats.length,
    alertsGenerated: alerts.length,
    startTime,
    uptimeMinutes,
  }
}

export function clearAlerts(): void {
  try {
    fs.writeFileSync(ALERTS_FILE, '[]')
  } catch {}
}

// BizCommerz Agentic Engine Bridge Config
export const ENGINE_BRIDGE = {
  defaultUrl: process.env.BIZCOMMERZ_ENGINE_URL || 'http://127.0.0.1:8787',
  pollInterval: parseInt(process.env.POLL_INTERVAL || '15000'),
  nodeName: process.env.NODE_NAME || 'asean-marketplace',
  apiKey: process.env.BIZCOMMERZ_API_KEY || '',
  startCommand: 'npm run monitor:bridge',
}
