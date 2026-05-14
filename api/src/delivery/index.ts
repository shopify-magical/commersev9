// ── Carrier Adapter Interface ──

export interface RateRequest {
  originCountry: string
  originProvince: string
  originCity: string
  destCountry: string
  destProvince: string
  destCity: string
  weightKg: number
  lengthCm?: number
  widthCm?: number
  heightCm?: number
  declaredValue?: number
  currency?: string
}

export interface RateOption {
  carrierId: string
  carrierName: string
  serviceId: string
  serviceName: string
  price: number
  currency: string
  estimatedDays: string
  estimatedDelivery?: string
}

export interface TrackingEvent {
  status: string
  location: string
  timestamp: string
  description: string
}

export interface ShipmentRequest {
  carrierId: string
  serviceLevel: string
  orderId?: string
  senderName: string
  senderAddress: string
  senderPhone: string
  senderCountry: string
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
  currency?: string
}

export interface ShipmentResult {
  trackingNumber: string
  labelUrl?: string
  waybillUrl?: string
  estimatedDelivery?: string
  cost: number
  currency: string
}

export interface CarrierAdapter {
  readonly code: string
  readonly name: string
  getRates(req: RateRequest): Promise<RateOption[]>
  createShipment(req: ShipmentRequest): Promise<ShipmentResult>
  trackShipment(trackingNumber: string): Promise<TrackingEvent[]>
  cancelShipment(trackingNumber: string): Promise<boolean>
}

// ── Registry ──
const adapters = new Map<string, CarrierAdapter>()

export function registerAdapter(adapter: CarrierAdapter): void {
  adapters.set(adapter.code, adapter)
}

export function getAdapter(code: string): CarrierAdapter | undefined {
  return adapters.get(code)
}

export function getAllAdapters(): CarrierAdapter[] {
  return Array.from(adapters.values())
}

export { FastShipAdapter } from './fastship'
