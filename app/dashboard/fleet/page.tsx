'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { FleetStatsCards } from '@/components/fleet/stats-cards'
import { VehicleList } from '@/components/fleet/equipment-list'
import { ActiveRoutesPanel } from '@/components/fleet/route-panel'
import { mockEquipment, mockRoutes } from '@/lib/fleet/mock-data'
import type { Equipment } from '@/lib/fleet/types'

const EquipmentMap = dynamic(() => import('@/components/fleet/equipment-map').then(m => ({ default: m.EquipmentMap })), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-secondary/50 flex items-center justify-center rounded-xl">
      <div className="text-sm text-muted-foreground">Loading map...</div>
    </div>
  ),
})

export default function FleetDashboardPage() {
  const [viewMode, setViewMode] = useState<'equipment' | 'routes'>('equipment')
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null)
  const [equipment, setEquipment] = useState<Equipment[]>(mockEquipment)
  const [loading, setLoading] = useState(false)

  const stats = {
    total: equipment.length,
    active: equipment.filter(e => e.status === 'active').length,
    idle: equipment.filter(e => e.status === 'idle').length,
    maintenance: equipment.filter(e => e.status === 'maintenance' || e.status === 'offline').length,
  }

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Fleet Tracking</h1>
          <p className="text-sm text-muted-foreground">Real-time vehicle & route monitoring</p>
        </div>
        <div className="flex gap-1 bg-secondary rounded-lg p-0.5">
          <button
            onClick={() => setViewMode('equipment')}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${viewMode === 'equipment' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Vehicles
          </button>
          <button
            onClick={() => setViewMode('routes')}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${viewMode === 'routes' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground hover:text-foreground'}`}
          >
            Routes
          </button>
        </div>
      </div>

      <FleetStatsCards stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1">
        <div className="lg:col-span-2 bg-card border border-border rounded-xl overflow-hidden min-h-[400px] lg:min-h-[500px]">
          <EquipmentMap
            equipment={equipment}
            routes={mockRoutes}
            selectedEquipment={selectedEquipment}
            onSelectEquipment={setSelectedEquipment}
            viewMode={viewMode}
          />
        </div>
        <div className="space-y-4">
          {viewMode === 'routes' ? (
            <ActiveRoutesPanel routes={mockRoutes} />
          ) : (
            <VehicleList
              equipment={equipment}
              routes={mockRoutes}
              selectedEquipment={selectedEquipment}
              onSelect={setSelectedEquipment}
              viewMode={viewMode}
            />
          )}
        </div>
      </div>
    </div>
  )
}
