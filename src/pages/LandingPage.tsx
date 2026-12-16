import React, { useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Camera,
  CheckCircle2,
  Factory,
  FileSpreadsheet,
  Layers,
  MapPin,
  Play,
  Search,
  ShieldCheck,
  Siren,
  Warehouse,
} from 'lucide-react';
import { usePartBridge } from '../context/PartBridgeContext';
import { searchAndRankParts } from '../engines/searchAndRankingEngine';
import { formatINR } from '../utils/geoAndFormat';

export const LandingPage: React.FC = () => {
  const {
    parts,
    suppliers,
    activeFactory,
    setActiveSection,
    setRole,
    startLiveDemo,
  } = usePartBridge();

  const [previewQuery, setPreviewQuery] = useState('SKF 6205');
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

  return (
    <div className="space-y-12 pb-8 w-full max-w-full overflow-x-hidden">
      {/* Hero Section */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0B1220] text-white p-6 sm:p-10 lg:p-12 relative overflow-hidden">
        <div className="max-w-3xl space-y-5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded border border-orange-500/40 bg-orange-500/10 text-orange-300 text-xs font-semibold">
            <Siren className="w-3.5 h-3.5 text-[#FF6B35]" />
            Junction 2027 Prototype · Nagpur Industrial Cluster Demo
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
            One Missing Part Shouldn&apos;t Stop an Entire Factory.
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
            Discover nearby industrial spare parts, confirm availability, and coordinate emergency procurement before downtime becomes a financial disaster.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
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
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-md border border-slate-600 hover:bg-slate-800 text-white"
            >
              <Play className="w-4 h-4 text-[#FF6B35] fill-current" />
              Watch Interactive Demo
            </button>
          </div>

          <p className="text-[11px] text-slate-400">
            Prototype / Demo Environment · ₹0 static architecture · Simulated local dataset (16 factories, 26 suppliers, 108 industrial parts)
          </p>
        </div>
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

      {/* How It Works & Core Innovations */}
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
              desc: 'CSV, SheetJS Excel, and register OCR staging table with duplicate and missing-field validation.',
              action: () => {
                setRole('supplier');
                setActiveSection('inventory-digitization');
              },
            },
            {
              icon: <MapPin className="w-5 h-5 text-red-600" />,
              title: 'Cluster Emergency Dispatch',
              desc: 'Connects Hingna, Butibori, MIHAN, Wadi, and Kalmeshwar suppliers across an 8-stage tracked workflow.',
              action: () => setActiveSection('network-map'),
            },
          ].map((card) => (
            <button
              key={card.title}
              onClick={card.action}
              className="text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-[#FF6B35] transition-colors space-y-2"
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

      {/* Stakeholder Benefits & Quick Shortcuts */}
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
              Compare exact specs vs safe alternatives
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
            Explore the interactive Downtime Financial Calculator, Nagpur Cluster Map, and our 4-phase expansion roadmap from Hingna MIDC to nationwide clusters.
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
