export interface Carrier {
  id: string
  name: string
  code: string
  type: string
  logo: string
  countries: string[]
  supported_services: { id: string; name: string; days: string }[]
  active: boolean
}

export interface RateOption {
  carrierId: string
  carrierName: string
  serviceId: string
  serviceName: string
  price: number
  currency: string
  estimatedDays: string
}

export interface Shipment {
  id: string
  orderId: string
  vendorId: string
  carrierId: string
  serviceLevel: string
  trackingNumber: string
  status: string
  sender: { name: string; address: string; phone: string; country: string }
  recipient: { name: string; address: string; phone: string; country: string; province: string; city: string; postalCode: string }
  package: { description: string; weightKg: number; lengthCm: number; widthCm: number; heightCm: number }
  estimatedCost: number
  actualCost: number
  currency: string
  estimatedDeliveryDate: string
  actualDeliveryDate: string
  pickedUpAt: string
  trackingEvents: TrackingEvent[]
  labelUrl: string
  waybillUrl: string
  createdAt: string
  updatedAt: string
}

export interface TrackingEvent {
  status: string
  location: string
  timestamp: string
  description: string
}

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787'

export async function getCarriers(country?: string): Promise<Carrier[]> {
  const params = country ? `?country=${country}` : ''
  const res = await fetch(`${BASE}/api/delivery/carriers${params}`, { cache: 'no-store' })
  if (!res.ok) return []
  const data = await res.json()
  return data.carriers || []
}

export async function getRates(params: {
  destCountry: string
  destProvince?: string
  destCity?: string
  weightKg: number
  lengthCm?: number
  widthCm?: number
  heightCm?: number
  declaredValue?: number
  currency?: string
}): Promise<RateOption[]> {
  const res = await fetch(`${BASE}/api/delivery/rates`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  if (!res.ok) return []
  const data = await res.json()
  return data.rates || []
}

export async function createShipment(params: {
  orderId?: string
  carrierId: string
  serviceLevel?: string
  recipientName: string
  recipientAddress: string
  recipientPhone: string
  recipientCountry: string
  recipientProvince: string
  recipientCity: string
  recipientPostalCode: string
  packageDescription: string
  packageWeightKg: number
  packageLengthCm?: number
  packageWidthCm?: number
  packageHeightCm?: number
  declaredValue?: number
}): Promise<{ success: boolean; shipment?: any; error?: string }> {
  const res = await fetch(`${BASE}/api/delivery/shipments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  return res.json()
}

export async function getShipments(params?: {
  status?: string
  vendorId?: string
  orderId?: string
}): Promise<Shipment[]> {
  const searchParams = new URLSearchParams()
  if (params?.status) searchParams.set('status', params.status)
  if (params?.vendorId) searchParams.set('vendor_id', params.vendorId)
  if (params?.orderId) searchParams.set('order_id', params.orderId)
  const qs = searchParams.toString()
  const res = await fetch(`${BASE}/api/delivery/shipments${qs ? `?${qs}` : ''}`, { cache: 'no-store' })
  if (!res.ok) return []
  const data = await res.json()
  return data.shipments || []
}

export async function getShipment(id: string): Promise<Shipment | null> {
  const res = await fetch(`${BASE}/api/delivery/shipments/${id}`, { cache: 'no-store' })
  if (!res.ok) return null
  const data = await res.json()
  return data.shipment || null
}

export async function updateShipmentStatus(
  id: string, status: string, location?: string, description?: string
): Promise<boolean> {
  const res = await fetch(`${BASE}/api/delivery/shipments/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, location, description }),
  })
  return res.ok
}

export async function trackShipment(trackingNumber: string): Promise<{
  status: string
  carrier: string
  estimatedDelivery: string
  actualDelivery: string
  events: TrackingEvent[]
  shipment?: Shipment
} | null> {
  const res = await fetch(`${BASE}/api/delivery/track/${trackingNumber}`, { cache: 'no-store' })
  if (!res.ok) return null
  return res.json()
}

// ASEAN country list for delivery
export const ASEAN_COUNTRIES = [
  { code: 'TH', name: 'Thailand', flag: '🇹🇭' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳' },
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬' },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭' },
  { code: 'LA', name: 'Laos', flag: '🇱🇦' },
  { code: 'MM', name: 'Myanmar', flag: '🇲🇲' },
  { code: 'KH', name: 'Cambodia', flag: '🇰🇭' },
  { code: 'BN', name: 'Brunei', flag: '🇧🇳' },
]

// Thai provinces for origin
export const THAI_PROVINCES = [
  'Bangkok', 'Chiang Mai', 'Chiang Rai', 'Khon Kaen', 'Nakhon Ratchasima',
  'Chon Buri', 'Rayong', 'Phuket', 'Surat Thani', 'Songkhla',
  'Ubon Ratchathani', 'Udon Thani', 'Nakhon Si Thammarat', 'Pattani', 'Yala',
]
