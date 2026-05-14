'use client'

import { Search, Fuel } from 'lucide-react'
import { Input } from '@/components/ui/input'
import type { Equipment, FleetRoute } from '@/lib/fleet/types'
import { statusColors } from '@/lib/fleet/types'
import { cn } from '@/lib/utils'

interface VehicleListProps {
  equipment: Equipment[]
  routes: FleetRoute[]
  selectedEquipment: Equipment | null
  onSelect: (eq: Equipment) => void
  viewMode: 'equipment' | 'routes'
}

export function VehicleList({ equipment, routes, selectedEquipment, onSelect, viewMode }: VehicleListProps) {
  return (
    <div className="bg-card border border-border rounded-xl p-4 h-full overflow-auto">
      <h3 className="text-sm font-semibold mb-3">
        {viewMode === 'equipment' ? 'Fleet Vehicles' : 'Route Vehicles'}
      </h3>
      <div className="space-y-2">
        {equipment.map(eq => (
          <button
            key={eq.id}
            onClick={() => onSelect(eq)}
            className={cn(
              'w-full text-left p-3 rounded-lg transition-colors border',
              selectedEquipment?.id === eq.id
                ? 'bg-primary/5 border-primary/30'
                : 'bg-secondary/30 border-transparent hover:bg-secondary/50'
            )}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-medium text-sm">{eq.name}</span>
              <span className="text-xs" style={{ color: statusColors[eq.status] }}>{eq.status}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{eq.operator}</span>
              <span className="flex items-center gap-1"><Fuel className="h-3 w-3" /> {eq.fuelLevel}%</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
