import { GeoCoord, InventoryFreshness } from '../types/partbridge';

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function haversineKm(a: GeoCoord, b: GeoCoord): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  // Multiply by 1.25 road winding factor for Nagpur industrial corridors
  return Number((R * c * 1.25).toFixed(1));
}

export function estimateDeliveryMinutes(distanceKm: number, avgResponseMins: number): number {
  // Base dispatch prep + road travel at ~28 km/h average urban industrial speed
  const prepMins = Math.max(8, Math.round(avgResponseMins * 0.7));
  const travelMins = Math.round((distanceKm / 28) * 60);
  return Math.max(15, prepMins + travelMins);
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (diffMs < 60_000) return 'Just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatElapsedTimer(startIso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(startIso).getTime()) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function freshnessBadgeMeta(status: InventoryFreshness): {
  label: string;
  tone: 'green' | 'amber' | 'red' | 'slate';
} {
  switch (status) {
    case 'Recently confirmed':
      return { label: 'Recently confirmed', tone: 'green' };
    case 'Confirmation required':
      return { label: 'Confirmation required', tone: 'amber' };
    case 'Outdated':
      return { label: 'Outdated (>14d)', tone: 'red' };
    case 'Out of stock':
      return { label: 'Out of stock', tone: 'slate' };
  }
}
