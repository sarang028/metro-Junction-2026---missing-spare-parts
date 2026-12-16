import React, { Suspense, lazy, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  Camera,
  CheckCircle2,
  Factory,
  FileSpreadsheet,
  Layers,
  MapPin,
  Maximize2,
  Play,
  Search,
  ShieldCheck,
  Siren,
  Warehouse,
} from 'lucide-react';
import { usePartBridge } from '../context/PartBridgeContext';
import { searchAndRankParts } from '../engines/searchAndRankingEngine';
import { formatINR } from '../utils/geoAndFormat';
import type { SparePart3DKind } from '../components/three/SparePartViewer3D';

const HeroFactory3D = lazy(() =>
  import('../components/three/HeroFactory3D').then((m) => ({ default: m.HeroFactory3D }))
);
const ScrollStory3D = lazy(() =>
  import('../components/three/ScrollStory3D').then((m) => ({ default: m.ScrollStory3D }))
);
const SparePartViewer3D = lazy(() =>
  import('../components/three/SparePartViewer3D').then((m) => ({ default: m.SparePartViewer3D }))
);

const PART_VIEWER_TABS: Array<{ kind: SparePart3DKind; label: string; spec: string }> = [
  { kind: 'bearing', label: 'Ball Bearing', spec: 'SKF 6205-2RSH · 25×52×15mm' },
  { kind: 'gear', label: 'Industrial Gear', spec: 'M3 Z24 · EN24 Hardened' },
  { kind: 'motor', label: 'Electric Motor', spec: '5.5 kW IE2 · Frame 132S' },
  { kind: 'sensor', label: 'Proximity Sensor', spec: 'M12 PNP · 24V DC IP67' },
  { kind: 'valve', label: 'Hydraulic Valve', spec: 'NG6 CETOP 3 · 315 bar' },
  { kind: 'belt', label: 'V-Belt Drive', spec: 'B-52 EPDM · Pulley Assembly' },
];

export const LandingPage: React.FC = () => {
  const {
    parts,
    suppliers,
    activeFactory,
    setActiveSection,
    setRole,
    startLiveDemo,
    setPresentationOpen,
    lowPerfMode,
    forceWebglFallback,
  } = usePartBridge();

  const [previewQuery, setPreviewQuery] = useState('SKF 6205');
  const [viewerTab, setViewerTab] = useState<SparePart3DKind>('bearing');

  const previewResults = searchAndRankParts(parts, suppliers, activeFactory, {
    query: previewQuery,
    maxDistanceKm: 40,
    maxPriceInr: 70000,
    onlyInStock: true,
    category: 'All',
    manufacturer: 'All',
    condition: 'All',
    supplierType: 'All',
    maxDeliveryMinutes: 120,
    freshnessFilter: 'All',
    sortBy: 'best_match',
    urgencyContext: 'Critical',
  }).slice(0, 3);

  const activeTabMeta = PART_VIEWER_TABS.find((t) => t.kind === viewerTab) || PART_VIEWER_TABS[0];

  return (
    <div className="space-y-14 pb-8 w-full max-w-full overflow-x-hidden">
      {/* Cinematic 3D Industrial Hero */}
      <section className="rounded-xl border border-slate-700/80 bg-[#0B1220] text-white p-4 sm:p-8 lg:p-10 space-y-6 relative overflow-hidden">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          <div className="xl:col-span-5 space-y-4 min-w-0 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded border border-orange-500/40 bg-orange-500/10 text-orange-300 text-xs font-semibold">
              <Siren className="w-3.5 h-3.5 text-[#FF6B35]" />
              Junction 2027 · Nagpur Industrial Digital Twin
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.12]">
              One Missing Part Shouldn&apos;t Stop an Entire Factory.
            </h1>

            <p className="text-base sm:text-lg font-semibold text-[#FF6B35] tracking-wide">
              Discover. Connect. Deliver. Restart.
            </p>

            <p className="text-sm text-slate-300 leading-relaxed">
              Discover nearby industrial spare parts, confirm availability, and coordinate emergency procurement before downtime becomes a financial disaster.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => {
                  setRole('factory');
                  setActiveSection('factory-dashboard');
                }}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold rounded-md bg-[#FF6B35] hover:bg-[#e85d2a] text-white shadow-sm"
              >
                Launch Platform
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={startLiveDemo}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-md border border-slate-600 hover:bg-slate-800 text-white"
              >
                <Play className="w-4 h-4 text-[#FF6B35] fill-current" />
                Experience Live Simulation
              </button>

              <button
                onClick={() => setPresentationOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-3 text-xs font-semibold rounded-md border border-slate-700 bg-slate-900 hover:border-[#FF6B35] text-slate-200"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#FF6B35]" />
                Cinematic Pitch Mode
              </button>
            </div>

            <p className="text-[11px] text-slate-400">
              Prototype / Demo Environment · ₹0 static WebGL architecture · Simulated Nagpur cluster dataset
            </p>
          </div>

          <div className="xl:col-span-7 min-w-0">
            <Suspense
              fallback={
                <div className="h-[420px] sm:h-[480px] rounded-xl border border-slate-700 bg-slate-900 animate-pulse flex items-center justify-center text-xs font-mono text-slate-400">
                  Loading Real-Time 3D Factory Scene...
                </div>
              }
            >
              <HeroFactory3D lowPerfMode={lowPerfMode} forceFallback={forceWebglFallback} />
            </Suspense>
          </div>
        </div>
      </section>

      {/* Scroll-Driven Industrial Storytelling */}
      <Suspense
        fallback={
          <div className="h-72 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 animate-pulse" />
        }
      >
        <ScrollStory3D lowPerfMode={lowPerfMode} forceFallback={forceWebglFallback} />
      </Suspense>

      {/* Interactive 3D Spare Part Showcase */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FF6B35] flex items-center gap-1.5">
              <Box className="w-3.5 h-3.5" />
              Interactive 3D Spare Part Inspector
            </span>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              Inspect Assemblies, Exploded Rings & Technical Hotspots
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {PART_VIEWER_TABS.map((tab) => (
              <button
                key={tab.kind}
                onClick={() => setViewerTab(tab.kind)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded border transition-colors ${
                  viewerTab === tab.kind
                    ? 'bg-[#0B1220] dark:bg-[#FF6B35] text-white border-transparent'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#FF6B35]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <Suspense
          fallback={
            <div className="h-80 rounded-lg bg-slate-900 animate-pulse flex items-center justify-center text-xs font-mono text-slate-400">
              Loading 3D Component Viewer...
            </div>
          }
        >
          <SparePartViewer3D
            kind={viewerTab}
            title={activeTabMeta.spec}
            lowPerfMode={lowPerfMode}
            forceFallback={forceWebglFallback}
            heightClass="h-80 sm:h-96"
          />
        </Suspense>
      </section>

      {/* Problem Overview & Interactive Product Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4 min-w-0">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            The Missing Spare Part Problem
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            A single failed ₹485 bearing, 24V proximity sensor, or hydraulic solenoid valve can halt an entire CNC line or extruder—costing tens of thousands of rupees per hour while workers stand idle.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            In industrial clusters like Hingna MIDC and Butibori, the exact spare part often sits in a nearby dealer&apos;s warehouse or a neighboring factory&apos;s maintenance crib—but small suppliers keep inventory on paper registers or spreadsheets with no fast discovery channel.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs font-bold text-[#FF6B35]">Not E-Commerce</div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Built for sub-hour emergency recovery, physical stock confirmation, and compatibility safety—not multi-day catalog shipping.
              </p>
            </div>
            <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="text-xs font-bold text-[#16A34A]">Works With Imperfect Data</div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Digitizes CSV, Excel, and paper stock registers with explicit freshness badges and verification prompts.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Product Preview */}
        <div className="lg:col-span-7 min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FF6B35]">
                Interactive Product Preview (Live Local Engine)
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Try Instant Emergency Part Discovery
              </h3>
            </div>
            <button
              onClick={() => setActiveSection('smart-search')}
              className="text-xs font-semibold text-[#FF6B35] hover:underline"
            >
              Open Full Search →
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={previewQuery}
              onChange={(e) => setPreviewQuery(e.target.value)}
              placeholder="Try: SKF 6205, 24V valve, Siemens sensor, V-belt..."
              className="w-full pl-9 pr-4 py-2 text-sm rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          <div className="space-y-2">
            {previewResults.map(({ part, supplier, distanceKm, estimatedDeliveryMinutes }) => (
              <div
                key={part.id}
                className="p-3 rounded border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-white truncate">
                    {part.partName}{' '}
                    <span className="font-mono text-slate-500">({part.partNumber})</span>
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    {supplier.name} · {supplier.area} · {distanceKm} km · ~{estimatedDeliveryMinutes}m ETA (Demo)
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono font-bold text-sm">{formatINR(part.unitPriceInr)}</div>
                  <div className="text-[11px] text-emerald-600 font-medium">
                    {part.quantityAvailable} in stock
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Innovations */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Core Platform Innovations
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: <Camera className="w-5 h-5 text-[#FF6B35]" />,
              title: 'OCR + Guided Identification',
              desc: 'Browser OCR extracts label codes while guided spec entry handles damaged parts without faking vision AI.',
              action: () => setActiveSection('ai-identify'),
            },
            {
              icon: <ShieldCheck className="w-5 h-5 text-[#16A34A]" />,
              title: 'Rule-Based Compatibility',
              desc: 'Blocks incompatible voltages/bores and requires maintenance engineer sign-off for potential alternatives.',
              action: () => setActiveSection('smart-search'),
            },
            {
              icon: <FileSpreadsheet className="w-5 h-5 text-blue-600" />,
              title: 'Paper & Excel Digitization',
              desc: 'CSV, Excel (.xlsx), and register OCR staging table with duplicate and missing-field validation.',
              action: () => {
                setRole('supplier');
                setActiveSection('inventory-digitization');
              },
            },
            {
              icon: <MapPin className="w-5 h-5 text-red-600" />,
              title: '3D Isometric & Geo Network',
              desc: 'Interactive 3D cluster twin + Leaflet/SVG map connecting Hingna, Butibori, MIHAN, Wadi, and Kalmeshwar.',
              action: () => setActiveSection('network-map'),
            },
          ].map((card) => (
            <button
              key={card.title}
              onClick={card.action}
              className="text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-[#FF6B35] hover:-translate-y-0.5 transition-all space-y-2"
            >
              <div>{card.icon}</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">{card.title}</div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {card.desc}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Stakeholder Benefits */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Factory className="w-4 h-4 text-[#FF6B35]" />
            For Factories & Maintenance Teams
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              Discover nearby verified-demo stock in seconds
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              Inspect procedural 3D specs & compare alternatives
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              Track emergency procurement to line restart
            </li>
          </ul>
          <button
            onClick={() => {
              setRole('factory');
              setActiveSection('factory-dashboard');
            }}
            className="text-xs font-semibold text-[#FF6B35] hover:underline"
          >
            Open Factory Dashboard →
          </button>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Warehouse className="w-4 h-4 text-blue-600" />
            For Local Dealers & Surplus Cribs
          </div>
          <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              Digitize paper registers & Excel sheets quickly
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              Receive high-urgency local RFQs instantly
            </li>
            <li className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              Monetize slow-moving emergency spares
            </li>
          </ul>
          <button
            onClick={() => {
              setRole('supplier');
              setActiveSection('supplier-dashboard');
            }}
            className="text-xs font-semibold text-[#FF6B35] hover:underline"
          >
            Open Supplier Dashboard →
          </button>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Calculator className="w-4 h-4 text-emerald-600" />
            Illustrative Impact & Scalability
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Explore the interactive Downtime Financial Calculator, 3D Isometric Network, and our 4-phase expansion roadmap from Hingna MIDC to nationwide clusters.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setActiveSection('downtime-calculator')}
              className="text-xs font-semibold text-[#FF6B35] hover:underline"
            >
              Impact Calculator →
            </button>
            <button
              onClick={() => setActiveSection('roadmap-business')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:underline"
            >
              <Layers className="w-3.5 h-3.5" />
              Roadmap & Business Model
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
