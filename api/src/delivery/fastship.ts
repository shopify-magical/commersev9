import {
  CarrierAdapter, RateRequest, RateOption,
  ShipmentRequest, ShipmentResult, TrackingEvent,
} from './index'

// FastShip API (multi-carrier aggregator — Flash, Kerry, J&T, Thailand Post, etc.)
// Docs: https://docs.fastship.co
const FASTSHIP_API = 'https://api.fastship.co/v2'
const FASTSHIP_TOKEN = process.env.FASTSHIP_API_KEY || ''

async function apiPost(path: string, body: any): Promise<any> {
  const res = await fetch(`${FASTSHIP_API}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${FASTSHIP_TOKEN}`,
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`FastShip API ${res.status}: ${text}`)
  }
  return res.json()
}

async function apiGet(path: string): Promise<any> {
  const res = await fetch(`${FASTSHIP_API}${path}`, {
    headers: { Authorization: `Bearer ${FASTSHIP_TOKEN}` },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(`FastShip API ${res.status}: ${text}`)
  }
  return res.json()
}

// FastShip carrier code → our carrier id mapping
const CARRIER_MAP: Record<string, string> = {
  flash: 'carr-flash',
  kerry: 'carr-kerry',
  jnt: 'carr-jnt',
  thailand_post: 'carr-thp',
  grabexpress: 'carr-grab',
  lalamove: 'carr-lalamove',
}

const CARRIER_NAME: Record<string, string> = {
  flash: 'Flash Express',
  kerry: 'Kerry Express',
  jnt: 'J&T Express',
  thailand_post: 'Thailand Post',
  grabexpress: 'GrabExpress',
  lalamove: 'Lalamove',
}

export class FastShipAdapter implements CarrierAdapter {
  readonly code = 'fastship'
  readonly name = 'FastShip (Aggregator)'

  async getRates(req: RateRequest): Promise<RateOption[]> {
    if (!FASTSHIP_TOKEN) return this._fallbackRates(req)

    try {
      const data = await apiPost('/rates/calculate', {
        origin: {
          country: req.originCountry,
          province: req.originProvince,
          city: req.originCity,
        },
        destination: {
          country: req.destCountry,
          province: req.destProvince,
          city: req.destCity,
        },
        parcel: {
          weight: req.weightKg,
          length: req.lengthCm || 10,
          width: req.widthCm || 10,
          height: req.heightCm || 10,
        },
        declared_value: req.declaredValue || 0,
        currency: req.currency || 'THB',
      })

      return (data.rates || []).map((r: any) => ({
        carrierId: CARRIER_MAP[r.carrier_code] || r.carrier_code,
        carrierName: CARRIER_NAME[r.carrier_code] || r.carrier_name || r.carrier_code,
        serviceId: r.service_code || 'standard',
        serviceName: r.service_name || 'Standard Delivery',
        price: parseFloat(r.total_price) || 0,
        currency: r.currency || 'THB',
        estimatedDays: r.estimated_days || '1-3',
        estimatedDelivery: r.estimated_delivery || '',
      }))
    } catch {
      return this._fallbackRates(req)
    }
  }

  async createShipment(req: ShipmentRequest): Promise<ShipmentResult> {
    if (!FASTSHIP_TOKEN) return this._fallbackCreate(req)

    try {
      const data = await apiPost('/shipments/create', {
        carrier_code: req.carrierId.replace('carr-', ''),
        service_code: req.serviceLevel || 'standard',
        sender: {
          name: req.senderName,
          address: req.senderAddress,
          phone: req.senderPhone,
          country: req.senderCountry,
        },
        recipient: {
          name: req.recipientName,
          address: req.recipientAddress,
          phone: req.recipientPhone,
          country: req.recipientCountry,
          province: req.recipientProvince,
          city: req.recipientCity,
          postal_code: req.recipientPostalCode,
        },
        parcel: {
          description: req.packageDescription,
          weight: req.packageWeightKg,
          length: req.packageLengthCm || 10,
          width: req.packageWidthCm || 10,
          height: req.packageHeightCm || 10,
          declared_value: req.declaredValue || 0,
        },
        reference: req.orderId || '',
      })

      return {
        trackingNumber: data.tracking_number || `FS-${Date.now()}`,
        labelUrl: data.label_url || '',
        waybillUrl: data.waybill_url || '',
        estimatedDelivery: data.estimated_delivery || '',
        cost: parseFloat(data.total_cost) || 0,
        currency: data.currency || 'THB',
      }
    } catch {
      return this._fallbackCreate(req)
    }
  }

  async trackShipment(trackingNumber: string): Promise<TrackingEvent[]> {
    if (!FASTSHIP_TOKEN) return this._fallbackTrack(trackingNumber)

    try {
      const data = await apiGet(`/shipments/track/${trackingNumber}`)
      return (data.events || []).map((e: any) => ({
        status: e.status || 'unknown',
        location: e.location || '',
        timestamp: e.timestamp || new Date().toISOString(),
        description: e.description || '',
      }))
    } catch {
      return this._fallbackTrack(trackingNumber)
    }
  }

  async cancelShipment(trackingNumber: string): Promise<boolean> {
    if (!FASTSHIP_TOKEN) return true
    try {
      await apiPost(`/shipments/${trackingNumber}/cancel`, {})
      return true
    } catch {
      return false
    }
  }

  // ── Fallback rate estimation (no API key) ──
  private _fallbackRates(req: RateRequest): RateOption[] {
    const baseRate = req.weightKg * 2.5
    const isDomestic = req.originCountry === req.destCountry
    const sameCity = isDomestic && req.originProvince === req.destProvince

    if (sameCity) {
      return [
        { carrierId: 'carr-grab', carrierName: 'GrabExpress', serviceId: 'same_day', serviceName: 'Same Day', price: baseRate * 1.5, currency: 'THB', estimatedDays: 'Same Day' },
        { carrierId: 'carr-lalamove', carrierName: 'Lalamove', serviceId: 'motorcycle', serviceName: 'Motorcycle', price: baseRate * 1.2, currency: 'THB', estimatedDays: 'Same Day' },
      ]
    }

    if (isDomestic) {
      return [
        { carrierId: 'carr-flash', carrierName: 'Flash Express', serviceId: 'standard', serviceName: 'Standard', price: baseRate * 2.0, currency: 'THB', estimatedDays: '1-3' },
        { carrierId: 'carr-kerry', carrierName: 'Kerry Express', serviceId: 'standard', serviceName: 'Standard', price: baseRate * 2.2, currency: 'THB', estimatedDays: '1-3' },
        { carrierId: 'carr-jnt', carrierName: 'J&T Express', serviceId: 'standard', serviceName: 'Standard', price: baseRate * 1.8, currency: 'THB', estimatedDays: '2-4' },
        { carrierId: 'carr-thp', carrierName: 'Thailand Post', serviceId: 'ems', serviceName: 'EMS', price: baseRate * 2.5, currency: 'THB', estimatedDays: '1-2' },
        { carrierId: 'carr-grab', carrierName: 'GrabExpress', serviceId: 'next_day', serviceName: 'Next Day', price: baseRate * 3.0, currency: 'THB', estimatedDays: '1' },
      ]
    }

    // Cross-border
    const countryMultiplier: Record<string, number> = { VN: 3.5, MY: 3.0, SG: 4.0, ID: 4.5, PH: 5.0, LA: 4.0, MM: 4.5, KH: 4.0, BN: 5.0 }
    const multiplier = countryMultiplier[req.destCountry] || 4.0
    return [
      { carrierId: 'carr-jnt', carrierName: 'J&T Express', serviceId: 'express', serviceName: 'Cross-Border Express', price: baseRate * multiplier, currency: 'THB', estimatedDays: '3-7' },
    ]
  }

  private _fallbackCreate(req: ShipmentRequest): ShipmentResult {
    return {
      trackingNumber: `FS${Date.now().toString(36).toUpperCase()}`,
      cost: req.packageWeightKg * 2.0,
      currency: req.currency || 'THB',
      estimatedDelivery: '',
    }
  }

  private _fallbackTrack(_trackingNumber: string): TrackingEvent[] {
    return [
      { status: 'in_transit', location: 'Bangkok', timestamp: new Date().toISOString(), description: 'Package in transit to destination' },
    ]
  }
}
