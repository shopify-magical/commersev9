#!/usr/bin/env node

const fs = require('fs')

const ALERTS_FILE = '/tmp/local-security-alerts.json'
const ENGINE_URL = process.env.BIZCOMMERZ_ENGINE_URL || 'http://127.0.0.1:8787'
const MARKET_URL = process.env.MARKETPLACE_URL || 'http://localhost:3000'
const API_KEY = process.env.BIZCOMMERZ_API_KEY || ''
const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL || '15000')
const BATCH_SIZE = parseInt(process.env.BATCH_SIZE || '50')
const NODE_NAME = process.env.NODE_NAME || 'asean-marketplace'
const NODE_TYPE = process.env.NODE_TYPE || 'nextjs'

let lastAlertCount = 0
let lastReadTime = 0
let engineAvailable = false

function log(level, msg) {
  const ts = new Date().toISOString()
  const fn = level === 'error' ? console.error : console.log
  fn(`[${ts}] [${level.toUpperCase()}] ${msg}`)
}

async function fetchEngine(url, method, body) {
  const headers = { 'Content-Type': 'application/json' }
  if (API_KEY) headers['X-API-Key'] = API_KEY
  try {
    const res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(5000),
    })
    engineAvailable = true
    return res
  } catch {
    engineAvailable = false
    return null
  }
}

function readLocalAlerts() {
  try {
    if (!fs.existsSync(ALERTS_FILE)) return []
    return JSON.parse(fs.readFileSync(ALERTS_FILE, 'utf8'))
  } catch { return [] }
}

async function pollMarketAlerts() {
  try {
    const res = await fetch(`${MARKET_URL}/api/security/alerts`, {
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return []
    const data = await res.json()
    return Array.isArray(data) ? data : []
  } catch { return [] }
}

async function forwardNewEvents(events) {
  if (events.length === 0) return
  for (let i = 0; i < events.length; i += BATCH_SIZE) {
    const batch = events.slice(i, i + BATCH_SIZE)
    const res = await fetchEngine(`${ENGINE_URL}/api/v1/security/events/batch`, 'POST', { events: batch })
    if (res && res.ok) {
      log('info', `Forwarded ${batch.length} security events`)
    } else {
      log('warn', `Failed to forward events (HTTP ${res ? res.status : 'timeout'})`)
    }
  }
}

async function forwardPerformance(component, operation, duration, success, metadata) {
  const res = await fetchEngine(`${ENGINE_URL}/api/v1/performance`, 'POST', {
    component, operation, duration, success, metadata,
  })
  if (res && res.ok) {
    log('debug', `Metric: ${component}/${operation} (${duration}ms)`)
  }
}

async function checkHealth() {
  const res = await fetch(`${ENGINE_URL}/api/v1/health`, {
    signal: AbortSignal.timeout(3000),
  }).catch(() => null)
  if (res && res.ok) {
    if (!engineAvailable) log('info', 'Engine is now reachable')
    engineAvailable = true
    return await res.json()
  }
  if (engineAvailable) log('warn', 'Engine unreachable')
  engineAvailable = false
  return null
}

async function sendHeartbeat() {
  const health = await checkHealth()
  if (!health) return
  await forwardPerformance(NODE_NAME, 'heartbeat', 0, true, {
    nodeType: NODE_TYPE,
    engineStatus: health.status || 'unknown',
    uptime: process.uptime(),
  })
}

function alertToEvent(alert) {
  return {
    id: alert.id || `alert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: alert.type || 'security_alert',
    source: NODE_NAME,
    timestamp: alert.timestamp || new Date().toISOString(),
    data: {
      message: alert.message || '',
      severity: alert.severity || 'low',
      details: alert.details || alert.data || {},
    },
  }
}

async function monitor() {
  log('info', `Bridge started: ${NODE_NAME} -> ${ENGINE_URL}`)
  log('info', `Market: ${MARKET_URL}, Poll: ${POLL_INTERVAL}ms`)

  const health = await checkHealth()
  if (health) log('info', `Engine connected: ${health.service} (${health.status})`)
  else log('warn', 'Engine not reachable — will retry')

  await forwardNewEvents([{
    id: `startup-${Date.now()}`,
    type: 'bridge_startup',
    source: NODE_NAME,
    timestamp: new Date().toISOString(),
    data: { message: `${NODE_NAME} monitoring bridge started`, nodeType: NODE_TYPE },
  }])

  setInterval(async () => {
    try {
      const alerts = readLocalAlerts()
      if (alerts.length > lastAlertCount) {
        await forwardNewEvents(alerts.slice(lastAlertCount).map(alertToEvent))
        lastAlertCount = alerts.length
      }

      const marketAlerts = await pollMarketAlerts()
      if (marketAlerts.length > 0) {
        await forwardNewEvents(marketAlerts.slice(0, 10).map(alertToEvent))
      }

      if (Math.floor(Date.now() / 30000) > Math.floor(lastReadTime / 30000)) {
        await sendHeartbeat()
      }

      lastReadTime = Date.now()
    } catch (err) {
      log('error', `Monitor cycle error: ${err.message || String(err)}`)
    }
  }, POLL_INTERVAL)
}

monitor()
