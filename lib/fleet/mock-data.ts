import { Equipment, FleetRoute } from './types'

export const mockEquipment: Equipment[] = [
  { id: 'TRK-001', name: 'Truck 001', type: 'truck', status: 'active', location: { lat: 13.7563, lng: 100.5018, province: 'Bangkok', site: 'Central Warehouse' }, operator: 'Somchai', fuelLevel: 85, hoursOperated: 1240, lastMaintenance: '2026-04-10', nextMaintenance: '2026-06-10', speed: 65, engineTemp: 88 },
  { id: 'TRK-002', name: 'Truck 002', type: 'truck', status: 'active', location: { lat: 13.8242, lng: 100.5142, province: 'Bangkok', site: 'Northern Route' }, operator: 'Prasert', fuelLevel: 72, hoursOperated: 980, lastMaintenance: '2026-03-22', nextMaintenance: '2026-05-22', speed: 55, engineTemp: 85 },
  { id: 'TRK-003', name: 'Truck 003', type: 'truck', status: 'idle', location: { lat: 13.6900, lng: 100.6000, province: 'Samut Prakan', site: 'Depot' }, operator: 'Anchalee', fuelLevel: 45, hoursOperated: 2100, lastMaintenance: '2026-04-15', nextMaintenance: '2026-07-15', speed: 0, engineTemp: 45 },
  { id: 'TRK-004', name: 'Truck 004', type: 'truck', status: 'maintenance', location: { lat: 13.7200, lng: 100.4800, province: 'Bangkok', site: 'Service Center' }, operator: 'Somsak', fuelLevel: 15, hoursOperated: 3200, lastMaintenance: '2026-05-01', nextMaintenance: '2026-05-01', speed: 0, engineTemp: 30 },
  { id: 'DRN-001', name: 'Drone Alpha', type: 'drone', status: 'active', location: { lat: 13.9100, lng: 100.4000, province: 'Pathum Thani', site: 'Field A' }, operator: 'Auto', fuelLevel: 60, hoursOperated: 340, lastMaintenance: '2026-04-20', nextMaintenance: '2026-05-20', speed: 25, engineTemp: 42 },
  { id: 'DRN-002', name: 'Drone Beta', type: 'drone', status: 'offline', location: { lat: 13.8000, lng: 100.5500, province: 'Bangkok', site: 'Charging Station' }, operator: 'Auto', fuelLevel: 5, hoursOperated: 280, lastMaintenance: '2026-04-18', nextMaintenance: '2026-05-18', speed: 0, engineTemp: 25 },
]

export const mockRoutes: FleetRoute[] = [
  {
    id: 'RT-001',
    truckName: 'Truck 001',
    driver: 'Somchai',
    status: 'in-progress',
    stops: [
      { id: 'S1', type: 'depot', name: 'Central Warehouse', address: '42 Sukhumvit Rd, Bangkok', lat: 13.7563, lng: 100.5018, eta: '08:00', completed: true },
      { id: 'S2', type: 'pickup', name: 'Rubber Farm A', address: '15 Farm Rd, Chonburi', lat: 13.3611, lng: 100.9847, eta: '09:15', completed: true },
      { id: 'S3', type: 'pickup', name: 'Rubber Farm B', address: '88 Plantation Dr, Rayong', lat: 12.6820, lng: 101.2750, eta: '10:30', completed: false },
      { id: 'S4', type: 'delivery', name: 'Processing Plant', address: '200 Industrial Est, Samut Prakan', lat: 13.5900, lng: 100.6200, eta: '12:00', completed: false },
    ],
    completedStops: 2,
    totalStops: 4,
    eta: '10:30',
    completionPercent: 65,
  },
  {
    id: 'RT-002',
    truckName: 'Truck 002',
    driver: 'Prasert',
    status: 'in-progress',
    stops: [
      { id: 'S5', type: 'depot', name: 'Northern Depot', address: '100 Phahonyothin Rd, Bangkok', lat: 13.8242, lng: 100.5142, eta: '08:30', completed: true },
      { id: 'S6', type: 'pickup', name: 'Rubber Farm C', address: '55 Farm Ln, Ayutthaya', lat: 14.3532, lng: 100.5688, eta: '10:00', completed: false },
      { id: 'S7', type: 'delivery', name: 'Export Hub', address: '30 Logistics Pk, Pathum Thani', lat: 13.9600, lng: 100.5500, eta: '11:30', completed: false },
    ],
    completedStops: 1,
    totalStops: 3,
    eta: '11:00',
    completionPercent: 40,
  },
]
