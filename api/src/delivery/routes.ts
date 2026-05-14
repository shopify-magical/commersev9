import { Hono } from 'hono'
import { eq, and, sql } from 'drizzle-orm'
import { db } from '../db'
import { carriers, shipments } from '../db/schema'
import { getAdapter, getAllAdapters, registerAdapter, FastShipAdapter } from './index'

registerAdapter(new FastShipAdapter())

const app = new Hono()

function mapShipment(row: any) {
  return {
    id: row.id,
    orderId: row.order_id,
    vendorId: row.vendor_id,
    carrierId: row.carrier_id,
    serviceLevel: row.service_level,
    trackingNumber: row.tracking_number,
    status: row.status,
    sender: { name: row.sender_name, address: row.sender_address, phone: row.sender_phone, country: row.sender_country },
    recipient: { name: row.recipient_name, address: row.recipient_address, phone: row.recipient_phone, country: row.recipient_country, province: row.recipient_province, city: row.recipient_city, postalCode: row.recipient_postal_code },
    package: { description: row.package_description, weightKg: row.package_weight_kg, lengthCm: row.package_length_cm, widthCm: row.package_width_cm, heightCm: row.package_height_cm },
    estimatedCost: row.estimated_cost,
    actualCost: row.actual_cost,
    currency: row.currency,
    estimatedDeliveryDate: row.estimated_delivery_date,
    actualDeliveryDate: row.actual_delivery_date,
    pickedUpAt: row.picked_up_at,
    trackingEvents: typeof row.tracking_events === 'string' ? JSON.parse(row.tracking_events) : (row.tracking_events || []),
    labelUrl: row.label_url,
    waybillUrl: row.waybill_url,
    metadata: typeof row.metadata === 'string' ? JSON.parse(row.metadata) : (row.metadata || {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

app.get('/carriers', async c => {
  const country = c.req.query('country') || ''
  try {
    const rows = country
      ? await db.select().from(carriers).where(and(eq(carriers.active, true), sql`${country} = ANY(${carriers.countries})`)).orderBy(carriers.name)
      : await db.select().from(carriers).where(eq(carriers.active, true)).orderBy(carriers.name)
    return c.json({ success: true, carriers: rows })
  } catch (e) {
    return c.json({ error: 'Failed to fetch carriers', detail: String(e) }, 500)
  }
})

app.post('/rates', async c => {
  try {
    const body = await c.req.json() as any
    if (!body.destCountry || !body.weightKg) {
      return c.json({ error: 'destCountry and weightKg are required' }, 400)
    }
    const allRates: any[] = []
    for (const adapter of getAllAdapters()) {
      try {
        const rates = await adapter.getRates({
          originCountry: body.originCountry || 'TH',
          originProvince: body.originProvince || 'Bangkok',
          originCity: body.originCity || 'Bangkok',
          destCountry: body.destCountry,
          destProvince: body.destProvince || '',
          destCity: body.destCity || '',
          weightKg: body.weightKg,
          lengthCm: body.lengthCm,
          widthCm: body.widthCm,
          heightCm: body.heightCm,
          declaredValue: body.declaredValue,
          currency: body.currency || 'THB',
        })
        allRates.push(...rates)
      } catch { /* skip */ }
    }
    const carrierRows = await db.select().from(carriers).where(and(eq(carriers.active, true), sql`${body.destCountry} = ANY(${carriers.countries})`))
    for (const carrier of carrierRows) {
      const services = typeof carrier.supportedServices === 'string' ? JSON.parse(carrier.supportedServices) : (carrier.supportedServices || [])
      const already = new Set(allRates.map(r => r.carrierId))
      if (!already.has(carrier.id)) {
        for (const svc of services) {
          allRates.push({ carrierId: carrier.id, carrierName: carrier.name, serviceId: svc.id, serviceName: svc.name, price: body.weightKg * 2.5, currency: 'THB', estimatedDays: svc.days || '1-3' })
        }
      }
    }
    return c.json({ success: true, rates: allRates, count: allRates.length, currency: 'THB' })
  } catch (e) {
    return c.json({ error: 'Failed to calculate rates', detail: String(e) }, 500)
  }
})

app.post('/shipments', async c => {
  try {
    const body = await c.req.json() as any
    if (!body.recipientName || !body.recipientAddress || !body.carrierId || !body.packageWeightKg) {
      return c.json({ error: 'recipientName, recipientAddress, carrierId, and packageWeightKg are required' }, 400)
    }
    const carrier = await db.select().from(carriers).where(eq(carriers.id, body.carrierId)).then(r => r[0])
    if (!carrier) return c.json({ error: 'Carrier not found' }, 404)
    const adapter = getAdapter('fastship')
    let trackingResult = { trackingNumber: '', labelUrl: '', waybillUrl: '', estimatedDelivery: '', cost: body.packageWeightKg * 2.5, currency: body.currency || 'THB' }
    if (adapter) {
      try {
        const ar = await adapter.createShipment({
          carrierId: body.carrierId, serviceLevel: body.serviceLevel || 'standard', orderId: body.orderId,
          senderName: body.senderName || 'ASEAN Marketplace', senderAddress: body.senderAddress || 'Bangkok, Thailand',
          senderPhone: body.senderPhone || '', senderCountry: body.senderCountry || 'TH',
          recipientName: body.recipientName, recipientAddress: body.recipientAddress,
          recipientPhone: body.recipientPhone || '', recipientCountry: body.recipientCountry || 'TH',
          recipientProvince: body.recipientProvince || '', recipientCity: body.recipientCity || '',
          recipientPostalCode: body.recipientPostalCode || '', packageDescription: body.packageDescription || '',
          packageWeightKg: body.packageWeightKg, packageLengthCm: body.packageLengthCm,
          packageWidthCm: body.packageWidthCm, packageHeightCm: body.packageHeightCm,
          declaredValue: body.declaredValue, currency: body.currency || 'THB',
        })
        trackingResult = { trackingNumber: ar.trackingNumber || '', labelUrl: ar.labelUrl || '', waybillUrl: ar.waybillUrl || '', estimatedDelivery: ar.estimatedDelivery || '', cost: ar.cost || body.packageWeightKg * 2.5, currency: ar.currency || body.currency || 'THB' }
      } catch { /* use fallback */ }
    }
    const [shipment] = await db.insert(shipments).values({
      orderId: body.orderId || null, vendorId: body.vendorId || '', carrierId: body.carrierId,
      serviceLevel: body.serviceLevel || 'standard', trackingNumber: trackingResult.trackingNumber, status: 'pending',
      senderName: body.senderName || 'ASEAN Marketplace', senderAddress: body.senderAddress || '',
      senderPhone: body.senderPhone || '', senderCountry: body.senderCountry || 'TH',
      recipientName: body.recipientName, recipientAddress: body.recipientAddress,
      recipientPhone: body.recipientPhone || '', recipientCountry: body.recipientCountry || 'TH',
      recipientProvince: body.recipientProvince || '', recipientCity: body.recipientCity || '',
      recipientPostalCode: body.recipientPostalCode || '', packageDescription: body.packageDescription || '',
      packageWeightKg: body.packageWeightKg, packageLengthCm: body.packageLengthCm || 0,
      packageWidthCm: body.packageWidthCm || 0, packageHeightCm: body.packageHeightCm || 0,
      estimatedCost: trackingResult.cost, currency: trackingResult.currency,
      estimatedDeliveryDate: trackingResult.estimatedDelivery ? new Date(trackingResult.estimatedDelivery) : null,
      labelUrl: trackingResult.labelUrl || '', waybillUrl: trackingResult.waybillUrl || '',
      metadata: JSON.stringify(body.metadata || {}),
    }).returning()
    return c.json({ success: true, shipment: { id: shipment.id, trackingNumber: trackingResult.trackingNumber, estimatedCost: trackingResult.cost, currency: trackingResult.currency, labelUrl: trackingResult.labelUrl, waybillUrl: trackingResult.waybillUrl } }, 201)
  } catch (e) { return c.json({ error: 'Failed to create shipment', detail: String(e) }, 500) }
})

app.get('/shipments', async c => {
  try {
    const status = c.req.query('status')
    const vendorId = c.req.query('vendor_id')
    const orderId = c.req.query('order_id')
    const conditions = []
    if (status) conditions.push(eq(shipments.status, status))
    if (vendorId) conditions.push(eq(shipments.vendorId, vendorId))
    if (orderId) conditions.push(eq(shipments.orderId, orderId))
    const where = conditions.length ? and(...conditions) : undefined
    const rows = await db.select({ s: shipments, cn: carriers.name }).from(shipments).leftJoin(carriers, eq(carriers.id, shipments.carrierId)).where(where).orderBy(sql`s.created_at DESC`)
    return c.json({ success: true, count: rows.length, shipments: rows.map(r => ({ ...mapShipment(r.s), carrierName: r.cn })) })
  } catch (e) { return c.json({ error: 'Failed to fetch shipments', detail: String(e) }, 500) }
})

app.get('/shipments/:id', async c => {
  try {
    const row = await db.select({ s: shipments, cn: carriers.name }).from(shipments).leftJoin(carriers, eq(carriers.id, shipments.carrierId)).where(eq(shipments.id, c.req.param('id'))).then(r => r[0])
    if (!row) return c.json({ error: 'Shipment not found' }, 404)
    return c.json({ success: true, shipment: { ...mapShipment(row.s), carrierName: row.cn } })
  } catch (e) { return c.json({ error: 'Failed to fetch shipment', detail: String(e) }, 500) }
})

app.patch('/shipments/:id/status', async c => {
  try {
    const { id } = c.req.param()
    const { status, location, description } = await c.req.json() as any
    if (!status) return c.json({ error: 'Missing status' }, 400)
    const existing = await db.select({ trackingEvents: shipments.trackingEvents }).from(shipments).where(eq(shipments.id, id)).then(r => r[0])
    if (!existing) return c.json({ error: 'Shipment not found' }, 404)
    const events = typeof existing.trackingEvents === 'string' ? JSON.parse(existing.trackingEvents) : (existing.trackingEvents || [])
    const now = new Date()
    events.push({ status, location: location || '', timestamp: now.toISOString(), description: description || status })
    const updateData: any = { status, trackingEvents: JSON.stringify(events), updatedAt: now }
    if (status === 'delivered') updateData.actualDeliveryDate = now
    if (status === 'picked_up') updateData.pickedUpAt = now
    await db.update(shipments).set(updateData).where(eq(shipments.id, id))
    return c.json({ success: true, trackingEvents: events })
  } catch (e) { return c.json({ error: 'Failed to update shipment status', detail: String(e) }, 500) }
})

app.get('/track/:trackingNumber', async c => {
  try {
    const { trackingNumber } = c.req.param()
    const row = await db.select({ s: shipments, code: carriers.code, name: carriers.name }).from(shipments).leftJoin(carriers, eq(carriers.id, shipments.carrierId)).where(eq(shipments.trackingNumber, trackingNumber)).then(r => r[0])
    if (!row) return c.json({ error: 'Shipment not found' }, 404)
    let adapterEvents: any[] = []
    const adapter = getAdapter('fastship')
    if (adapter && row.s.trackingNumber) { try { adapterEvents = await adapter.trackShipment(row.s.trackingNumber) } catch { /* use stored */ } }
    const storedEvents = typeof row.s.trackingEvents === 'string' ? JSON.parse(row.s.trackingEvents) : (row.s.trackingEvents || [])
    return c.json({ success: true, trackingNumber, carrier: row.name || '', status: row.s.status, estimatedDelivery: row.s.estimatedDeliveryDate, actualDelivery: row.s.actualDeliveryDate, events: adapterEvents.length > 0 ? adapterEvents : storedEvents, shipment: mapShipment(row.s) })
  } catch (e) { return c.json({ error: 'Failed to track shipment', detail: String(e) }, 500) }
})

app.post('/webhook/:carrier', async c => {
  try {
    const carrier = c.req.param('carrier')
    const body = await c.req.json() as any
    const trackingNumber = body.tracking_number || body.trackingNumber || body.awb || ''
    const status = body.status || body.event || ''
    if (!trackingNumber || !status) return c.json({ error: 'Missing tracking_number or status' }, 400)
    const shipment = await db.select().from(shipments).where(eq(shipments.trackingNumber, trackingNumber)).then(r => r[0])
    if (!shipment) return c.json({ error: 'Shipment not found' }, 404)
    const now = new Date()
    const events = typeof shipment.trackingEvents === 'string' ? JSON.parse(shipment.trackingEvents) : (shipment.trackingEvents || [])
    events.push({ status, location: body.location || '', timestamp: now.toISOString(), description: body.description || body.message || status, source: carrier })
    const updateData: any = { status, trackingEvents: JSON.stringify(events), updatedAt: now }
    if (status === 'delivered') updateData.actualDeliveryDate = now
    if (status === 'picked_up') updateData.pickedUpAt = now
    await db.update(shipments).set(updateData).where(eq(shipments.id, shipment.id))
    return c.json({ success: true, received: true })
  } catch (e) { return c.json({ error: 'Webhook processing failed', detail: String(e) }, 500) }
})

export default app
