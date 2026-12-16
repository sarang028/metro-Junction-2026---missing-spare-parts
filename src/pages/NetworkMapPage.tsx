import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Box, Layers, MapPin, Navigation, Package, ShieldCheck } from 'lucide-react';
import { usePartBridge } from '../context/PartBridgeContext';
import { INDUSTRIAL_AREA_META } from '../data/nagpurDataset';
import { IndustrialArea, PartCategory, SupplierEntity } from '../types/partbridge';
import { estimateDeliveryMinutes, formatINR, haversineKm } from '../utils/geoAndFormat';

const IndustrialNetwork3D = lazy(() =>
  import('../components/three/IndustrialNetwork3D').then((m) => ({
    default: m.IndustrialNetwork3D,
  }))
);

export const NetworkMapPage: React.FC = () => {
  const {
    activeFactory,
    suppliers,
    parts,
    requests,
    orders,
    lowPerfMode,
    forceWebglFallback,
    setActiveSection,
  } = usePartBridge();
  const [mapMode, setMapMode] = useState<'isometric3d' | 'schematic' | 'leaflet'>('isometric3d');
  const [tileFailed, setTileFailed] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<PartCategory | 'All'>('All');
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierEntity>(suppliers[0]);

  const hasEmergencyActive = requests.some((r) => r.status !== 'Production Restarted');
  const hasDeliveryActive = orders.some((o) => o.currentStatus === 'Dispatched');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);

  const visibleSuppliers = useMemo(() => {
    return suppliers
      .map((sup) => {
        const matchingParts = parts.filter(
          (p) =>
            p.supplierId === sup.id &&
            p.quantityAvailable > 0 &&
            (categoryFilter === 'All' || p.category === categoryFilter)
        );
        const distanceKm = haversineKm(activeFactory.coord, sup.coord);
        const etaMins = estimateDeliveryMinutes(distanceKm, sup.avgResponseMinutes);
        return {
          supplier: sup,
          matchingParts,
          distanceKm,
          etaMins,
        };
      })
      .filter((item) => categoryFilter === 'All' || item.matchingParts.length > 0)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [suppliers, parts, activeFactory, categoryFilter]);

  useEffect(() => {
    if (mapMode !== 'leaflet' || !mapContainerRef.current) return;

    const map = L.map(mapContainerRef.current).setView(
      [activeFactory.coord.lat, activeFactory.coord.lng],
      11
    );
    leafletMapRef.current = map;

    const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors (Demo Overlay)',
    });
    tileLayer.on('tileerror', () => {
      setTileFailed(true);
      setMapMode('schematic');
    });
    tileLayer.addTo(map);

    // Factory marker
    L.circleMarker([activeFactory.coord.lat, activeFactory.coord.lng], {
      radius: 9,
      color: '#DC2626',
      fillColor: '#DC2626',
      fillOpacity: 0.9,
    })
      .bindPopup(`<b>Requesting Factory (Demo):</b><br/>${activeFactory.name}`)
      .addTo(map);

    // Suppliers + route to selected
    visibleSuppliers.forEach(({ supplier, distanceKm, etaMins }) => {
      const isSel = supplier.id === selectedSupplier.id;
      const marker = L.circleMarker([supplier.coord.lat, supplier.coord.lng], {
        radius: isSel ? 9 : 6,
        color: isSel ? '#FF6B35' : '#16A34A',
        fillColor: isSel ? '#FF6B35' : '#16A34A',
        fillOpacity: 0.85,
      })
        .bindPopup(
          `<b>${supplier.name}</b><br/>${supplier.area} · ${distanceKm} km · ~${etaMins}m ETA (Demo)`
        )
        .addTo(map);
      marker.on('click', () => setSelectedSupplier(supplier));
    });

    L.polyline(
      [
        [activeFactory.coord.lat, activeFactory.coord.lng],
        [selectedSupplier.coord.lat, selectedSupplier.coord.lng],
      ],
      { color: '#FF6B35', dashArray: '6, 6', weight: 3 }
    ).addTo(map);

    return () => {
      map.remove();
      leafletMapRef.current = null;
    };
  }, [mapMode, activeFactory, visibleSuppliers, selectedSupplier]);

  const selStats = visibleSuppliers.find((v) => v.supplier.id === selectedSupplier.id) || {
    supplier: selectedSupplier,
    matchingParts: parts.filter((p) => p.supplierId === selectedSupplier.id && p.quantityAvailable > 0),
    distanceKm: haversineKm(activeFactory.coord, selectedSupplier.coord),
    etaMins: estimateDeliveryMinutes(
      haversineKm(activeFactory.coord, selectedSupplier.coord),
      selectedSupplier.avgResponseMinutes
    ),
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Nagpur Industrial Cluster Network Map (Demo Ecosystem)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Covers Hingna MIDC, Butibori MIDC, MIHAN, Wadi, and Kalmeshwar. Locations & routes are illustrative demonstration data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filter map by spare part category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as PartCategory | 'All')}
            className="px-3 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="All">All Spare Part Categories</option>
            {(
              [
                'Bearings',
                'Sensors',
                'Valves',
                'Belts',
                'Motors',
                'Contactors',
                'Electrical relays',
                'Hydraulic components',
                'Pneumatic components',
                'PLC components',
                'Gears',
                'Industrial fasteners',
              ] as PartCategory[]
            ).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              onClick={() => setMapMode('isometric3d')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold ${
                mapMode === 'isometric3d'
                  ? 'bg-[#0B1220] dark:bg-[#FF6B35] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              3D Isometric
            </button>
            <button
              onClick={() => setMapMode('schematic')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold ${
                mapMode === 'schematic'
                  ? 'bg-[#0B1220] dark:bg-[#FF6B35] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Schematic Map
            </button>
            <button
              onClick={() => setMapMode('leaflet')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold ${
                mapMode === 'leaflet'
                  ? 'bg-[#0B1220] dark:bg-[#FF6B35] text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              Geo Map (OSM)
            </button>
          </div>
        </div>
      </div>

      {tileFailed && (
        <div className="rounded border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
          External OpenStreetMap tiles could not load in this environment — switched automatically to local Nagpur cluster schematic fallback.
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Map Canvas */}
        <div className="xl:col-span-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {mapMode === 'isometric3d' ? (
            <Suspense
              fallback={
                <div className="h-[460px] bg-slate-950 animate-pulse flex items-center justify-center text-xs font-mono text-slate-400">
                  Loading Isometric 3D Cluster Network...
                </div>
              }
            >
              <IndustrialNetwork3D
                activeFactory={activeFactory}
                suppliers={visibleSuppliers.map((v) => v.supplier)}
                selectedSupplier={selectedSupplier}
                onSelectSupplier={setSelectedSupplier}
                hasEmergencyActive={hasEmergencyActive}
                hasDeliveryActive={hasDeliveryActive}
                lowPerfMode={lowPerfMode}
                forceFallback={forceWebglFallback}
              />
            </Suspense>
          ) : mapMode === 'leaflet' ? (
            <div ref={mapContainerRef} className="w-full h-[460px]" />
          ) : (
            <div className="relative w-full h-[460px] bg-slate-950 text-slate-200 overflow-hidden select-none">
              {/* Schematic Corridor SVG */}
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                <defs>
                  <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                    <path
                      d="M 10 0 L 0 0 0 10"
                      fill="none"
                      stroke="rgba(148,163,184,0.12)"
                      strokeWidth="0.3"
                    />
                  </pattern>
                </defs>
                <rect width="100" height="100" fill="url(#grid)" />

                {/* Nagpur Ring / Highway Corridors */}
                <path
                  d="M 15 16 L 28 31 L 34 48 L 36 82"
                  fill="none"
                  stroke="rgba(100,116,139,0.45)"
                  strokeWidth="1.2"
                />
                <path
                  d="M 34 48 L 56 60 L 36 82"
                  fill="none"
                  stroke="rgba(100,116,139,0.35)"
                  strokeWidth="1"
                />

                {/* Illustrative delivery route */}
                <line
                  x1={activeFactory.coord.xPct}
                  y1={activeFactory.coord.yPct}
                  x2={selectedSupplier.coord.xPct}
                  y2={selectedSupplier.coord.yPct}
                  stroke="#FF6B35"
                  strokeWidth="0.9"
                  strokeDasharray="1.8 1.2"
                />
              </svg>

              {/* Cluster Zone Labels */}
              {(Object.keys(INDUSTRIAL_AREA_META) as IndustrialArea[]).map((area) => {
                const meta = INDUSTRIAL_AREA_META[area];
                return (
                  <div
                    key={area}
                    style={{ left: `${meta.xPct}%`, top: `${meta.yPct}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                  >
                    <div className="w-24 h-24 rounded-full border border-slate-700/60 bg-slate-800/20 flex items-end justify-center pb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-950/80 px-1.5 rounded">
                        {area}
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Supplier Markers */}
              {visibleSuppliers.map(({ supplier }) => {
                const isSel = supplier.id === selectedSupplier.id;
                return (
                  <button
                    key={supplier.id}
                    onClick={() => setSelectedSupplier(supplier)}
                    style={{ left: `${supplier.coord.xPct}%`, top: `${supplier.coord.yPct}%` }}
                    title={`${supplier.name} (${supplier.area})`}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 transition-transform ${
                      isSel ? 'scale-125 z-20' : 'hover:scale-110 z-10'
                    }`}
                  >
                    <span
                      className={`block w-3.5 h-3.5 rounded-full border-2 border-white shadow ${
                        isSel ? 'bg-[#FF6B35]' : 'bg-[#16A34A]'
                      }`}
                    />
                  </button>
                );
              })}

              {/* Requesting Factory Marker */}
              <div
                style={{
                  left: `${activeFactory.coord.xPct}%`,
                  top: `${activeFactory.coord.yPct}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-30"
              >
                <div className="w-5 h-5 rounded-full bg-[#DC2626] border-2 border-white shadow-lg flex items-center justify-center animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>
                <span className="absolute left-6 top-0 whitespace-nowrap px-1.5 py-0.5 text-[10px] font-bold rounded bg-red-600 text-white shadow">
                  Factory: {activeFactory.area}
                </span>
              </div>

              {/* Legend */}
              <div className="absolute bottom-3 left-3 rounded bg-slate-900/90 border border-slate-700 px-3 py-2 text-[11px] space-y-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
                  <span>Requesting Factory (Demo)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" />
                  <span>Nearby Supplier ({visibleSuppliers.length})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B35]" />
                  <span>Selected Supplier & Illustrative Route</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Selected Supplier Inspector */}
        <div className="xl:col-span-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FF6B35]">
                Selected Demo Supplier
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                {selectedSupplier.demoVerificationStatus}
              </span>
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {selectedSupplier.name}
              </h2>
              <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {selectedSupplier.address}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">Approx. Distance</div>
                <div className="font-mono font-bold text-sm mt-0.5">{selStats.distanceKm} km</div>
              </div>
              <div className="p-2.5 rounded border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500">Est. Delivery Time</div>
                <div className="font-mono font-bold text-sm mt-0.5 flex items-center gap-1">
                  <Navigation className="w-3.5 h-3.5 text-[#FF6B35]" />
                  ~{selStats.etaMins} mins
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300">
              <strong>Dispatch Capability:</strong> {selectedSupplier.dispatchNote}
            </div>

            <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
              <div className="text-xs font-bold mb-2 flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#FF6B35]" />
                In-Stock Demo Parts ({selStats.matchingParts.length})
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {selStats.matchingParts.slice(0, 6).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between text-xs p-2 rounded bg-slate-50 dark:bg-slate-800/50"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-medium truncate">{p.partName}</div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {p.partNumber} · Qty {p.quantityAvailable}
                      </div>
                    </div>
                    <span className="font-mono font-semibold shrink-0">
                      {formatINR(p.unitPriceInr)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveSection('smart-search')}
            className="w-full py-2 text-xs font-semibold rounded bg-[#0B1220] dark:bg-[#FF6B35] text-white"
          >
            Search & Compare Parts from Network
          </button>
        </div>
      </div>
    </div>
  );
};
