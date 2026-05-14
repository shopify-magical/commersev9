'use client'

import { Truck, Activity, AlertTriangle, Wrench } from 'lucide-react'
import type { FleetStats } from '@/lib/fleet/types'

export function FleetStatsCards({ stats }: { stats: FleetStats }) {
  const cards = [
    { label: 'Total Vehicles', value: stats.total, icon: Truck, color: 'text-primary', bg: 'bg-primary/10' },
    { label: 'Active', value: stats.active, icon: Activity, color: 'text-green-600', bg: 'bg-green-100' },
    { label: 'Idle', value: stats.idle, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-100' },
    { label: 'In Service', value: stats.maintenance, icon: Wrench, color: 'text-red-600', bg: 'bg-red-100' },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
      {cards.map(c => (
        <div key={c.label} className="bg-card border border-border rounded-xl p-3 lg:p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs lg:text-sm text-muted-foreground">{c.label}</p>
              <p className="text-xl lg:text-2xl font-bold mt-1">{c.value}</p>
            </div>
            <div className={`p-2 lg:p-3 rounded-lg ${c.bg}`}>
              <c.icon className={`h-4 w-4 lg:h-5 lg:w-5 ${c.color}`} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
