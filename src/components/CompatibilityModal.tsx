import React, { useState } from 'react';
import { CheckCircle2, ShieldAlert, X, XCircle, AlertTriangle } from 'lucide-react';
import { CompatibilityEvaluation, SparePart, SupplierEntity } from '../types/partbridge';
import { RequestedPartSpec } from '../engines/compatibilityEngine';
import { CompatibilityBadge, FreshnessBadge } from './BadgePrimitives';
import { formatINR } from '../utils/geoAndFormat';

interface CompatibilityModalProps {
  requested: RequestedPartSpec;
  candidate: SparePart;
  supplier: SupplierEntity;
  evaluation: CompatibilityEvaluation;
  onClose: () => void;
  onUseForRequest?: (part: SparePart, engineerApproved?: string) => void;
}

export const CompatibilityModal: React.FC<CompatibilityModalProps> = ({
  requested,
  candidate,
  supplier,
  evaluation,
  onClose,
  onUseForRequest,
}) => {
  const [engineerName, setEngineerName] = useState('Rajesh Deshmukh (Maint. Lead)');
  const [engineerChecked, setEngineerChecked] = useState(false);

  const canProceed =
    evaluation.status === 'Exact specification match' ||
    (evaluation.status === 'Potential alternative — verification required' &&
      engineerChecked &&
      engineerName.trim().length > 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compat-modal-title"
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Rule-Based Compatibility Intelligence Engine (No AI Guesswork)
            </p>
            <h2 id="compat-modal-title" className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              Side-by-Side Technical Comparison
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            aria-label="Close comparison"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3.5">
            <CompatibilityBadge status={evaluation.status} />
            <span className="text-xs text-slate-600 dark:text-slate-300">
              Candidate Price: <strong className="text-slate-900 dark:text-white">{formatINR(candidate.unitPriceInr)}</strong> · Stock: <strong>{candidate.quantityAvailable}</strong>
            </span>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {evaluation.summary}
          </p>

          {/* Header cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-md border border-slate-200 dark:border-slate-700 p-3 bg-slate-50/70 dark:bg-slate-800/40">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Requested Component
              </div>
              <div className="font-semibold text-slate-900 dark:text-white mt-1">
                {requested.partName || requested.partNumber || 'Requested Component'}
              </div>
              <div className="text-xs font-mono text-slate-600 dark:text-slate-400 mt-0.5">
                {requested.partNumber || 'Part # not specified'} · {requested.category || 'Category any'}
              </div>
            </div>

            <div className="rounded-md border border-slate-200 dark:border-slate-700 p-3 bg-slate-50/70 dark:bg-slate-800/40">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Candidate Listing
                </span>
                <FreshnessBadge status={candidate.freshnessStatus} />
              </div>
              <div className="font-semibold text-slate-900 dark:text-white mt-1">
                {candidate.partName}
              </div>
              <div className="text-xs font-mono text-slate-600 dark:text-slate-400 mt-0.5">
                {candidate.partNumber} · {supplier.name}
              </div>
            </div>
          </div>

          {/* Side-by-side table */}
          <div className="overflow-x-auto rounded-md border border-slate-200 dark:border-slate-800">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-100 dark:bg-slate-800 text-xs uppercase text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2.5">Parameter</th>
                  <th className="px-3 py-2.5">Requested</th>
                  <th className="px-3 py-2.5">Candidate</th>
                  <th className="px-3 py-2.5">Rule Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {evaluation.rows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-3 py-4 text-center text-slate-500">
                      Add structured dimensions or voltage in the request/search filter to compare individual parameters.
                    </td>
                  </tr>
                ) : (
                  evaluation.rows.map((row) => (
                    <tr key={row.field} className="bg-white dark:bg-slate-900">
                      <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                        {row.field}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {row.requestedValue}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-800 dark:text-slate-100">
                        {row.candidateValue}
                      </td>
                      <td className="px-3 py-2.5 text-xs">
                        <div className="flex items-start gap-1.5">
                          {row.match === 'match' && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          )}
                          {row.match === 'partial' && (
                            <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          )}
                          {row.match === 'mismatch' && (
                            <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                          )}
                          {row.match === 'missing' && (
                            <AlertTriangle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <span className="text-slate-600 dark:text-slate-300">{row.explanation}</span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {evaluation.status === 'Incompatible' && (
            <div className="rounded-md border border-red-600/40 bg-red-600/10 p-3.5 text-sm text-red-800 dark:text-red-300">
              <strong>Blocked for Emergency Procurement:</strong> This component has a critical mismatch (e.g., bore diameter, voltage, or series) and cannot be recommended as safe.
            </div>
          )}

          {evaluation.status === 'Potential alternative — verification required' && (
            <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
              <div className="text-sm font-semibold text-amber-900 dark:text-amber-300">
                Maintenance Engineer Approval Required
              </div>
              <p className="text-xs text-amber-800 dark:text-amber-200">
                Because OEM brand, seal type, or clearance differs, a qualified maintenance engineer must verify fitment before dispatching this alternative.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={engineerName}
                  onChange={(e) => setEngineerName(e.target.value)}
                  placeholder="Approving Engineer Name"
                  className="px-3 py-2 text-sm rounded border border-amber-500/40 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                <label className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={engineerChecked}
                    onChange={(e) => setEngineerChecked(e.target.checked)}
                    className="w-4 h-4 accent-[#FF6B35]"
                  />
                  I verify this alternative is safe for this machine.
                </label>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 px-5 py-3.5 bg-slate-50 dark:bg-slate-900/60">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Close
          </button>
          {onUseForRequest && evaluation.status !== 'Incompatible' && (
            <button
              disabled={!canProceed}
              onClick={() =>
                onUseForRequest(
                  candidate,
                  evaluation.requiresEngineerApproval ? engineerName : undefined
                )
              }
              className="px-4 py-2 text-sm font-semibold rounded bg-[#FF6B35] text-white hover:bg-[#e85d2a] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {evaluation.requiresEngineerApproval
                ? 'Approve Alternative & Request'
                : 'Request This Exact Part'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
