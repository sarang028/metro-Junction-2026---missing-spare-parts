import React from 'react';
import { CheckCircle2, Clock, Info, PackageCheck, Truck } from 'lucide-react';
import { usePartBridge } from '../context/PartBridgeContext';
import { WorkflowStatusBadge } from '../components/BadgePrimitives';
import { formatINR, formatRelativeTime } from '../utils/geoAndFormat';

export const OrderTrackingPage: React.FC = () => {
  const { orders, advanceOrderStatus, setActiveSection } = usePartBridge();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Emergency Order & Delivery Tracking
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Simulated dispatch progression synchronized across Supplier and Factory views.
          </p>
        </div>
        <button
          onClick={() => setActiveSection('downtime-calculator')}
          className="px-3.5 py-2 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          Open Downtime Savings Calculator
        </button>
      </div>

      <div className="rounded-md border border-blue-500/30 bg-blue-500/5 px-4 py-2.5 text-xs text-blue-800 dark:text-blue-300 flex items-center gap-2">
        <Info className="w-4 h-4 shrink-0" />
        <span>
          <strong>Prototype Notice:</strong> Delivery status transitions use explicit demo controls below to simulate courier dispatch and gate arrival — no live GPS telemetry is claimed.
        </span>
      </div>

      <div className="space-y-4">
        {orders.map((order) => (
          <div
            key={order.id}
            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                    {order.id}
                  </span>
                  <WorkflowStatusBadge status={order.currentStatus} />
                  {order.engineerApprovedAlternative && (
                    <span className="px-2 py-0.5 text-[11px] font-medium rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      Engineer-Approved Alternative
                    </span>
                  )}
                </div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {order.partName} (<span className="font-mono">{order.partNumber}</span>) × {order.quantity}
                </h2>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <strong>From:</strong> {order.supplierName} → <strong>To:</strong> {order.factoryName}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="text-right">
                  <div className="text-xs text-slate-500">
                    Part: {formatINR(order.partTotalInr)} + Delivery: {formatINR(order.deliveryChargeInr)}
                  </div>
                  <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                    Total: {formatINR(order.totalAmountInr)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Est. Delivery: ~{order.estimatedDeliveryMinutes} mins (Demo)
                  </div>
                </div>

                {/* Explicit Demo Controls for Lifecycle Progression */}
                <div className="flex flex-wrap gap-2">
                  {order.currentStatus === 'Order Accepted' && (
                    <button
                      onClick={() => advanceOrderStatus(order.id, 'Dispatched')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded bg-[#FF6B35] text-white hover:bg-[#e55a27]"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      Dispatch Part (Demo)
                    </button>
                  )}
                  {order.currentStatus === 'Dispatched' && (
                    <button
                      onClick={() => advanceOrderStatus(order.id, 'Delivered')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      Mark Delivered (Demo)
                    </button>
                  )}
                  {order.currentStatus === 'Delivered' && (
                    <button
                      onClick={() => advanceOrderStatus(order.id, 'Production Restarted')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded bg-[#16A34A] text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Confirm Production Restarted
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Savings summary if restarted */}
            {order.currentStatus === 'Production Restarted' && (
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                  Production Line Restarted — Estimated Downtime Avoided: {order.downtimeAvoidedHours} hours (vs {order.traditionalBaselineHours}h baseline)
                </span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-300">
                  Est. Downtime Savings: {formatINR(order.estimatedSavingsInr || 0)} (Illustrative Demo)
                </span>
              </div>
            )}

            {/* Activity Timeline */}
            <div className="space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Activity Timeline
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {order.timeline.map((ev, idx) => (
                  <div
                    key={`${ev.status}-${idx}`}
                    className="rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {ev.status}
                      </span>
                      <span className="text-[10px] text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatRelativeTime(ev.timestampIso)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                      {ev.note}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
