'use client'

import { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Search, Loader2, Truck } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import type { Equipment, EquipmentStatus, FleetRoute } from '@/lib/fleet/types'
import { statusColors } from '@/lib/fleet/types'

function createMarkerIcon(status: EquipmentStatus, isRoute: boolean = false): L.DivIcon {
  const color = statusColors[status] || '#22c55e'
  const size = isRoute ? 28 : 32
  return L.divIcon({
    html: `<svg width="${size}" height="${size + 8}" viewBox="0 0 32 40"><path d="M16 0C7.164 0 0 7.164 0 16c0 10.667 16 24 16 24s16-13.333 16-24C32 7.164 24.836 0 16 0z" fill="${color}" stroke="#fff" stroke-width="2"/><circle cx="16" cy="14" r="8" fill="rgba(255,255,255,0.3)"/><circle cx="16" cy="14" r="5" fill="#fff"/></svg>`,
    className: 'custom-marker',
    iconSize: [size, size + 8],
    iconAnchor: [size / 2, size + 8],
    popupAnchor: [0, -(size + 8)],
  })
}

function createStopIcon(type: string): L.DivIcon {
  const colors: Record<string, string> = { depot: '#3b82f6', pickup: '#22c55e', delivery: '#f59e0b' }
  const color = colors[type] || '#6b7280'
  return L.divIcon({
    html: `<svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="${color}" stroke="#fff" stroke-width="2"/></svg>`,
    className: 'route-stop-marker',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  })
}

interface EquipmentMapProps {
  equipment: Equipment[]
  routes: FleetRoute[]
  selectedEquipment: Equipment | null
  onSelectEquipment: (eq: Equipment) => void
  viewMode: 'equipment' | 'routes'
}

export function EquipmentMap({ equipment, routes, selectedEquipment, onSelectEquipment, viewMode }: EquipmentMapProps) {
  const [mounted, setMounted] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markersRef = useRef<L.Marker[]>([])
  const polylinesRef = useRef<L.Polyline[]>([])

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    if (!mounted || !containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current, {
      center: [13.8, 100.5],
      zoom: 7,
      zoomControl: true,
      scrollWheelZoom: true,
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)
    mapRef.current = map
    return () => { map.remove(); mapRef.current = null; markersRef.current = []; polylinesRef.current = [] }
  }, [mounted])

  const renderMarkers = useCallback(() => {
    const map = mapRef.current
    if (!map) return

    markersRef.current.forEach(m => { m.remove(); m.off() })
    polylinesRef.current.forEach(p => p.remove())
    markersRef.current = []
    polylinesRef.current = []

    if (viewMode === 'routes') {
      routes.forEach(route => {
        const points: [number, number][] = route.stops.map(s => [s.lat, s.lng])
        if (points.length > 1) {
          const polyline = L.polyline(points, {
            color: route.status === 'in-progress' ? '#22c55e' : '#6b7280',
            weight: 3,
            dashArray: route.status === 'in-progress' ? '10, 5' : undefined,
          }).addTo(map)
          polylinesRef.current.push(polyline)
        }
        route.stops.forEach(stop => {
          const m = L.marker([stop.lat, stop.lng], { icon: createStopIcon(stop.type) })
            .addTo(map)
            .bindPopup(`<b>${stop.name}</b><br/>${stop.type}<br/>ETA: ${stop.eta}`)
          markersRef.current.push(m)
        })
      })
    } else {
      equipment.forEach(eq => {
        const m = L.marker([eq.location.lat, eq.location.lng], { icon: createMarkerIcon(eq.status) })
          .addTo(map)
          .bindPopup(`<div style="min-width:180px;padding:4px"><h3 style="font-weight:600;font-size:14px;margin-bottom:4px">${eq.name}</h3><p style="font-size:12px;color:#666">${eq.operator} · ${eq.status}</p><p style="font-size:12px;color:#666">Fuel: ${eq.fuelLevel}%</p></div>`)
        m.on('click', () => onSelectEquipment(eq))
        markersRef.current.push(m)
      })
    }
  }, [equipment, routes, viewMode, onSelectEquipment])

  useEffect(() => { renderMarkers() }, [renderMarkers])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedEquipment) return
    const t = setTimeout(() => map.flyTo([selectedEquipment.location.lat, selectedEquipment.location.lng], 10, { duration: 1 }), 100)
    return () => clearTimeout(t)
  }, [selectedEquipment])

  const filteredEquipment = useMemo(() => {
    if (!searchQuery.trim() || viewMode !== 'equipment') return equipment
    const q = searchQuery.toLowerCase()
    return equipment.filter(eq => eq.name.toLowerCase().includes(q) || eq.id.toLowerCase().includes(q) || eq.operator.toLowerCase().includes(q))
  }, [searchQuery, equipment, viewMode])

  if (!mounted) {
    return <div className="h-full w-full bg-secondary/50 flex items-center justify-center rounded-xl"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
  }

  return (
    <div className="h-full w-full relative rounded-xl overflow-hidden">
      <div className="absolute top-4 left-4 z-10 bg-background rounded-lg shadow-lg border border-border p-3 space-y-2 min-w-[200px]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input type="text" placeholder="Search vehicles..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-9 h-9 text-sm" />
        </div>
        <div className="flex gap-2">
          {viewMode === 'equipment' && <span className="text-xs text-muted-foreground">{filteredEquipment.length} vehicles</span>}
          {viewMode === 'routes' && <span className="text-xs text-muted-foreground">{routes.length} active routes</span>}
        </div>
      </div>
      <div ref={containerRef} className="h-full w-full" />
    </div>
  )
}
