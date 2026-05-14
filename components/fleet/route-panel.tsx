'use client'

import { MapPin, Truck, Clock, CheckCircle2, Circle, Package } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { FleetRoute } from '@/lib/fleet/types'

const stopIcons: Record<string, React.ReactNode> = {
  depot: <MapPin className="h-4 w-4 text-blue-600" />,
  pickup: <Package className="h-4 w-4 text-green-600" />,
  delivery: <Truck className="h-4 w-4 text-amber-600" />,
}

export function ActiveRoutesPanel({ routes }: { routes: FleetRoute[] }) {
  return (
    <div className="bg-card border border-border rounded-xl p-4">
      <h3 className="text-sm font-semibold mb-4">Active Routes</h3>
      <p className="text-xs text-muted-foreground mb-4">{routes.length} routes in progress</p>

      <div className="space-y-4">
        {routes.map(route => (
          <div key={route.id} className="bg-secondary/50 rounded-lg p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-primary" />
                <span className="font-medium text-sm">{route.truckName}</span>
              </div>
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                {route.status}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {route.driver}</span>
              <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> ETA {route.eta}</span>
              <span>{route.completedStops}/{route.totalStops} stops</span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Progress</span>
                <span className="font-medium">{route.completionPercent}%</span>
              </div>
              <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{ width: `${route.completionPercent}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              {route.stops.map(stop => (
                <div key={stop.id} className="flex items-center gap-2 text-xs">
                  {stop.completed
                    ? <CheckCircle2 className="h-3.5 w-3.5 text-green-500 shrink-0" />
                    : <Circle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  }
                  {stopIcons[stop.type]}
                  <span className={cn('flex-1', stop.completed ? 'text-muted-foreground line-through' : 'text-foreground')}>
                    {stop.name}
                  </span>
                  <span className="text-muted-foreground">{stop.eta}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-border">
        <h4 className="text-xs font-semibold text-muted-foreground mb-2">LEGEND</h4>
        <div className="grid grid-cols-2 gap-1.5 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><MapPin className="h-3 w-3 text-blue-600" /> Depot/Warehouse</span>
          <span className="flex items-center gap-1.5"><Package className="h-3 w-3 text-green-600" /> Pickup Point</span>
          <span className="flex items-center gap-1.5"><Truck className="h-3 w-3 text-amber-600" /> Delivery Point</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-green-500 rounded" /> Active Route</span>
        </div>
      </div>
    </div>
  )
}
