import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePartBridge } from '../context/PartBridgeContext';
import { INDUSTRIAL_AREA_META } from '../data/nagpurDataset';
import { IndustrialArea } from '../types/partbridge';
import { formatINR } from '../utils/geoAndFormat';

const PIE_COLORS = ['#16A34A', '#F59E0B', '#DC2626', '#64748B'];

export const AdminDashboardPage: React.FC = () => {
  const { factories, suppliers, parts, requests, orders } = usePartBridge();
  const [areaFilter, setAreaFilter] = useState<IndustrialArea | 'All'>('All');
  const [dateRange, setDateRange] = useState<'all' | '7d' | '30d'>('all');

  const filteredRequests = useMemo(() => {
    const now = Date.now();
    const maxAgeMs =
      dateRange === '7d'
        ? 7 * 86400 * 1000
        : dateRange === '30d'
          ? 30 * 86400 * 1000
          : Infinity;
    return requests.filter((r) => {
      if (areaFilter !== 'All' && r.area !== areaFilter) return false;
      if (now - new Date(r.createdAtIso).getTime() > maxAgeMs) return false;
      return true;
    });
  }, [requests, areaFilter, dateRange]);

  const filteredOrders = useMemo(() => {
    const reqIds = new Set(filteredRequests.map((r) => r.id));
    return orders.filter((o) => reqIds.has(o.requestId));
  }, [orders, filteredRequests]);

  const fulfilledCount = filteredRequests.filter(
    (r) => r.status === 'Production Restarted' || r.status === 'Delivered'
  ).length;
  const unfulfilledCount = filteredRequests.filter(
    (r) => r.status === 'Request Created' || r.status === 'Suppliers Notified'
  ).length;

  const avgResponseMins = Math.round(
    suppliers.reduce((s, sup) => s + sup.avgResponseMinutes, 0) / Math.max(1, suppliers.length)
  );
  const completedWithHours = filteredOrders.filter((o) => o.actualHoursToRestart !== undefined);
  const avgFulfillmentHrs = completedWithHours.length
    ? (
        completedWithHours.reduce((s, o) => s + (o.actualHoursToRestart || 0), 0) /
        completedWithHours.length
      ).toFixed(1)
    : '1.1';

  const totalAvoidedHours = filteredOrders.reduce(
    (s, o) => s + (o.downtimeAvoidedHours || 0),
    0
  );
  const totalSavingsInr = filteredOrders.reduce(
    (s, o) => s + (o.estimatedSavingsInr || 0),
    0
  );

  // Charts
  const areaChartData = (Object.keys(INDUSTRIAL_AREA_META) as IndustrialArea[]).map((area) => {
    const reqs = filteredRequests.filter((r) => r.area === area);
    const done = reqs.filter((r) => r.status === 'Production Restarted').length;
    return {
      area: area.replace(' MIDC', ''),
      total: reqs.length,
      fulfilled: done,
    };
  });

  const categoryChartData = useMemo(() => {
    const counts = new Map<string, number>();
    filteredRequests.forEach((r) => {
      counts.set(r.category, (counts.get(r.category) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [filteredRequests]);

  const freshnessData = [
    {
      name: 'Recently confirmed',
      value: parts.filter((p) => p.freshnessStatus === 'Recently confirmed').length,
    },
    {
      name: 'Confirmation required',
      value: parts.filter((p) => p.freshnessStatus === 'Confirmation required').length,
    },
    {
      name: 'Outdated',
      value: parts.filter((p) => p.freshnessStatus === 'Outdated').length,
    },
    {
      name: 'Out of stock',
      value: parts.filter((p) => p.freshnessStatus === 'Out of stock').length,
    },
  ];

  const trendData = useMemo(() => {
    return [
      { week: 'W-4', requests: 3, fulfillmentRate: 88, avgResponseMin: 18 },
      { week: 'W-3', requests: 5, fulfillmentRate: 92, avgResponseMin: 15 },
      { week: 'W-2', requests: 6, fulfillmentRate: 94, avgResponseMin: 13 },
      {
        week: 'Current',
        requests: Math.max(4, filteredRequests.filter((r) => Date.now() - new Date(r.createdAtIso).getTime() <= 7 * 86400 * 1000).length),
        fulfillmentRate: filteredRequests.length
          ? Math.round((fulfilledCount / filteredRequests.length) * 100)
          : 95,
        avgResponseMin: avgResponseMins,
      },
    ];
  }, [filteredRequests, fulfilledCount, avgResponseMins]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Industrial Network Administrator Analytics (Demo Cluster)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Simulated Nagpur cluster governance, fulfillment telemetry, and inventory freshness oversight.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Filter by industrial area"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value as IndustrialArea | 'All')}
            className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="All">All 5 Industrial Areas</option>
            {(Object.keys(INDUSTRIAL_AREA_META) as IndustrialArea[]).map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by date range"
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as 'all' | '7d' | '30d')}
            className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <option value="all">All Demo History</option>
            <option value="30d">Last 30 Days</option>
            <option value="7d">Last 7 Days</option>
          </select>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
        {[
          { label: 'Demo Factories', val: String(factories.length), sub: '5 Nagpur clusters' },
          { label: 'Active Demo Suppliers', val: String(suppliers.length), sub: `Avg resp ~${avgResponseMins}m` },
          { label: 'Total Listed Parts', val: String(parts.length), sub: '12 industrial categories' },
          {
            label: 'Emergency Requests',
            val: String(filteredRequests.length),
            sub: `${fulfilledCount} fulfilled · ${unfulfilledCount} awaiting quote`,
          },
          {
            label: 'Avg Fulfillment Time',
            val: `${avgFulfillmentHrs} hrs`,
            sub: 'Simulated local recovery',
          },
          {
            label: 'Est. Impact (Demo)',
            val: formatINR(totalSavingsInr),
            sub: `${totalAvoidedHours.toFixed(1)} hrs downtime avoided`,
          },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5"
          >
            <div className="text-[11px] font-medium text-slate-500">{m.label}</div>
            <div className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
              {m.val}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-bold mb-3">Requests & Fulfillments by Industrial Area</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={areaChartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="area" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="total" name="Total Requests" fill="#FF6B35" radius={[4, 4, 0, 0]} />
                <Bar dataKey="fulfilled" name="Fulfilled" fill="#16A34A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-bold mb-3">Most Requested Component Categories</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="category" type="category" width={130} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Requests" fill="#0B1220" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-bold mb-3">
            Simulated Trends: Request Volume & Response Time (mins)
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="avgResponseMin"
                  name="Avg Supplier Response (min)"
                  stroke="#FF6B35"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="fulfillmentRate"
                  name="Fulfillment Rate (%)"
                  stroke="#16A34A"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <h2 className="text-sm font-bold mb-3">Network Inventory Freshness Distribution</h2>
          <div className="h-64 flex flex-col sm:flex-row items-center">
            <div className="w-full sm:w-2/3 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={freshnessData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {freshnessData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-full sm:w-1/3 space-y-2 text-xs">
              {freshnessData.map((d, idx) => (
                <div key={d.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx] }}
                    />
                    {d.name}
                  </span>
                  <span className="font-mono font-bold">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
