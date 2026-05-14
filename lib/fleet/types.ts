export type EquipmentStatus = 'active' | 'idle' | 'maintenance' | 'offline'

export interface Equipment {
  id: string
  name: string
  type: string
  status: EquipmentStatus
  location: { lat: number; lng: number; province: string; site: string }
  operator: string
  fuelLevel: number
  hoursOperated: number
  lastMaintenance: string
  nextMaintenance: string
  speed: number
  engineTemp: number
}

export const statusColors: Record<EquipmentStatus, string> = {
  active: '#22c55e',
  idle: '#f59e0b',
  maintenance: '#ef4444',
  offline: '#6b7280',
}

export interface RouteStop {
  id: string
  type: 'depot' | 'pickup' | 'delivery'
  name: string
  address: string
  lat: number
  lng: number
  eta: string
  completed: boolean
}

export interface FleetRoute {
  id: string
  truckName: string
  driver: string
  status: 'in-progress' | 'completed' | 'scheduled'
  stops: RouteStop[]
  completedStops: number
  totalStops: number
  eta: string
  completionPercent: number
}

export interface FleetStats {
  total: number
  active: number
  idle: number
  maintenance: number
}
