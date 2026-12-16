import React, { useState } from 'react';
import { AlertOctagon, Clock, MapPin, ShieldCheck, X } from 'lucide-react';
import { SparePart, SupplierEntity } from '../types/partbridge';
import { FreshnessBadge } from './BadgePrimitives';
import { formatRelativeTime } from '../utils/geoAndFormat';

interface SupplierTrustModalProps {
  supplier: SupplierEntity;
  part: SparePart;
  onClose: () => void;
  onReportIncorrect: (partId: string, reason: string) => void;
}

export const SupplierTrustModal: React.FC<SupplierTrustModalProps> = ({
  supplier,
  part,
  onClose,
  onReportIncorrect,
}) => {
  const [reason, setReason] = useState('Stock quantity mismatch / outdated shelf count');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onReportIncorrect(part.id, reason);
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">
        <div className="flex items-start justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-600">
              Demonstration Trust & Verification Profile
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              {supplier.name}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            aria-label="Close supplier profile"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-md bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
            <strong>Demo Notice:</strong> All supplier profiles, verification badges, and reliability metrics shown here are simulated demonstration data — not real-world official certifications.
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Supplier Type</div>
              <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{supplier.type}</div>
            </div>
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Demo Verification Status</div>
              <div className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
                {supplier.demoVerificationStatus}
              </div>
            </div>
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Simulated Reliability Index</div>
              <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {supplier.simulatedReliabilityScore}/100 (Demo)
              </div>
            </div>
            <div className="p-3 rounded border border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500">Simulated Order History</div>
              <div className="font-semibold text-slate-900 dark:text-white mt-0.5">
                {supplier.completedDemoOrders} demo fulfillments
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-slate-400" />
              <span>{supplier.address} ({supplier.area})</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-400" />
              <span>
                Operating: {supplier.operatingHours} · Avg response: ~{supplier.avgResponseMinutes} mins (Demo)
              </span>
            </div>
          </div>

          <div className="rounded-md border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Part Freshness & Condition
              </span>
              <FreshnessBadge status={part.freshnessStatus} />
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <div>
                <strong>Condition:</strong> {part.condition} · <strong>Warranty:</strong> {part.warrantyInfo}
              </div>
              <div>
                <strong>Last Stock Update:</strong> {formatRelativeTime(part.lastUpdatedIso)}
                {part.lastConfirmedIso && ` · Confirmed ${formatRelativeTime(part.lastConfirmedIso)}`}
              </div>
            </div>
          </div>

          {/* Report Incorrect Inventory */}
          <form onSubmit={handleSubmit} className="rounded-md border border-red-500/30 bg-red-500/5 p-3.5 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-400">
              <AlertOctagon className="w-4 h-4" />
              Report Incorrect Inventory or Outdated Stock
            </div>
            {submitted ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                Flag recorded. Listing freshness updated to "Confirmation required" across the demo network.
              </p>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-semibold rounded bg-red-600 text-white hover:bg-red-700 shrink-0"
                >
                  Flag Listing
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
