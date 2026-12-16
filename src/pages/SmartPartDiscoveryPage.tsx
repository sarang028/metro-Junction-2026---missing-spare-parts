import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  Box,
  Filter,
  GitCompare,
  MapPin,
  Search,
  ShieldCheck,
  Siren,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { usePartBridge } from '../context/PartBridgeContext';
import { SearchFilters, searchAndRankParts } from '../engines/searchAndRankingEngine';
import { RequestedPartSpec } from '../engines/compatibilityEngine';
import {
  InventoryFreshness,
  PartCategory,
  PartCondition,
  SparePart,
  SupplierEntity,
  SupplierType,
  UrgencyLevel,
} from '../types/partbridge';
import { CompatibilityBadge, FreshnessBadge } from '../components/BadgePrimitives';
import { PartIllustration } from '../components/PartIllustration';
import { CompatibilityModal } from '../components/CompatibilityModal';
import { SupplierTrustModal } from '../components/SupplierTrustModal';
import { formatINR, formatRelativeTime } from '../utils/geoAndFormat';
import { categoryTo3DKind } from '../components/three/SparePartViewer3D';

const SparePartViewer3D = lazy(() =>
  import('../components/three/SparePartViewer3D').then((m) => ({ default: m.SparePartViewer3D }))
);

const QUICK_SEARCH_EXAMPLES = [
  'SKF 6205 bearing',
  '25 mm ball bearing',
  'Siemens proximity sensor',
  'Hydraulic valve 24V',
  'V-belt for industrial motor',
];

const CATEGORIES: Array<PartCategory | 'All'> = [
  'All',
  'Bearings',
  'Motors',
  'Sensors',
  'Belts',
  'Hydraulic components',
  'Pneumatic components',
  'Electrical relays',
  'Contactors',
  'Valves',
  'PLC components',
  'Gears',
  'Industrial fasteners',
];

export const SmartPartDiscoveryPage: React.FC<{
  initialQuery?: string;
}> = ({ initialQuery = 'SKF 6205 bearing' }) => {
  const {
    parts,
    suppliers,
    activeFactory,
    createEmergencyRequest,
    reportIncorrectInventory,
    setActiveSection,
    pushToast,
    lowPerfMode,
    forceWebglFallback,
  } = usePartBridge();

  const [filters, setFilters] = useState<SearchFilters>({
    query: initialQuery,
    maxDistanceKm: 45,
    maxPriceInr: 70000,
    onlyInStock: false,
    category: 'All',
    manufacturer: 'All',
    condition: 'All',
    supplierType: 'All',
    maxDeliveryMinutes: 120,
    freshnessFilter: 'All',
    sortBy: 'best_match',
    urgencyContext: 'Critical',
  });

  const [showFilters, setShowFilters] = useState(true);
  const [compareTarget, setCompareTarget] = useState<{
    part: SparePart;
    supplier: SupplierEntity;
  } | null>(null);
  const [trustTarget, setTrustTarget] = useState<{
    part: SparePart;
    supplier: SupplierEntity;
  } | null>(null);
  const [viewerPart, setViewerPart] = useState<SparePart | null>(null);

  const manufacturers = useMemo(
    () => ['All', ...Array.from(new Set(parts.map((p) => p.manufacturer))).sort()],
    [parts]
  );

  // Build inferred requested specification from query for transparent compatibility checks
  const requestedSpec: RequestedPartSpec | undefined = useMemo(() => {
    const q = filters.query.toLowerCase();
    if (!q.trim()) return undefined;
    if (q.includes('6205') || q.includes('25 mm') || q.includes('25mm')) {
      return {
        partName: 'Deep Groove Ball Bearing 6205-2RS',
        partNumber: 'SKF 6205-2RSH',
        manufacturer: 'SKF',
        category: 'Bearings',
        specs: {
          dimensions: '25 x 52 x 15 mm',
          boreMm: 25,
          sealType: '2RS Dual Rubber Contact Seal',
        },
      };
    }
    if (q.includes('valve') && q.includes('24v')) {
      return {
        partName: 'Hydraulic Directional Solenoid Valve 24V DC',
        partNumber: 'YUKEN DSG-01-3C2-D24',
        category: 'Valves',
        specs: {
          dimensions: 'NG6 / CETOP 3 Mounting',
          voltage: '24V DC',
          pressureRating: '315 bar max',
        },
      };
    }
    if (q.includes('proximity') || q.includes('siemens')) {
      return {
        partName: 'Inductive Proximity Sensor M12 PNP',
        partNumber: 'SIEMENS 3RG4012-3AG01',
        manufacturer: 'Siemens',
        category: 'Sensors',
        specs: {
          voltage: '24V DC',
          connectionType: 'M12 4-pin Connector',
        },
      };
    }
    return {
      partName: filters.query,
      category: filters.category === 'All' ? undefined : filters.category,
      specs: {},
    };
  }, [filters.query, filters.category]);

  const results = useMemo(
    () => searchAndRankParts(parts, suppliers, activeFactory, filters, requestedSpec),
    [parts, suppliers, activeFactory, filters, requestedSpec]
  );

  const handleQuickEmergencyRequest = (part: SparePart, engineerApproved?: string) => {
    createEmergencyRequest({
      factoryId: activeFactory.id,
      machineName: activeFactory.primaryMachines[0] || 'Main Production Line',
      requiredPartName: part.partName,
      partNumber: part.partNumber,
      category: part.category,
      quantity: 1,
      urgency: filters.urgencyContext,
      hourlyDowntimeCostInr: activeFactory.hourlyDowntimeLossInr,
      requiredDeliveryMinutes: 45,
      requiredSpecs: part.specs,
      additionalNotes: engineerApproved
        ? `Created from Smart Search. Alternative verified by ${engineerApproved}.`
        : 'Created directly from Smart Spare Part Discovery.',
    });
    setCompareTarget(null);
    setActiveSection('emergency-requests');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Smart Spare Part Discovery & Explainable Ranking
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Local fuzzy search + technical specification matching from {activeFactory.name} ({activeFactory.area})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">Urgency Mode:</span>
          {(['Critical', 'High', 'Normal'] as UrgencyLevel[]).map((u) => (
            <button
              key={u}
              onClick={() => setFilters((f) => ({ ...f, urgencyContext: u }))}
              className={`px-2.5 py-1 text-xs font-semibold rounded border ${
                filters.urgencyContext === u
                  ? u === 'Critical'
                    ? 'bg-red-600 text-white border-red-600'
                    : 'bg-[#0B1220] dark:bg-[#FF6B35] text-white border-transparent'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {u}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar & Quick Examples */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.query}
              onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
              placeholder="Search part name, number, specs, dimensions, or natural language (handles typos like 'baring')..."
              className="w-full pl-9 pr-4 py-2.5 text-sm rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF6B35]"
            />
          </div>
          <select
            aria-label="Sort search results"
            value={filters.sortBy}
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                sortBy: e.target.value as SearchFilters['sortBy'],
              }))
            }
            className="px-3 py-2.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100"
          >
            <option value="best_match">Sort: Best Technical Match</option>
            <option value="fastest_delivery">Sort: Fastest Delivery</option>
            <option value="closest_distance">Sort: Closest Distance</option>
            <option value="lowest_price">Sort: Lowest Price</option>
          </select>
          <button
            onClick={() => setShowFilters((v) => !v)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500 mr-1">Try queries:</span>
          {QUICK_SEARCH_EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => setFilters((f) => ({ ...f, query: ex }))}
              className="px-2 py-0.5 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#FF6B35]"
            >
              {ex}
            </button>
          ))}
          {filters.query && (
            <button
              onClick={() => setFilters((f) => ({ ...f, query: '' }))}
              className="px-2 py-0.5 text-[11px] text-red-600 hover:underline"
            >
              Clear query
            </button>
          )}
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={filters.category}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, category: e.target.value as PartCategory | 'All' }))
                }
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Manufacturer
              </label>
              <select
                value={filters.manufacturer}
                onChange={(e) => setFilters((f) => ({ ...f, manufacturer: e.target.value }))}
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                {manufacturers.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Condition
              </label>
              <select
                value={filters.condition}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, condition: e.target.value as PartCondition | 'All' }))
                }
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="All">All Conditions</option>
                <option value="New">New</option>
                <option value="Surplus Unused">Surplus Unused</option>
                <option value="Refurbished">Refurbished</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Supplier Type
              </label>
              <select
                value={filters.supplierType}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    supplierType: e.target.value as SupplierType | 'All',
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="All">All Supplier Types</option>
                <option value="Authorized Dealer">Authorized Dealer</option>
                <option value="Industrial Distributor">Industrial Distributor</option>
                <option value="Nearby Factory">Nearby Factory</option>
                <option value="Repair & Rewind Shop">Repair & Rewind Shop</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Stock Confirmation Status
              </label>
              <select
                value={filters.freshnessFilter}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    freshnessFilter: e.target.value as InventoryFreshness | 'All',
                  }))
                }
                className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="All">All Statuses</option>
                <option value="Recently confirmed">Recently confirmed</option>
                <option value="Confirmation required">Confirmation required</option>
                <option value="Outdated">Outdated</option>
                <option value="Out of stock">Out of stock</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Max Distance: <strong>{filters.maxDistanceKm} km</strong>
              </label>
              <input
                type="range"
                min={5}
                max={60}
                step={5}
                value={filters.maxDistanceKm}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, maxDistanceKm: Number(e.target.value) }))
                }
                className="w-full accent-[#FF6B35]"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Max ETA: <strong>{filters.maxDeliveryMinutes} mins</strong>
              </label>
              <input
                type="range"
                min={20}
                max={180}
                step={10}
                value={filters.maxDeliveryMinutes}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, maxDeliveryMinutes: Number(e.target.value) }))
                }
                className="w-full accent-[#FF6B35]"
              />
            </div>

            <div className="flex flex-col justify-between">
              <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                Max Price: <strong>{formatINR(filters.maxPriceInr)}</strong>
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={500}
                  max={70000}
                  step={500}
                  value={filters.maxPriceInr}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, maxPriceInr: Number(e.target.value) }))
                  }
                  className="flex-1 accent-[#FF6B35]"
                />
                <label className="inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={filters.onlyInStock}
                    onChange={(e) =>
                      setFilters((f) => ({ ...f, onlyInStock: e.target.checked }))
                    }
                    className="accent-[#FF6B35]"
                  />
                  <span>In Stock</span>
                </label>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
        <span>
          Showing <strong>{results.length}</strong> matching industrial listings
          {filters.urgencyContext === 'Critical' &&
            ' (Critical mode: prioritizing confirmed stock & fastest delivery over price)'}
        </span>
      </div>

      {/* Results List */}
      {results.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <Filter className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            No matching spare parts found under current filters
          </div>
          <p className="text-xs text-slate-500">
            Try widening the distance/ETA sliders or clearing the category filter.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {results.map(({ part, supplier, distanceKm, estimatedDeliveryMinutes, matchExplanation, compatibility }) => (
            <div
              key={part.id}
              className={`rounded-lg border bg-white dark:bg-slate-900 p-4 transition-colors ${
                compatibility?.status === 'Incompatible'
                  ? 'border-red-500/40 bg-red-500/5'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col lg:flex-row gap-4 justify-between">
                <div className="flex items-start gap-3.5 min-w-0">
                  <PartIllustration category={part.category} className="w-16 h-16" />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        {part.partName}
                      </h3>
                      <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                        {part.partNumber}
                      </span>
                      <FreshnessBadge status={part.freshnessStatus} />
                      {compatibility && <CompatibilityBadge status={compatibility.status} />}
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap gap-x-3 gap-y-1">
                      <span>
                        <strong>OEM:</strong> {part.manufacturer} ({part.modelNumber})
                      </span>
                      <span>
                        <strong>Condition:</strong> {part.condition}
                      </span>
                      {part.specs.dimensions && (
                        <span>
                          <strong>Specs:</strong> {part.specs.dimensions}
                        </span>
                      )}
                      {part.specs.voltage && (
                        <span>
                          <strong>Voltage:</strong> {part.specs.voltage}
                        </span>
                      )}
                      {part.specs.sealType && (
                        <span>
                          <strong>Seal:</strong> {part.specs.sealType}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5">
                      <span className="inline-flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                        <MapPin className="w-3.5 h-3.5 text-[#FF6B35]" />
                        {supplier.name} ({supplier.area})
                      </span>
                      <span>{supplier.type}</span>
                      <span>Updated {formatRelativeTime(part.lastUpdatedIso)}</span>
                    </div>

                    <div className="mt-1.5 text-xs rounded bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 px-2.5 py-1.5 text-slate-700 dark:text-slate-300">
                      {matchExplanation}
                    </div>
                  </div>
                </div>

                {/* Pricing & Actions */}
                <div className="flex flex-row lg:flex-col justify-between lg:items-end gap-3 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-200 dark:border-slate-800">
                  <div className="lg:text-right">
                    <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                      {formatINR(part.unitPriceInr)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Qty: <strong className={part.quantityAvailable > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600'}>{part.quantityAvailable}</strong> · {distanceKm} km · ~{estimatedDeliveryMinutes} min ETA (Demo)
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setViewerPart(part)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Box className="w-3.5 h-3.5 text-[#FF6B35]" />
                      Inspect 3D
                    </button>
                    <button
                      onClick={() => setTrustTarget({ part, supplier })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Supplier Trust
                    </button>
                    <button
                      onClick={() => setCompareTarget({ part, supplier })}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <GitCompare className="w-3.5 h-3.5 text-blue-600" />
                      Compare Specs
                    </button>
                    <button
                      disabled={
                        part.quantityAvailable <= 0 ||
                        compatibility?.status === 'Incompatible'
                      }
                      onClick={() => {
                        if (compatibility?.requiresEngineerApproval) {
                          setCompareTarget({ part, supplier });
                          pushToast(
                            'Engineer Verification Required',
                            'Approve this potential alternative in the comparison modal before requesting.',
                            'warning'
                          );
                        } else {
                          handleQuickEmergencyRequest(part);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded bg-[#FF6B35] text-white hover:bg-[#e55a27] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Siren className="w-3.5 h-3.5" />
                      Request Part
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {compareTarget && (
        <CompatibilityModal
          requested={
            requestedSpec || {
              partName: compareTarget.part.partName,
              partNumber: compareTarget.part.partNumber,
              category: compareTarget.part.category,
              specs: compareTarget.part.specs,
            }
          }
          candidate={compareTarget.part}
          supplier={compareTarget.supplier}
          evaluation={
            results.find((r) => r.part.id === compareTarget.part.id)?.compatibility || {
              status: 'Exact specification match',
              summary: 'Direct catalog comparison.',
              matchingSpecs: ['Category match'],
              differingSpecs: [],
              missingSpecs: [],
              rows: [],
              requiresEngineerApproval: false,
            }
          }
          onClose={() => setCompareTarget(null)}
          onUseForRequest={handleQuickEmergencyRequest}
        />
      )}

      {trustTarget && (
        <SupplierTrustModal
          supplier={trustTarget.supplier}
          part={trustTarget.part}
          onClose={() => setTrustTarget(null)}
          onReportIncorrect={reportIncorrectInventory}
        />
      )}

      {viewerPart && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="3D Spare Part Inspector"
        >
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-[#0B1220] text-white p-4 sm:p-5 space-y-3 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono uppercase text-[#FF6B35]">
                  Interactive 3D Spare Part Viewer ({viewerPart.category})
                </div>
                <h3 className="text-base font-bold">
                  {viewerPart.partName} ({viewerPart.partNumber})
                </h3>
              </div>
              <button
                onClick={() => setViewerPart(null)}
                className="p-1.5 rounded hover:bg-slate-800 text-slate-400"
                aria-label="Close 3D inspector"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <Suspense
              fallback={
                <div className="h-80 rounded-lg bg-slate-900 animate-pulse flex items-center justify-center text-xs font-mono text-slate-400">
                  Loading 3D Component Model...
                </div>
              }
            >
              <SparePartViewer3D
                kind={categoryTo3DKind(viewerPart.category)}
                title={viewerPart.partNumber}
                lowPerfMode={lowPerfMode}
                forceFallback={forceWebglFallback}
                heightClass="h-80 sm:h-96"
              />
            </Suspense>
            <div className="text-xs text-slate-300 flex flex-wrap gap-3">
              <span><strong>OEM:</strong> {viewerPart.manufacturer}</span>
              {viewerPart.specs.dimensions && (
                <span><strong>Dimensions:</strong> {viewerPart.specs.dimensions}</span>
              )}
              {viewerPart.specs.material && (
                <span><strong>Material:</strong> {viewerPart.specs.material}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
