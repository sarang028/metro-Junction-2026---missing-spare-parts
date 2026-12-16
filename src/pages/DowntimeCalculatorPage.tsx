import React, { useState } from 'react';
import { Calculator, Info, TrendingDown } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR } from '../utils/geoAndFormat';

export const DowntimeCalculatorPage: React.FC = () => {
  const [hourlyLoss, setHourlyLoss] = useState(20000);
  const [traditionalHours, setTraditionalHours] = useState(12);
  const [partBridgeHours, setPartBridgeHours] = useState(1);
  const [sparePartCost, setSparePartCost] = useState(485);
  const [deliveryCost, setDeliveryCost] = useState(150);

  const traditionalDowntimeCost = hourlyLoss * traditionalHours;
  const partBridgeDowntimeCost = hourlyLoss * partBridgeHours;
  const downtimeAvoidedHours = Math.max(0, traditionalHours - partBridgeHours);
  const estimatedDowntimeSavings = Math.max(0, traditionalDowntimeCost - partBridgeDowntimeCost);
  const procurementExpense = sparePartCost + deliveryCost;

  const chartData = [
    {
      scenario: 'Traditional Sourcing',
      downtimeCost: traditionalDowntimeCost,
      procurementCost: sparePartCost,
    },
    {
      scenario: 'With PartBridge AI',
      downtimeCost: partBridgeDowntimeCost,
      procurementCost: procurementExpense,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Calculator className="w-6 h-6 text-[#FF6B35]" />
          Downtime Financial Impact Calculator
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Interactive emergency sourcing model comparing traditional downtime against local cluster procurement.
        </p>
      </div>

      <div className="rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
        <Info className="w-4 h-4 shrink-0" />
        <span>
          <strong>Illustrative Estimates Only:</strong> Outputs below are deterministic arithmetic projections based on your inputs — not verified real-world financial savings.
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Inputs */}
        <div className="xl:col-span-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Scenario Parameters
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span>Hourly Production Loss (₹)</span>
                <span className="font-mono font-bold">{formatINR(hourlyLoss)}/hr</span>
              </div>
              <input
                type="range"
                min={5000}
                max={100000}
                step={1000}
                value={hourlyLoss}
                onChange={(e) => setHourlyLoss(Number(e.target.value))}
                className="w-full accent-[#FF6B35]"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span>Traditional Spare Part Sourcing Time</span>
                <span className="font-mono font-bold">{traditionalHours} hours</span>
              </div>
              <input
                type="range"
                min={2}
                max={48}
                step={1}
                value={traditionalHours}
                onChange={(e) => setTraditionalHours(Number(e.target.value))}
                className="w-full accent-[#FF6B35]"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span>Estimated PartBridge Sourcing Time</span>
                <span className="font-mono font-bold">{partBridgeHours} hours</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={12}
                step={0.5}
                value={partBridgeHours}
                onChange={(e) => setPartBridgeHours(Number(e.target.value))}
                className="w-full accent-[#16A34A]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <label className="block font-medium mb-1">Spare Part Cost (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={sparePartCost}
                  onChange={(e) => setSparePartCost(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Express Delivery Cost (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={deliveryCost}
                  onChange={(e) => setDeliveryCost(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              setHourlyLoss(20000);
              setTraditionalHours(12);
              setPartBridgeHours(1);
              setSparePartCost(485);
              setDeliveryCost(150);
            }}
            className="text-xs font-semibold text-[#FF6B35] hover:underline"
          >
            Load Hingna MIDC SKF 6205 Demo Preset
          </button>
        </div>

        {/* Outputs & Chart */}
        <div className="xl:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 border-l-4 border-l-red-600">
              <div className="text-xs text-slate-500">Est. Traditional Downtime Cost</div>
              <div className="text-2xl font-bold font-mono text-red-600 mt-1">
                {formatINR(traditionalDowntimeCost)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {formatINR(hourlyLoss)}/hr × {traditionalHours}h
              </div>
            </div>

            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 border-l-4 border-l-blue-600">
              <div className="text-xs text-slate-500">Est. PartBridge Downtime Cost</div>
              <div className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-1">
                {formatINR(partBridgeDowntimeCost)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {formatINR(hourlyLoss)}/hr × {partBridgeHours}h
              </div>
            </div>

            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 border-l-4 border-l-[#16A34A]">
              <div className="text-xs text-slate-500 flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-[#16A34A]" />
                Estimated Downtime Avoided
              </div>
              <div className="text-2xl font-bold font-mono text-[#16A34A] mt-1">
                {downtimeAvoidedHours} hours
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Illustrative recovery delta</div>
            </div>

            <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 border-l-4 border-l-[#FF6B35]">
              <div className="text-xs text-slate-500">Estimated Downtime Savings</div>
              <div className="text-2xl font-bold font-mono text-[#FF6B35] mt-1">
                {formatINR(estimatedDowntimeSavings)}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Separate Part ({formatINR(sparePartCost)}) + Delivery ({formatINR(deliveryCost)}) = {formatINR(procurementExpense)}
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <h3 className="text-sm font-bold mb-3">
              Before vs. After Downtime Cost Comparison (Illustrative)
            </h3>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="scenario" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => formatINR(v)} />
                  <Bar dataKey="downtimeCost" name="Production Downtime Loss" fill="#DC2626" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="procurementCost" name="Part + Delivery Expense" fill="#FF6B35" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
