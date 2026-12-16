import React from 'react';
import { ArrowRight, Building2, Cloud, Globe, Layers, Shield, TrendingUp } from 'lucide-react';

export const RoadmapBusinessPage: React.FC = () => {
  const phases = [
    {
      phase: 'Phase 1: Hingna MIDC Pilot',
      scope: 'Handful of SME factories, bearing dealers & repair shops in Hingna MIDC',
      focus: 'Validate sub-hour stock confirmation, WhatsApp/web RFQ alerts, and local runner dispatch.',
    },
    {
      phase: 'Phase 2: Nagpur Industrial Clusters',
      scope: 'Expand across Hingna, Butibori MIDC, MIHAN, Wadi, and Kalmeshwar',
      focus: 'Cross-cluster inventory sharing, standardized part taxonomy, and verified supplier tiers.',
    },
    {
      phase: 'Phase 3: Maharashtra Industrial Belt',
      scope: 'Connect Pune (Chakan/Pimpri), Nashik, Aurangabad, and Nagpur corridors',
      focus: 'Inter-city express logistics partners and regional surplus pooling across sister plants.',
    },
    {
      phase: 'Phase 4: Nationwide Network',
      scope: 'Pan-India industrial spare parts emergency grid',
      focus: 'Enterprise ERP connectors, OEM authorized warranty sync, and cluster resilience analytics.',
    },
  ];

  const futureIntegrations = [
    'AWS / Cloud-native multi-region infrastructure',
    'Real-time transactional database & event queues',
    'SSO & role-based enterprise authentication',
    'SAP / Tally / ERP inventory sync connectors',
    'Trained computer vision for damaged component triage',
    'KYB/GST verified supplier onboarding',
    'WhatsApp Business API emergency alerts',
    'Live 3PL & hyperlocal logistics tracking APIs',
  ];

  const revenueStreams = [
    {
      title: 'Factory Subscription Plans',
      desc: 'Tiered SaaS access for maintenance teams with unlimited emergency broadcasts and multi-plant crib visibility.',
    },
    {
      title: 'Supplier Premium Listings',
      desc: 'Optional featured placement for 24x7 emergency-ready dealers with guaranteed dispatch SLAs.',
    },
    {
      title: 'Emergency Procurement Service Fees',
      desc: 'Small transparent coordination fee on completed urgent transactions.',
    },
    {
      title: 'Enterprise Inventory Integration',
      desc: 'Custom ERP/Tally connectors and cross-plant surplus pooling for multi-site manufacturers.',
    },
    {
      title: 'Industrial Network Analytics',
      desc: 'Aggregated regional failure trends and spare parts demand forecasting for OEMs and distributors.',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Layers className="w-6 h-6 text-[#FF6B35]" />
          Scalability Roadmap & Proposed Business Model
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Informational architecture & go-to-market plan beyond the ₹0 Junction 2027 hackathon prototype.
        </p>
      </div>

      {/* 4-Phase Scalability Roadmap */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#FF6B35]" />
          4-Phase Cluster Expansion Strategy
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {phases.map((p, idx) => (
            <div
              key={p.phase}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2 relative"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 text-[11px] font-bold rounded bg-[#0B1220] dark:bg-[#FF6B35] text-white">
                  Stage {idx + 1}
                </span>
                {idx < 3 && <ArrowRight className="w-4 h-4 text-slate-400 hidden xl:block" />}
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">{p.phase}</div>
              <div className="text-xs font-medium text-[#FF6B35]">{p.scope}</div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{p.focus}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Future Production Integrations */}
      <section className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Cloud className="w-4 h-4 text-blue-600" />
            Planned Post-Hackathon Production Integrations
          </h2>
          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
            Not active in current ₹0 static prototype
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          {futureIntegrations.map((item) => (
            <div
              key={item}
              className="p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex items-center gap-2"
            >
              <Shield className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Proposed Business Model */}
      <section className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#16A34A]" />
            Proposed Future Revenue Streams (Informational)
          </h2>
          <span className="text-[11px] text-slate-500">
            No live payments or claimed revenue in prototype
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {revenueStreams.map((r) => (
            <div
              key={r.title}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1.5"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Building2 className="w-4 h-4 text-[#FF6B35]" />
                {r.title}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {r.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
