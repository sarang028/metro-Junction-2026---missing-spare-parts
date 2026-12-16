import React, { Suspense, lazy, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Factory,
  MapPin,
  PackageCheck,
  Search,
  Siren,
  TrendingDown,
  Truck,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePartBridge } from '../context/PartBridgeContext';
import { INDUSTRIAL_AREA_META } from '../data/nagpurDataset';
import { IndustrialArea } from '../types/partbridge';
import { formatElapsedTimer, formatINR, formatRelativeTime, haversineKm } from '../utils/geoAndFormat';
import { UrgencyBadge, WorkflowStatusBadge } from '../components/BadgePrimitives';

const FactoryDigitalTwin3D = lazy(() =>
  import('../components/three/FactoryDigitalTwin3D').then((m) => ({
    default: m.FactoryDigitalTwin3D,
  }))
);

export const FactoryDashboardPage: React.FC = () => {
  const {
    activeFactory,
    suppliers,
    parts,
    requests,
    orders,
    activityLog,
    setActiveSection,
  } = usePartBridge();

  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const openRequests = requests.filter((r) => r.status !== 'Production Restarted');
  const criticalRequests = openRequests.filter((r) => r.urgency === 'Critical');
  const activeDeliveries = orders.filter(
    (o) => o.currentStatus === 'Order Accepted' || o.currentStatus === 'Dispatched'
  );
  const completedOrders = orders.filter((o) => o.currentStatus === 'Production Restarted');

  const nearbySuppliers = suppliers
    .map((s) => ({
      supplier: s,
      distanceKm: haversineKm(activeFactory.coord, s.coord),
      inStockCount: parts.filter((p) => p.supplierId === s.id && p.quantityAvailable > 0).length,
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);

  // Simulated ongoing downtime hours & loss for open breakdowns
  const estOpenDowntimeHrs = openRequests.reduce((acc, r) => {
    const hrs = Math.max(0.2, (Date.now() - new Date(r.breakdownStartedIso).getTime()) / 3600000);
    return acc + Math.min(hrs, 8);
  }, 0);
  const estCurrentLossInr = openRequests.reduce((acc, r) => {
    const hrs = Math.max(0.2, (Date.now() - new Date(r.breakdownStartedIso).getTime()) / 3600000);
    return acc + Math.min(hrs, 8) * r.hourlyDowntimeCostInr;
  }, 0);
  const estDowntimeAvoidedHrs = completedOrders.reduce(
    (acc, o) => acc + (o.downtimeAvoidedHours || 0),
    0
  );

  // Machine downtime chart data by industrial cluster (simulated historical + active)
  const clusterChartData = (Object.keys(INDUSTRIAL_AREA_META) as IndustrialArea[]).map((area) => {
    const areaReqs = requests.filter((r) => r.area === area);
    const avoided = orders
      .filter((o) => {
        const req = requests.find((r) => r.id === o.requestId);
        return req?.area === area;
      })
      .reduce((sum, o) => sum + (o.downtimeAvoidedHours || 0), 0);
    return {
      area: area.replace(' MIDC', ''),
      requests: areaReqs.length,
      avoidedHrs: Number(avoided.toFixed(1)),
    };
  });

  const kpis = [
    {
      label: 'Active Machine Breakdowns',
      value: String(openRequests.length),
      sub: `${criticalRequests.length} Critical urgency`,
      icon: <AlertTriangle className="w-4 h-4 text-red-600" />,
      accent: 'border-l-4 border-l-red-600',
    },
    {
      label: 'Nearby Verified-Demo Suppliers',
      value: String(nearbySuppliers.filter((s) => s.distanceKm <= 20).length),
      sub: `Within 20 km of ${activeFactory.area}`,
      icon: <MapPin className="w-4 h-4 text-[#FF6B35]" />,
      accent: 'border-l-4 border-l-[#FF6B35]',
    },
    {
      label: 'Parts Discoverable Now',
      value: String(parts.filter((p) => p.quantityAvailable > 0).length),
      sub: `${parts.length} total catalog listings`,
      icon: <PackageCheck className="w-4 h-4 text-blue-600" />,
      accent: 'border-l-4 border-l-blue-600',
    },
    {
      label: 'Active Emergency Deliveries',
      value: String(activeDeliveries.length),
      sub: `${completedOrders.length} completed restarts`,
      icon: <Truck className="w-4 h-4 text-amber-600" />,
      accent: 'border-l-4 border-l-amber-500',
    },
    {
      label: 'Est. Open Downtime / Loss',
      value: `${estOpenDowntimeHrs.toFixed(1)}h`,
      sub: `${formatINR(estCurrentLossInr)} (Simulated)`,
      icon: <Clock className="w-4 h-4 text-red-600" />,
      accent: 'border-l-4 border-l-slate-600',
    },
    {
      label: 'Est. Downtime Avoided',
      value: `${estDowntimeAvoidedHrs.toFixed(1)} hrs`,
      sub: 'Across simulated Nagpur recoveries',
      icon: <TrendingDown className="w-4 h-4 text-[#16A34A]" />,
      accent: 'border-l-4 border-l-[#16A34A]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Factory className="w-3.5 h-3.5 text-[#FF6B35]" />
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {activeFactory.name}
            </span>
            <span>·</span>
            <span>{activeFactory.area}</span>
            <span>·</span>
            <span>Lead: {activeFactory.contactEngineer}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
            Factory Operations & Downtime Response
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Simulated Nagpur industrial cluster dashboard. Metrics reflect shared demo state.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setActiveSection('ai-identify')}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Wrench className="w-4 h-4 text-[#FF6B35]" />
            Identify Part (OCR / Specs)
          </button>
          <button
            onClick={() => setActiveSection('smart-search')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wide rounded-md bg-[#DC2626] hover:bg-red-700 text-white shadow-sm"
          >
            <Siren className="w-4 h-4" />
            Find Spare Part Now
          </button>
        </div>
      </div>

      {/* Live State-Connected Digital Twin */}
      <Suspense
        fallback={
          <div className="h-80 rounded-xl border border-slate-700 bg-[#0B1220] animate-pulse flex items-center justify-center text-xs font-mono text-slate-400">
            Initializing 3D Factory Digital Twin...
          </div>
        }
      >
        <FactoryDigitalTwin3D />
      </Suspense>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {kpis.map((k) => (
          <div
            key={k.label}
            className={`rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 ${k.accent}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {k.label}
              </span>
              {k.icon}
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1.5 font-mono">
              {k.value}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Active Requests & Recommended Suppliers */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Recent / Open Emergency Requests */}
        <div className="xl:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Siren className="w-4 h-4 text-red-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Emergency Spare Part Requests
              </h2>
            </div>
            <button
              onClick={() => setActiveSection('emergency-requests')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B35] hover:underline"
            >
              Manage All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {requests.slice(0, 5).map((req) => (
              <div key={req.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                      {req.id}
                    </span>
                    <UrgencyBadge urgency={req.urgency} />
                    <WorkflowStatusBadge status={req.status} />
                    {req.urgency === 'Critical' && req.status !== 'Production Restarted' && (
                      <span className="px-1.5 py-0.5 text-[11px] font-mono font-semibold rounded bg-red-600 text-white">
                        Elapsed {formatElapsedTimer(req.breakdownStartedIso)}
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-1 truncate">
                    {req.requiredPartName} ({req.partNumber}) × {req.quantity}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {req.machineName} · {req.factoryName} · Loss: {formatINR(req.hourlyDowntimeCostInr)}/hr
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {req.offers.length} offer{req.offers.length === 1 ? '' : 's'}
                  </span>
                  <button
                    onClick={() => setActiveSection('emergency-requests')}
                    className="px-3 py-1.5 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Open
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recommended Nearby Suppliers */}
        <div className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-[#FF6B35]" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Nearest Cluster Suppliers (Demo)
              </h2>
            </div>
            <button
              onClick={() => setActiveSection('network-map')}
              className="text-xs font-semibold text-[#FF6B35] hover:underline"
            >
              View Map
            </button>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {nearbySuppliers.slice(0, 5).map(({ supplier, distanceKm, inStockCount }) => (
              <div key={supplier.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {supplier.name}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {supplier.type} · {supplier.area} · ~{supplier.avgResponseMinutes}m avg response
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                    {distanceKm} km
                  </div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    {inStockCount} parts in stock
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cluster Downtime Chart & Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Nagpur Industrial Cluster — Estimated Downtime Avoided (Hours)
              </h2>
              <p className="text-[11px] text-slate-500">
                Simulated cluster telemetry across Hingna MIDC, Butibori, MIHAN, Wadi, and Kalmeshwar
              </p>
            </div>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={clusterChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="area" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="avoidedHrs" name="Est. Downtime Avoided (hrs)" fill="#16A34A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="requests" name="Emergency Requests" fill="#FF6B35" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Live Network Activity Feed (Demo)
            </h2>
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 max-h-64 overflow-y-auto">
            {activityLog.slice(0, 8).map((act) => (
              <div key={act.id} className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {act.title}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {formatRelativeTime(act.timestampIso)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {act.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
