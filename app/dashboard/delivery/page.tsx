'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAuth, getAuthHeaders } from '@/hooks/use-auth'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useLanguage } from '@/contexts/language-context'
import { getShipments, updateShipmentStatus, trackShipment, ASEAN_COUNTRIES } from '@/app/lib/delivery'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Package, Truck, MapPin, Clock, Search } from 'lucide-react'
import type { Shipment, TrackingEvent } from '@/app/lib/delivery'

const STATUS_FLOW: Record<string, string[]> = {
  pending: ['cancelled', 'picked_up'],
  picked_up: ['in_transit', 'cancelled'],
  in_transit: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

const statusColor: Record<string, 'warning' | 'secondary' | 'default' | 'success' | 'destructive' | 'outline'> = {
  pending: 'warning',
  picked_up: 'secondary',
  in_transit: 'default',
  out_for_delivery: 'default',
  delivered: 'success',
  cancelled: 'destructive',
}

const statusIcons: Record<string, string> = {
  pending: '📦',
  picked_up: '📬',
  in_transit: '🚚',
  out_for_delivery: '🚛',
  delivered: '✅',
  cancelled: '❌',
}

export default function DashboardDeliveryPage() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('ALL')
  const [trackingInput, setTrackingInput] = useState('')
  const [trackingResult, setTrackingResult] = useState<{ status: string; carrier: string; events: TrackingEvent[] } | null>(null)
  const [showCreate, setShowCreate] = useState(false)

  const fetchShipments = useCallback(async () => {
    try {
      const params: any = {}
      if (filter !== 'ALL') params.status = filter
      const data = await getShipments(params)
      setShipments(data)
    } catch (err) {
      console.error('Error fetching shipments:', err)
    } finally {
      setLoading(false)
    }
  }, [filter])

  useEffect(() => { fetchShipments() }, [fetchShipments])

  const handleStatusUpdate = async (id: string, status: string) => {
    const ok = await updateShipmentStatus(id, status)
    if (ok) fetchShipments()
  }

  const handleTrack = async () => {
    if (!trackingInput.trim()) return
    const result = await trackShipment(trackingInput.trim())
    if (result) {
      setTrackingResult({ status: result.status, carrier: result.carrier, events: result.events })
    }
  }

  const filtered = filter === 'ALL'
    ? shipments
    : shipments.filter(s => s.status === filter)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Delivery & Logistics</h1>
          <p className="text-sm text-muted-foreground">Manage shipments, track packages, and monitor deliveries</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-input bg-background px-3 py-1.5">
            <Search className="size-4 text-muted-foreground" />
            <input
              placeholder="Track by number..."
              value={trackingInput}
              onChange={e => setTrackingInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleTrack()}
              className="w-40 bg-transparent text-sm outline-none"
            />
          </div>
          <Button onClick={() => setShowCreate(true)} className="gap-2">
            <Package className="size-4" /> New Shipment
          </Button>
        </div>
      </div>

      {/* Status filter chips */}
      <div className="flex flex-wrap gap-2">
        {['ALL', 'pending', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled'].map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === s
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-accent'
            }`}
          >
            {s === 'ALL' ? 'All' : `${statusIcons[s] || '📦'} ${s.replace(/_/g, ' ')}`}
          </button>
        ))}
      </div>

      {trackingResult && (
        <Card className="border-primary/30">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Truck className="size-4" /> Tracking: {trackingInput}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Badge variant={statusColor[trackingResult.status] || 'outline'}>
                  {trackingResult.status.replace(/_/g, ' ')}
                </Badge>
                <span className="text-xs text-muted-foreground">{trackingResult.carrier}</span>
              </div>
              <div className="relative ml-2 space-y-4">
                {trackingResult.events.map((ev, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="relative flex flex-col items-center">
                      <div className={`size-2.5 rounded-full border-2 ${
                        i === 0 ? 'border-primary bg-primary' : 'border-muted-foreground/30 bg-background'
                      }`} />
                      {i < trackingResult.events.length - 1 && (
                        <div className="mt-1 w-px flex-1 bg-border" />
                      )}
                    </div>
                    <div className="pb-4">
                      <p className="text-sm font-medium">{ev.description || ev.status}</p>
                      {ev.location && (
                        <p className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="size-3" /> {ev.location}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        <Clock className="mr-1 inline size-3" />
                        {new Date(ev.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Shipment list */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1,2,3].map(i => (
            <Card key={i} className="animate-pulse"><CardContent className="h-32" /></Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Package className="mb-2 size-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No shipments found</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => setShowCreate(true)}>
              Create your first shipment
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(shipment => (
            <Card key={shipment.id} className="hover:border-primary/30 transition-colors">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <Badge variant={statusColor[shipment.status] || 'outline'}>
                    {statusIcons[shipment.status] || '📦'} {shipment.status.replace(/_/g, ' ')}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{shipment.trackingNumber || '—'}</span>
                </div>
                <CardTitle className="text-sm font-medium mt-1">
                  {shipment.recipient.name || shipment.recipient.city || 'Unknown'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <p className="flex items-center gap-1">
                    <MapPin className="size-3" /> {shipment.recipient.city}, {shipment.recipient.country}
                  </p>
                  <p className="flex items-center gap-1">
                    <Package className="size-3" /> {shipment.package.weightKg}kg · {shipment.package.description || 'N/A'}
                  </p>
                  {shipment.estimatedDeliveryDate && (
                    <p className="flex items-center gap-1">
                      <Clock className="size-3" /> ETA: {new Date(shipment.estimatedDeliveryDate).toLocaleDateString()}
                    </p>
                  )}
                  <div className="flex items-center gap-2 pt-2">
                    {STATUS_FLOW[shipment.status]?.map(nextStatus => (
                      <Button
                        key={nextStatus}
                        size="sm"
                        variant="outline"
                        onClick={() => handleStatusUpdate(shipment.id, nextStatus)}
                      >
                        {nextStatus === 'cancelled' ? 'Cancel' : nextStatus.replace(/_/g, ' ')}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Shipment Dialog */}
      <CreateShipmentDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        onCreated={fetchShipments}
      />
    </div>
  )
}

function CreateShipmentDialog({
  open, onOpenChange, onCreated,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onCreated: () => void
}) {
  const [form, setForm] = useState({
    recipientName: '',
    recipientAddress: '',
    recipientPhone: '',
    recipientCountry: 'TH',
    recipientProvince: '',
    recipientCity: '',
    recipientPostalCode: '',
    packageDescription: '',
    packageWeightKg: '1',
  })
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8787'}/api/delivery/shipments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          packageWeightKg: parseFloat(form.packageWeightKg),
        }),
      })
      if (res.ok) {
        onCreated()
        onOpenChange(false)
        setForm({
          recipientName: '', recipientAddress: '', recipientPhone: '',
          recipientCountry: 'TH', recipientProvince: '', recipientCity: '',
          recipientPostalCode: '', packageDescription: '', packageWeightKg: '1',
        })
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Shipment</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Recipient Name</Label>
              <Input value={form.recipientName} onChange={e => setForm(p => ({...p, recipientName: e.target.value}))} required />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={form.recipientPhone} onChange={e => setForm(p => ({...p, recipientPhone: e.target.value}))} required />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Address</Label>
            <Input value={form.recipientAddress} onChange={e => setForm(p => ({...p, recipientAddress: e.target.value}))} required />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Country</Label>
              <select
                value={form.recipientCountry}
                onChange={e => setForm(p => ({...p, recipientCountry: e.target.value}))}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              >
                {ASEAN_COUNTRIES.map(c => (
                  <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label>Province</Label>
              <Input value={form.recipientProvince} onChange={e => setForm(p => ({...p, recipientProvince: e.target.value}))} />
            </div>
            <div className="space-y-2">
              <Label>City</Label>
              <Input value={form.recipientCity} onChange={e => setForm(p => ({...p, recipientCity: e.target.value}))} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Postal Code</Label>
            <Input value={form.recipientPostalCode} onChange={e => setForm(p => ({...p, recipientPostalCode: e.target.value}))} />
          </div>
          <hr className="border-border/60" />
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Package Description</Label>
              <Input value={form.packageDescription} onChange={e => setForm(p => ({...p, packageDescription: e.target.value}))} />
            </div>
            <div className="space-y-2">
              <Label>Weight (kg)</Label>
              <Input type="number" step="0.1" min="0.1" value={form.packageWeightKg} onChange={e => setForm(p => ({...p, packageWeightKg: e.target.value}))} required />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Shipment'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
