import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  IndianRupee,
  Package,
  Plus,
  Send,
  Siren,
  Trash2,
  Truck,
} from 'lucide-react';
import { usePartBridge } from '../context/PartBridgeContext';
import { PartCategory, PartCondition, SparePart } from '../types/partbridge';
import { FreshnessBadge, UrgencyBadge, WorkflowStatusBadge } from '../components/BadgePrimitives';
import { formatINR, formatRelativeTime } from '../utils/geoAndFormat';

export const SupplierDashboardPage: React.FC = () => {
  const {
    activeSupplier,
    parts,
    requests,
    orders,
    submitSupplierQuotation,
    advanceOrderStatus,
    addInventoryPart,
    updateInventoryPart,
    deleteInventoryPart,
    confirmPartStock,
    setActiveSection,
    pushToast,
  } = usePartBridge();

  const supplierParts = useMemo(
    () => parts.filter((p) => p.supplierId === activeSupplier.id),
    [parts, activeSupplier.id]
  );

  const lowStockParts = supplierParts.filter((p) => p.quantityAvailable <= 2);
  const incomingRequests = requests.filter((r) => r.status !== 'Production Restarted');
  const supplierOrders = orders.filter((o) => o.supplierId === activeSupplier.id);
  const activeDispatches = supplierOrders.filter(
    (o) => o.currentStatus === 'Order Accepted' || o.currentStatus === 'Dispatched'
  );
  const completedOrders = supplierOrders.filter(
    (o) => o.currentStatus === 'Production Restarted' || o.currentStatus === 'Delivered'
  );
  const estimatedRevenue = supplierOrders.reduce((s, o) => s + o.totalAmountInr, 0);

  // Quotation modal/inline state per request
  const [quotingReqId, setQuotingReqId] = useState<string | null>(null);
  const [quotePartId, setQuotePartId] = useState<string>('');
  const [quoteQty, setQuoteQty] = useState<number>(5);
  const [quotePrice, setQuotePrice] = useState<number>(485);
  const [quoteDeliveryFee, setQuoteDeliveryFee] = useState<number>(150);
  const [quoteEtaMins, setQuoteEtaMins] = useState<number>(25);
  const [quoteNotes, setQuoteNotes] = useState(
    'Stock physically verified on shelf. 2-wheeler express runner ready.'
  );

  // Quick Add/Edit Part Form
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingPartId, setEditingPartId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [newPartNum, setNewPartNum] = useState('');
  const [newMfg, setNewMfg] = useState('SKF');
  const [newCategory, setNewCategory] = useState<PartCategory>('Bearings');
  const [newCondition, setNewCondition] = useState<PartCondition>('New');
  const [newDims, setNewDims] = useState('');
  const [newQty, setNewQty] = useState(5);
  const [newPrice, setNewPrice] = useState(500);

  const openQuoteForm = (reqId: string) => {
    const req = requests.find((r) => r.id === reqId);
    const matching =
      supplierParts.find(
        (p) =>
          p.partNumber.toLowerCase().includes((req?.partNumber || '').toLowerCase()) ||
          p.category === req?.category
      ) || supplierParts[0];

    setQuotingReqId(reqId);
    if (matching) {
      setQuotePartId(matching.id);
      setQuoteQty(Math.max(1, matching.quantityAvailable));
      setQuotePrice(matching.unitPriceInr);
    }
    setQuoteEtaMins(25);
  };

  const handleSendQuote = (e: React.FormEvent, reqId: string) => {
    e.preventDefault();
    if (!quotePartId) {
      pushToast('Select Inventory Part', 'Choose a part from your inventory to quote.', 'error');
      return;
    }
    submitSupplierQuotation({
      requestId: reqId,
      supplierId: activeSupplier.id,
      partId: quotePartId,
      confirmedAvailable: quoteQty > 0,
      availableQuantity: quoteQty,
      quotedPriceInr: quotePrice,
      deliveryChargeInr: quoteDeliveryFee,
      estimatedDeliveryMinutes: quoteEtaMins,
      notes: quoteNotes,
    });
    setQuotingReqId(null);
  };

  const handleStartEdit = (part: SparePart) => {
    setEditingPartId(part.id);
    setNewName(part.partName);
    setNewPartNum(part.partNumber);
    setNewMfg(part.manufacturer);
    setNewCategory(part.category);
    setNewCondition(part.condition);
    setNewDims(part.specs.dimensions || '');
    setNewQty(part.quantityAvailable);
    setNewPrice(part.unitPriceInr);
    setShowAddForm(true);
  };

  const handleSavePart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPartNum.trim()) return;
    if (editingPartId) {
      updateInventoryPart(editingPartId, {
        partName: newName,
        partNumber: newPartNum,
        manufacturer: newMfg,
        modelNumber: newPartNum,
        category: newCategory,
        condition: newCondition,
        specs: { dimensions: newDims || undefined },
        quantityAvailable: newQty,
        unitPriceInr: newPrice,
        freshnessStatus: newQty > 0 ? 'Recently confirmed' : 'Out of stock',
      });
      pushToast('Inventory Updated', `${newName} saved.`, 'success');
    } else {
      addInventoryPart({
        supplierId: activeSupplier.id,
        partName: newName,
        partNumber: newPartNum,
        manufacturer: newMfg,
        modelNumber: newPartNum,
        category: newCategory,
        condition: newCondition,
        specs: { dimensions: newDims || undefined },
        quantityAvailable: newQty,
        unitPriceInr: newPrice,
        freshnessStatus: newQty > 0 ? 'Recently confirmed' : 'Out of stock',
        warrantyInfo: '12-month demo supplier warranty',
        keywords: [newName.toLowerCase(), newPartNum.toLowerCase(), newMfg.toLowerCase()],
      });
    }
    setShowAddForm(false);
    setEditingPartId(null);
    setNewName('');
    setNewPartNum('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <strong className="text-[#FF6B35]">{activeSupplier.type}</strong> · {activeSupplier.area} · {activeSupplier.demoVerificationStatus}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
            {activeSupplier.name} — Supplier Operations
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Respond to live factory breakdowns, confirm shelf inventory, and coordinate emergency dispatches.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveSection('inventory-digitization')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#FF6B35]" />
            Digitize CSV / Excel / Paper
          </button>
          <button
            onClick={() => {
              setEditingPartId(null);
              setShowAddForm((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded bg-[#0B1220] dark:bg-[#FF6B35] text-white"
          >
            <Plus className="w-4 h-4" />
            Add Inventory Part
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 border-l-4 border-l-red-600">
          <div className="text-xs text-slate-500">Incoming Requests</div>
          <div className="text-2xl font-bold font-mono mt-1">{incomingRequests.length}</div>
        </div>
        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 border-l-4 border-l-blue-600">
          <div className="text-xs text-slate-500">Listed Inventory</div>
          <div className="text-2xl font-bold font-mono mt-1">{supplierParts.length}</div>
        </div>
        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 border-l-4 border-l-amber-500">
          <div className="text-xs text-slate-500">Low Stock Alerts</div>
          <div className="text-2xl font-bold font-mono mt-1">{lowStockParts.length}</div>
        </div>
        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 border-l-4 border-l-[#FF6B35]">
          <div className="text-xs text-slate-500">Active Dispatches</div>
          <div className="text-2xl font-bold font-mono mt-1">{activeDispatches.length}</div>
        </div>
        <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 border-l-4 border-l-[#16A34A] col-span-2 lg:col-span-1">
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <IndianRupee className="w-3 h-3" /> Est. Demo Revenue
          </div>
          <div className="text-2xl font-bold font-mono mt-1">{formatINR(estimatedRevenue)}</div>
          <div className="text-[10px] text-slate-400">{completedOrders.length} completed orders</div>
        </div>
      </div>

      {/* Add / Edit Inventory Modal-like Panel */}
      {showAddForm && (
        <form
          onSubmit={handleSavePart}
          className="rounded-lg border border-orange-500/40 bg-white dark:bg-slate-900 p-4 space-y-3"
        >
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            {editingPartId ? 'Edit Spare Part Listing' : 'Add New Spare Part to Network'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <input
              required
              placeholder="Part Name *"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <input
              required
              placeholder="Part Number *"
              value={newPartNum}
              onChange={(e) => setNewPartNum(e.target.value)}
              className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
            />
            <input
              required
              placeholder="Manufacturer"
              value={newMfg}
              onChange={(e) => setNewMfg(e.target.value)}
              className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as PartCategory)}
              className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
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
            <select
              value={newCondition}
              onChange={(e) => setNewCondition(e.target.value as PartCondition)}
              className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            >
              <option value="New">New</option>
              <option value="Surplus Unused">Surplus Unused</option>
              <option value="Refurbished">Refurbished</option>
            </select>
            <input
              placeholder="Dimensions / Key Spec"
              value={newDims}
              onChange={(e) => setNewDims(e.target.value)}
              className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <input
              type="number"
              min={0}
              placeholder="Qty"
              value={newQty}
              onChange={(e) => setNewQty(Number(e.target.value))}
              className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
            <input
              type="number"
              min={1}
              placeholder="Price (INR)"
              value={newPrice}
              onChange={(e) => setNewPrice(Number(e.target.value))}
              className="px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-semibold rounded bg-[#FF6B35] text-white"
            >
              Save Part
            </button>
          </div>
        </form>
      )}

      {/* Incoming Emergency Requests */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Siren className="w-4 h-4 text-red-600" />
            Incoming Factory Emergency Requests ({incomingRequests.length})
          </h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {incomingRequests.map((req) => {
            const alreadyQuotedByMe = req.offers.some(
              (o) => o.supplierId === activeSupplier.id
            );
            const isQuoting = quotingReqId === req.id;

            return (
              <div key={req.id} className="p-4 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono font-bold">{req.id}</span>
                      <UrgencyBadge urgency={req.urgency} />
                      <WorkflowStatusBadge status={req.status} />
                      <span className="text-[11px] text-slate-500">
                        {formatRelativeTime(req.createdAtIso)}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                      {req.requiredPartName} ({req.partNumber}) × {req.quantity}
                    </div>
                    <div className="text-xs text-slate-500">
                      {req.factoryName} ({req.area}) · Machine: {req.machineName} · Target: {req.requiredDeliveryMinutes} mins
                    </div>
                  </div>

                  <div className="shrink-0">
                    {alreadyQuotedByMe ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                        <CheckCircle2 className="w-4 h-4" />
                        Quotation Submitted
                      </span>
                    ) : req.status === 'Order Accepted' || req.status === 'Dispatched' ? (
                      <span className="text-xs text-slate-400">Assigned to supplier</span>
                    ) : (
                      <button
                        onClick={() => openQuoteForm(req.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded bg-[#FF6B35] text-white hover:bg-[#e55a27]"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Confirm Stock & Submit Quote
                      </button>
                    )}
                  </div>
                </div>

                {/* Quotation Form */}
                {isQuoting && (
                  <form
                    onSubmit={(e) => handleSendQuote(e, req.id)}
                    className="rounded-md border border-orange-500/40 bg-orange-500/5 p-3.5 space-y-3"
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      Submit Quotation as {activeSupplier.name}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
                      <div className="sm:col-span-2">
                        <label className="block font-medium mb-1">Select Part from Stock</label>
                        <select
                          value={quotePartId}
                          onChange={(e) => {
                            const p = supplierParts.find((sp) => sp.id === e.target.value);
                            setQuotePartId(e.target.value);
                            if (p) {
                              setQuotePrice(p.unitPriceInr);
                              setQuoteQty(Math.max(1, p.quantityAvailable));
                            }
                          }}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          {supplierParts.map((sp) => (
                            <option key={sp.id} value={sp.id}>
                              {sp.partNumber} — {sp.partName} (Qty: {sp.quantityAvailable})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block font-medium mb-1">Confirmed Qty</label>
                        <input
                          type="number"
                          min={1}
                          value={quoteQty}
                          onChange={(e) => setQuoteQty(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-medium mb-1">Unit Price (₹)</label>
                        <input
                          type="number"
                          min={1}
                          value={quotePrice}
                          onChange={(e) => setQuotePrice(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-medium mb-1">Delivery ETA (mins)</label>
                        <input
                          type="number"
                          min={10}
                          value={quoteEtaMins}
                          onChange={(e) => setQuoteEtaMins(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                      <input
                        type="number"
                        min={0}
                        value={quoteDeliveryFee}
                        onChange={(e) => setQuoteDeliveryFee(Number(e.target.value))}
                        placeholder="Delivery ₹"
                        className="w-32 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        value={quoteNotes}
                        onChange={(e) => setQuoteNotes(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setQuotingReqId(null)}
                        className="px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 text-xs font-semibold rounded bg-[#16A34A] text-white"
                      >
                        Send Quotation
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Supplier Orders & Dispatches */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#FF6B35]" />
            Accepted Orders & Dispatches ({supplierOrders.length})
          </h2>
        </div>
        {supplierOrders.length === 0 ? (
          <div className="p-6 text-xs text-slate-500 text-center">
            No orders assigned to {activeSupplier.name} yet. Submit a quote above and accept it from the Factory view!
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {supplierOrders.map((ord) => (
              <div
                key={ord.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold">{ord.id}</span>
                    <WorkflowStatusBadge status={ord.currentStatus} />
                  </div>
                  <div className="text-sm font-semibold mt-1">
                    {ord.partName} ({ord.partNumber}) × {ord.quantity} → {ord.factoryName}
                  </div>
                  <div className="text-xs text-slate-500">
                    Total: {formatINR(ord.totalAmountInr)} · Target ETA: {ord.estimatedDeliveryMinutes} mins
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {ord.currentStatus === 'Order Accepted' && (
                    <button
                      onClick={() => advanceOrderStatus(ord.id, 'Dispatched')}
                      className="px-3.5 py-2 text-xs font-semibold rounded bg-[#FF6B35] text-white hover:bg-[#e55a27]"
                    >
                      Dispatch Now (Demo)
                    </button>
                  )}
                  {ord.currentStatus === 'Dispatched' && (
                    <button
                      onClick={() => advanceOrderStatus(ord.id, 'Delivered')}
                      className="px-3.5 py-2 text-xs font-semibold rounded bg-blue-600 text-white hover:bg-blue-700"
                    >
                      Mark Delivered
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Supplier Inventory Table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Package className="w-4 h-4 text-blue-600" />
            Manage Catalog & Shelf Quantities ({supplierParts.length} parts)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase">
              <tr>
                <th className="px-3 py-2.5">Part</th>
                <th className="px-3 py-2.5">Part #</th>
                <th className="px-3 py-2.5">Qty</th>
                <th className="px-3 py-2.5">Price</th>
                <th className="px-3 py-2.5">Freshness</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {supplierParts.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-white">
                    <div>{p.partName}</div>
                    <div className="text-[11px] text-slate-500">
                      {p.category} · {p.condition}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono">{p.partNumber}</td>
                  <td className="px-3 py-2.5">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() =>
                          updateInventoryPart(p.id, {
                            quantityAvailable: Math.max(0, p.quantityAvailable - 1),
                          })
                        }
                        className="w-5 h-5 rounded border border-slate-300 dark:border-slate-700"
                      >
                        -
                      </button>
                      <span className="w-7 text-center font-mono font-bold">
                        {p.quantityAvailable}
                      </span>
                      <button
                        onClick={() =>
                          updateInventoryPart(p.id, {
                            quantityAvailable: p.quantityAvailable + 1,
                          })
                        }
                        className="w-5 h-5 rounded border border-slate-300 dark:border-slate-700"
                      >
                        +
                      </button>
                      {p.quantityAvailable <= 2 && (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 ml-1" />
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono">{formatINR(p.unitPriceInr)}</td>
                  <td className="px-3 py-2.5">
                    <FreshnessBadge status={p.freshnessStatus} />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => confirmPartStock(p.id)}
                        className="px-2 py-1 rounded border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
                      >
                        Confirm Stock
                      </button>
                      <button
                        onClick={() => handleStartEdit(p)}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                        aria-label="Edit part"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteInventoryPart(p.id)}
                        className="p-1 rounded text-red-600 hover:bg-red-500/10"
                        aria-label="Delete part"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
