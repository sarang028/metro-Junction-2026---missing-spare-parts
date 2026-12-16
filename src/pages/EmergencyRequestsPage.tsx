import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Plus,
  ShieldAlert,
  Siren,
  Truck,
  Upload,
} from 'lucide-react';
import { usePartBridge } from '../context/PartBridgeContext';
import { PartCategory, UrgencyLevel } from '../types/partbridge';
import {
  CompatibilityBadge,
  UrgencyBadge,
  WorkflowStatusBadge,
} from '../components/BadgePrimitives';
import { formatElapsedTimer, formatINR, formatRelativeTime } from '../utils/geoAndFormat';

const WORKFLOW_STAGES = [
  'Request Created',
  'Suppliers Notified',
  'Offers Received',
  'Part Confirmed',
  'Order Accepted',
  'Dispatched',
  'Delivered',
  'Production Restarted',
];

export const EmergencyRequestsPage: React.FC = () => {
  const {
    activeFactory,
    suppliers,
    requests,
    createEmergencyRequest,
    approveAlternativeEngineer,
    acceptOfferAndCreateOrder,
    setActiveSection,
    pushToast,
  } = usePartBridge();

  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const [showCreateForm, setShowCreateForm] = useState(true);
  const [machineName, setMachineName] = useState('Haas VF-3 CNC Mill (Spindle Drive)');
  const [requiredPartName, setRequiredPartName] = useState('Deep Groove Ball Bearing 6205-2RS');
  const [partNumber, setPartNumber] = useState('SKF 6205-2RSH');
  const [category, setCategory] = useState<PartCategory>('Bearings');
  const [quantity, setQuantity] = useState(1);
  const [urgency, setUrgency] = useState<UrgencyLevel>('Critical');
  const [hourlyCost, setHourlyCost] = useState(activeFactory.hourlyDowntimeLossInr);
  const [requiredMins, setRequiredMins] = useState(45);
  const [dimensions, setDimensions] = useState('25 x 52 x 15 mm');
  const [boreMm, setBoreMm] = useState('25');
  const [voltage, setVoltage] = useState('');
  const [notes, setNotes] = useState('Main spindle front bearing seized during batch run. Line stopped.');
  const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);
  const [engineerSignOffName, setEngineerSignOffName] = useState(activeFactory.contactEngineer);
  const [expandedSpecId, setExpandedSpecId] = useState<string | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requiredPartName.trim()) {
      pushToast('Missing Part Name', 'Please specify the required spare part.', 'error');
      return;
    }
    createEmergencyRequest({
      factoryId: activeFactory.id,
      machineName,
      requiredPartName,
      partNumber,
      category,
      quantity,
      urgency,
      hourlyDowntimeCostInr: hourlyCost,
      requiredDeliveryMinutes: requiredMins,
      requiredSpecs: {
        dimensions: dimensions || undefined,
        boreMm: boreMm ? Number(boreMm) : undefined,
        voltage: voltage || undefined,
      },
      additionalNotes: notes,
      imagePreviewDataUrl: imagePreview,
    });
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Emergency Spare Part Requests & Supplier Offers
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Requests broadcast immediately to simulated Nagpur suppliers; offers sync across Factory and Supplier roles.
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-md bg-[#DC2626] hover:bg-red-700 text-white"
        >
          <Plus className="w-4 h-4" />
          {showCreateForm ? 'Hide Request Form' : 'New Emergency Request'}
        </button>
      </div>

      {/* Creation Form */}
      {showCreateForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border-2 border-red-500/30 bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Siren className="w-5 h-5 text-red-600" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Raise Emergency Breakdown Request ({activeFactory.name} · {activeFactory.area})
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-500">
              Location: {activeFactory.area}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Machine Name *
              </label>
              <input
                required
                type="text"
                value={machineName}
                onChange={(e) => setMachineName(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Required Spare Part *
              </label>
              <input
                required
                type="text"
                value={requiredPartName}
                onChange={(e) => setRequiredPartName(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Part / Model Number
              </label>
              <input
                type="text"
                value={partNumber}
                onChange={(e) => setPartNumber(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PartCategory)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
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
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Urgency Level
              </label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              >
                <option value="Critical">Critical (Line Stopped)</option>
                <option value="High">High (Degraded Output)</option>
                <option value="Normal">Normal (Preventive)</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Quantity Required
              </label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Est. Hourly Downtime Loss (₹)
              </label>
              <input
                type="number"
                min={1000}
                step={500}
                value={hourlyCost}
                onChange={(e) => setHourlyCost(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Max Delivery Time (Minutes)
              </label>
              <input
                type="number"
                min={15}
                step={5}
                value={requiredMins}
                onChange={(e) => setRequiredMins(Number(e.target.value))}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Dimensions (e.g., 25 x 52 x 15 mm)
              </label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Shaft Bore (mm, if applicable)
              </label>
              <input
                type="number"
                value={boreMm}
                onChange={(e) => setBoreMm(e.target.value)}
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Voltage (if applicable)
              </label>
              <input
                type="text"
                value={voltage}
                onChange={(e) => setVoltage(e.target.value)}
                placeholder="e.g., 24V DC"
                className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Optional Component Photo
              </label>
              <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-dashed border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
                <Upload className="w-3.5 h-3.5" />
                {imagePreview ? 'Photo Attached' : 'Attach Image'}
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Additional Technical Requirements
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold uppercase tracking-wide rounded-md bg-[#DC2626] hover:bg-red-700 text-white shadow-sm"
            >
              <Siren className="w-4 h-4" />
              Broadcast Emergency Request Now
            </button>
          </div>
        </form>
      )}

      {/* Request Cards */}
      <div className="space-y-4">
        {requests.map((req) => {
          const currentStageIndex = WORKFLOW_STAGES.indexOf(req.status);
          const isOpen = req.status !== 'Production Restarted';
          const elapsedHrs = Math.max(
            0.01,
            (Date.now() - new Date(req.breakdownStartedIso).getTime()) / 3600000
          );
          const accruedLoss = Math.round(elapsedHrs * req.hourlyDowntimeCostInr);
          const specsExpanded = expandedSpecId === req.id;

          return (
            <div
              key={req.id}
              className={`rounded-lg border bg-white dark:bg-slate-900 overflow-hidden transition-all ${
                req.urgency === 'Critical' && isOpen
                  ? 'border-red-500/60 shadow-md ring-1 ring-red-500/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="p-4 sm:p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                        {req.id}
                      </span>
                      <UrgencyBadge urgency={req.urgency} />
                      <WorkflowStatusBadge status={req.status} />
                      {req.urgency === 'Critical' && isOpen && (
                        <>
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-mono font-bold rounded bg-red-600 text-white">
                            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                            <Clock className="w-3 h-3" />
                            Line Down: {formatElapsedTimer(req.breakdownStartedIso)}
                          </span>
                          <span className="px-2 py-0.5 text-xs font-mono font-semibold rounded bg-red-600/15 text-red-700 dark:text-red-300 border border-red-500/30">
                            Accrued Loss: ~{formatINR(accruedLoss)}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {req.requiredPartName} — <span className="font-mono">{req.partNumber}</span> (Qty: {req.quantity})
                    </h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <strong>{req.factoryName}</strong> ({req.area}) · Machine: {req.machineName} · Est. Loss: <strong className="text-red-600 dark:text-red-400">{formatINR(req.hourlyDowntimeCostInr)}/hr</strong> · Target ETA: {req.requiredDeliveryMinutes}m
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedSpecId(specsExpanded ? null : req.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {specsExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                      Technical Specs
                    </button>
                    {req.status === 'Order Accepted' ||
                    req.status === 'Dispatched' ||
                    req.status === 'Delivered' ? (
                      <button
                        onClick={() => setActiveSection('order-tracking')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded bg-[#0B1220] dark:bg-[#FF6B35] text-white shrink-0"
                      >
                        <Truck className="w-4 h-4" />
                        Track Delivery
                      </button>
                    ) : null}
                  </div>
                </div>

                {specsExpanded && (
                  <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-xs grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <span className="text-slate-500">Category:</span>{' '}
                      <strong className="text-slate-900 dark:text-white">{req.category}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Dimensions:</span>{' '}
                      <strong className="font-mono">{req.requiredSpecs.dimensions || '—'}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Bore / Voltage:</span>{' '}
                      <strong className="font-mono">
                        {req.requiredSpecs.boreMm ? `${req.requiredSpecs.boreMm}mm` : ''}
                        {req.requiredSpecs.voltage ? ` ${req.requiredSpecs.voltage}` : ''}
                        {!req.requiredSpecs.boreMm && !req.requiredSpecs.voltage ? '—' : ''}
                      </strong>
                    </div>
                    <div className="sm:col-span-3 text-slate-600 dark:text-slate-300">
                      <strong>Notes:</strong> {req.additionalNotes || 'None'}
                    </div>
                  </div>
                )}

                {/* 8-Stage Progress Stepper */}
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 pt-1">
                  {WORKFLOW_STAGES.map((stage, i) => {
                    const reached = currentStageIndex >= i;
                    return (
                      <div key={stage} className="space-y-1">
                        <div
                          className={`h-1.5 rounded-full ${
                            reached ? 'bg-[#16A34A]' : 'bg-slate-200 dark:bg-slate-800'
                          }`}
                        />
                        <div
                          className={`text-[10px] leading-tight ${
                            reached
                              ? 'font-semibold text-slate-800 dark:text-slate-100'
                              : 'text-slate-400'
                          }`}
                        >
                          {stage}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Offers Section */}
                <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                    Supplier Quotations ({req.offers.length}) · Notified {req.notifiedSupplierIds.length} suppliers
                  </div>

                  {req.offers.length === 0 ? (
                    <div className="text-xs text-slate-500 italic py-2">
                      Awaiting supplier confirmation. Switch to <strong>Spare Part Supplier</strong> role in the top bar to confirm stock and submit a live quotation!
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {req.offers.map((offer) => {
                        const sup = suppliers.find((s) => s.id === offer.supplierId);
                        const needsApproval =
                          offer.engineerApprovalRequired && !offer.engineerApproved;
                        return (
                          <div
                            key={offer.id}
                            className={`rounded-md border p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                              offer.status === 'Accepted'
                                ? 'border-emerald-500/40 bg-emerald-500/5'
                                : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30'
                            }`}
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold text-slate-900 dark:text-white">
                                  {sup?.name || offer.supplierId}
                                </span>
                                <span className="text-[11px] text-slate-500">
                                  ({sup?.area}) · Responded {formatRelativeTime(offer.respondedAtIso)}
                                </span>
                                <CompatibilityBadge status={offer.compatibilityStatus} />
                              </div>
                              <div className="text-xs text-slate-600 dark:text-slate-300">
                                Stock Confirmed: <strong>{offer.availableQuantity} units</strong> · Quote: <strong>{formatINR(offer.quotedPriceInr)}/unit</strong> + {formatINR(offer.deliveryChargeInr)} delivery · ETA: <strong>{offer.estimatedDeliveryMinutes} mins</strong>
                              </div>
                              <div className="text-[11px] text-slate-500">{offer.notes}</div>

                              {needsApproval && req.status !== 'Production Restarted' && (
                                <div className="mt-2 flex flex-wrap items-center gap-2 rounded bg-amber-500/10 border border-amber-500/30 px-2.5 py-1.5">
                                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                                  <span className="text-[11px] text-amber-800 dark:text-amber-200">
                                    Alternative requires maintenance engineer approval:
                                  </span>
                                  <input
                                    type="text"
                                    value={engineerSignOffName}
                                    onChange={(e) => setEngineerSignOffName(e.target.value)}
                                    className="px-2 py-0.5 text-[11px] rounded border border-amber-500/40 bg-white dark:bg-slate-900"
                                  />
                                  <button
                                    onClick={() =>
                                      approveAlternativeEngineer(
                                        req.id,
                                        offer.id,
                                        engineerSignOffName
                                      )
                                    }
                                    className="px-2 py-0.5 text-[11px] font-semibold rounded bg-amber-600 text-white hover:bg-amber-700"
                                  >
                                    Engineer Approve
                                  </button>
                                </div>
                              )}
                            </div>

                            <div className="shrink-0">
                              {offer.status === 'Accepted' ? (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                  <CheckCircle2 className="w-4 h-4" />
                                  Accepted
                                </span>
                              ) : req.status === 'Offers Received' ||
                                req.status === 'Part Confirmed' ? (
                                <button
                                  disabled={needsApproval}
                                  onClick={() => {
                                    const ord = acceptOfferAndCreateOrder(req.id, offer.id);
                                    if (ord) setActiveSection('order-tracking');
                                  }}
                                  className="px-3.5 py-2 text-xs font-semibold rounded bg-[#16A34A] hover:bg-emerald-700 text-white disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  Accept Offer & Place Order
                                </button>
                              ) : (
                                <span className="text-xs text-slate-400">{offer.status}</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
