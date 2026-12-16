import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEMO_EMERGENCY_REQUESTS,
  DEMO_FACTORIES,
  DEMO_ORDERS,
  DEMO_SPARE_PARTS,
  DEMO_SUPPLIERS,
  INITIAL_ACTIVITY_LOG,
} from '../data/nagpurDataset';
import {
  ActivityLogItem,
  EmergencyRequest,
  FactoryEntity,
  InventoryFreshness,
  OrderWorkflowStatus,
  PartCategory,
  PartSpecifications,
  ProcurementOrder,
  SparePart,
  SupplierEntity,
  SupplierOffer,
  ToastMessage,
  UrgencyLevel,
  UserRole,
} from '../types/partbridge';
import { evaluateCompatibility } from '../engines/compatibilityEngine';

export type AppSection =
  | 'landing'
  | 'factory-dashboard'
  | 'smart-search'
  | 'ai-identify'
  | 'emergency-requests'
  | 'order-tracking'
  | 'network-map'
  | 'downtime-calculator'
  | 'supplier-dashboard'
  | 'inventory-digitization'
  | 'admin-dashboard'
  | 'roadmap-business';

export interface DemoStepInfo {
  step: number;
  title: string;
  role: UserRole;
  targetSection: AppSection;
  instruction: string;
}

export const HACKATHON_DEMO_STEPS: DemoStepInfo[] = [
  {
    step: 1,
    title: 'Create Critical Emergency Request',
    role: 'factory',
    targetSection: 'emergency-requests',
    instruction:
      'In Hingna MIDC, Vidarbha Precision Gears has a Haas CNC breakdown (₹20,000/hr loss). Submit a Critical emergency request for an SKF 6205 bearing.',
  },
  {
    step: 2,
    title: 'Upload Sample Bearing Photo / Enter Part #',
    role: 'factory',
    targetSection: 'ai-identify',
    instruction:
      'Click the "SKF 6205-2RSH Bearing Label (Demo)" sample image or enter "SKF 6205" and run the visual/OCR scan.',
  },
  {
    step: 3,
    title: 'Identify Component via Local Matching',
    role: 'factory',
    targetSection: 'ai-identify',
    instruction:
      'Inspect the OCR-extracted part number, missing specification checklist, and local inventory candidates.',
  },
  {
    step: 4,
    title: 'Discover Nearby Nagpur Suppliers',
    role: 'factory',
    targetSection: 'smart-search',
    instruction:
      'Search "SKF 6205 bearing" to view ranked nearby suppliers across Hingna MIDC, distance, ETA, and freshness badges.',
  },
  {
    step: 5,
    title: 'Compare Exact Matches vs Potential Alternatives',
    role: 'factory',
    targetSection: 'smart-search',
    instruction:
      'Click "Compare Compatibility" on SKF 6205-2RSH vs FAG 6205-2RSR or SKF 6206-2RS to verify rule-based matching.',
  },
  {
    step: 6,
    title: 'Switch to Supplier Dashboard',
    role: 'supplier',
    targetSection: 'supplier-dashboard',
    instruction:
      'Use the top role switcher (or Next Step) to switch to "Spare Part Supplier" (Shree Sai Bearing & Mill Stores).',
  },
  {
    step: 7,
    title: 'Confirm Stock & Submit Quotation',
    role: 'supplier',
    targetSection: 'supplier-dashboard',
    instruction:
      'Confirm available stock for the incoming SKF 6205 emergency request and submit a quotation with price & 25-min ETA.',
  },
  {
    step: 8,
    title: 'Return to Factory Dashboard',
    role: 'factory',
    targetSection: 'emergency-requests',
    instruction:
      'Switch back to "Factory / Buyer" to see the supplier quotation synchronized immediately.',
  },
  {
    step: 9,
    title: 'Accept the Quotation',
    role: 'factory',
    targetSection: 'emergency-requests',
    instruction:
      'Review the supplier offer on your emergency request and click "Accept Offer & Place Emergency Order".',
  },
  {
    step: 10,
    title: 'Dispatch the Spare Part',
    role: 'supplier',
    targetSection: 'supplier-dashboard',
    instruction:
      'On the Supplier Dashboard (or Demo Controls), mark the accepted order as "Dispatched".',
  },
  {
    step: 11,
    title: 'Confirm Delivery at Factory Gate',
    role: 'factory',
    targetSection: 'order-tracking',
    instruction:
      'Open Order & Delivery Tracking and click "Mark Delivered" once the express courier reaches Hingna MIDC.',
  },
  {
    step: 12,
    title: 'Confirm Production Restart',
    role: 'factory',
    targetSection: 'order-tracking',
    instruction:
      'Click "Confirm Production Restarted" to close the breakdown loop and record avoided downtime.',
  },
  {
    step: 13,
    title: 'Display Downtime & Financial Savings',
    role: 'factory',
    targetSection: 'downtime-calculator',
    instruction:
      'Review the before-vs-after financial impact (₹2,40,000 traditional loss vs ₹20,000 PartBridge loss = ₹2,20,000 estimated savings).',
  },
];

interface PersistedState {
  role: UserRole;
  activeSection: AppSection;
  activeFactoryId: string;
  activeSupplierId: string;
  darkMode: boolean;
  lowPerfMode: boolean;
  parts: SparePart[];
  requests: EmergencyRequest[];
  orders: ProcurementOrder[];
  activityLog: ActivityLogItem[];
  demoModeActive: boolean;
  demoStep: number;
}

const STORAGE_KEY = 'partbridge_ai_demo_state_v1';

function buildInitialState(): PersistedState {
  return {
    role: 'factory',
    activeSection: 'landing',
    activeFactoryId: DEMO_FACTORIES[0].id,
    activeSupplierId: DEMO_SUPPLIERS[0].id,
    darkMode: false,
    lowPerfMode: false,
    parts: DEMO_SPARE_PARTS,
    requests: DEMO_EMERGENCY_REQUESTS,
    orders: DEMO_ORDERS,
    activityLog: INITIAL_ACTIVITY_LOG,
    demoModeActive: false,
    demoStep: 1,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const def = buildInitialState();
    return {
      ...def,
      ...parsed,
      parts: Array.isArray(parsed.parts) && parsed.parts.length > 0 ? parsed.parts : def.parts,
      requests:
        Array.isArray(parsed.requests) && parsed.requests.length > 0
          ? parsed.requests
          : def.requests,
      orders: Array.isArray(parsed.orders) && parsed.orders.length > 0 ? parsed.orders : def.orders,
      activityLog:
        Array.isArray(parsed.activityLog) && parsed.activityLog.length > 0
          ? parsed.activityLog
          : def.activityLog,
    };
  } catch {
    return buildInitialState();
  }
}

export interface CreateEmergencyRequestInput {
  factoryId: string;
  machineName: string;
  requiredPartName: string;
  partNumber: string;
  category: PartCategory;
  quantity: number;
  urgency: UrgencyLevel;
  hourlyDowntimeCostInr: number;
  requiredDeliveryMinutes: number;
  requiredSpecs: PartSpecifications;
  additionalNotes: string;
  imagePreviewDataUrl?: string;
}

export interface SubmitQuotationInput {
  requestId: string;
  supplierId: string;
  partId: string;
  confirmedAvailable: boolean;
  availableQuantity: number;
  quotedPriceInr: number;
  deliveryChargeInr: number;
  estimatedDeliveryMinutes: number;
  notes: string;
}

interface PartBridgeContextValue {
  role: UserRole;
  setRole: (role: UserRole) => void;
  activeSection: AppSection;
  setActiveSection: (section: AppSection) => void;
  darkMode: boolean;
  toggleDarkMode: () => void;
  lowPerfMode: boolean;
  toggleLowPerfMode: () => void;
  forceWebglFallback: boolean;
  toggleForceWebglFallback: () => void;
  presentationOpen: boolean;
  setPresentationOpen: (open: boolean) => void;
  factories: FactoryEntity[];
  suppliers: SupplierEntity[];
  activeFactory: FactoryEntity;
  setActiveFactoryId: (id: string) => void;
  activeSupplier: SupplierEntity;
  setActiveSupplierId: (id: string) => void;
  parts: SparePart[];
  requests: EmergencyRequest[];
  orders: ProcurementOrder[];
  activityLog: ActivityLogItem[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (title: string, description?: string, type?: ToastMessage['type']) => void;
  // Workflows
  createEmergencyRequest: (input: CreateEmergencyRequestInput) => EmergencyRequest;
  submitSupplierQuotation: (input: SubmitQuotationInput) => void;
  approveAlternativeEngineer: (requestId: string, offerId: string, engineerName: string) => void;
  acceptOfferAndCreateOrder: (requestId: string, offerId: string) => ProcurementOrder | null;
  advanceOrderStatus: (orderId: string, nextStatus: OrderWorkflowStatus, actorNote?: string) => void;
  // Inventory
  addInventoryPart: (part: Omit<SparePart, 'id' | 'lastUpdatedIso' | 'isDemoData'>) => void;
  bulkImportParts: (newParts: Array<Omit<SparePart, 'id' | 'lastUpdatedIso' | 'isDemoData'>>) => void;
  updateInventoryPart: (partId: string, updates: Partial<SparePart>) => void;
  deleteInventoryPart: (partId: string) => void;
  confirmPartStock: (partId: string) => void;
  reportIncorrectInventory: (partId: string, reason: string) => void;
  // Guided Live Demo
  demoModeActive: boolean;
  demoStep: number;
  startLiveDemo: () => void;
  nextDemoStep: () => void;
  prevDemoStep: () => void;
  exitDemo: () => void;
  resetDemoState: () => void;
}

const PartBridgeContext = createContext<PartBridgeContextValue | null>(null);

export const PartBridgeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [forceWebglFallback, setForceWebglFallback] = useState(false);
  const [presentationOpen, setPresentationOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.darkMode);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const pushToast = (
    title: string,
    description?: string,
    type: ToastMessage['type'] = 'info'
  ) => {
    const id = `tst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, description, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const addActivity = (
    role: ActivityLogItem['role'],
    title: string,
    description: string,
    severity: ActivityLogItem['severity']
  ): ActivityLogItem => ({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestampIso: new Date().toISOString(),
    role,
    title,
    description,
    severity,
  });

  const setRole = (role: UserRole) => {
    setState((prev) => {
      let nextSection = prev.activeSection;
      if (role === 'factory' && (prev.activeSection === 'supplier-dashboard' || prev.activeSection === 'inventory-digitization' || prev.activeSection === 'admin-dashboard' || prev.activeSection === 'landing')) {
        nextSection = 'factory-dashboard';
      } else if (role === 'supplier' && prev.activeSection !== 'inventory-digitization') {
        nextSection = 'supplier-dashboard';
      } else if (role === 'admin') {
        nextSection = 'admin-dashboard';
      }
      return { ...prev, role, activeSection: nextSection };
    });
    pushToast(
      `Switched to ${role === 'factory' ? 'Factory / Buyer' : role === 'supplier' ? 'Spare Part Supplier' : 'Network Administrator'}`,
      'Shared demo state preserved across roles.',
      'info'
    );
  };

  const setActiveSection = (activeSection: AppSection) => {
    setState((prev) => ({ ...prev, activeSection }));
  };

  const toggleDarkMode = () => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  const toggleLowPerfMode = () => {
    setState((prev) => {
      const next = !prev.lowPerfMode;
      pushToast(
        next ? 'Low-Performance Graphics Enabled' : 'Full 3D Graphics Enabled',
        next
          ? 'Reduced DPR, simplified shadows, and lightweight visual fallbacks active.'
          : 'Procedural 3D WebGL rendering restored.',
        'info'
      );
      return { ...prev, lowPerfMode: next };
    });
  };

  const toggleForceWebglFallback = () => {
    setForceWebglFallback((v) => !v);
  };

  const setActiveFactoryId = (activeFactoryId: string) => {
    setState((prev) => ({ ...prev, activeFactoryId }));
  };

  const setActiveSupplierId = (activeSupplierId: string) => {
    setState((prev) => ({ ...prev, activeSupplierId }));
  };

  const createEmergencyRequest = (input: CreateEmergencyRequestInput): EmergencyRequest => {
    const factory = DEMO_FACTORIES.find((f) => f.id === input.factoryId) || DEMO_FACTORIES[0];
    const nowIso = new Date().toISOString();
    const reqId = `REQ-2026-${Math.floor(1050 + Math.random() * 8900)}`;

    // Find suppliers carrying matching category or matching query
    const matchingSupplierIds = Array.from(
      new Set(
        state.parts
          .filter(
            (p) =>
              p.category === input.category ||
              p.partNumber.toLowerCase().includes(input.partNumber.toLowerCase())
          )
          .map((p) => p.supplierId)
      )
    );
    if (!matchingSupplierIds.includes(state.activeSupplierId)) {
      matchingSupplierIds.unshift(state.activeSupplierId);
    }

    const newReq: EmergencyRequest = {
      id: reqId,
      factoryId: factory.id,
      factoryName: factory.name,
      area: factory.area,
      machineName: input.machineName,
      requiredPartName: input.requiredPartName,
      partNumber: input.partNumber,
      category: input.category,
      quantity: input.quantity,
      breakdownStartedIso: nowIso,
      urgency: input.urgency,
      hourlyDowntimeCostInr: input.hourlyDowntimeCostInr,
      requiredDeliveryMinutes: input.requiredDeliveryMinutes,
      requiredSpecs: input.requiredSpecs,
      additionalNotes: input.additionalNotes,
      imagePreviewDataUrl: input.imagePreviewDataUrl,
      status: 'Suppliers Notified',
      notifiedSupplierIds: matchingSupplierIds.slice(0, 8),
      offers: [],
      createdAtIso: nowIso,
      isDemoRecord: true,
    };

    const logItem = addActivity(
      'factory',
      `${input.urgency} Request Created (${reqId})`,
      `${factory.name} needs ${input.quantity}x ${input.partNumber || input.requiredPartName}. Broadcast to ${newReq.notifiedSupplierIds.length} nearby suppliers.`,
      input.urgency === 'Critical' ? 'critical' : 'warning'
    );

    setState((prev) => ({
      ...prev,
      requests: [newReq, ...prev.requests],
      activityLog: [logItem, ...prev.activityLog],
    }));

    pushToast(
      `Emergency Request ${reqId} Broadcast`,
      `Notified ${newReq.notifiedSupplierIds.length} simulated suppliers in Nagpur cluster.`,
      'success'
    );
    return newReq;
  };

  const submitSupplierQuotation = (input: SubmitQuotationInput) => {
    const supplier = DEMO_SUPPLIERS.find((s) => s.id === input.supplierId);
    const part = state.parts.find((p) => p.id === input.partId);
    const request = state.requests.find((r) => r.id === input.requestId);
    if (!supplier || !part || !request) return;

    const compat = evaluateCompatibility(
      {
        partName: request.requiredPartName,
        partNumber: request.partNumber,
        category: request.category,
        specs: request.requiredSpecs,
      },
      part
    );

    if (compat.status === 'Incompatible') {
      pushToast(
        'Incompatible Part Blocked',
        'Rule-based engine blocked submitting an incompatible part as a safe offer.',
        'error'
      );
      return;
    }

    const offer: SupplierOffer = {
      id: `off-${Date.now()}`,
      requestId: request.id,
      supplierId: supplier.id,
      partId: part.id,
      confirmedAvailable: input.confirmedAvailable,
      availableQuantity: input.availableQuantity,
      quotedPriceInr: input.quotedPriceInr,
      deliveryChargeInr: input.deliveryChargeInr,
      estimatedDeliveryMinutes: input.estimatedDeliveryMinutes,
      compatibilityStatus: compat.status,
      compatibilityNotes: compat.summary,
      engineerApprovalRequired: compat.requiresEngineerApproval,
      engineerApproved: false,
      notes: input.notes,
      respondedAtIso: new Date().toISOString(),
      status: 'Pending',
    };

    const logItem = addActivity(
      'supplier',
      `Quotation Submitted (${request.id})`,
      `${supplier.name} quoted ₹${input.quotedPriceInr}/unit with ${input.estimatedDeliveryMinutes} min ETA.`,
      'info'
    );

    setState((prev) => ({
      ...prev,
      parts: prev.parts.map((p) =>
        p.id === part.id
          ? {
              ...p,
              quantityAvailable: input.availableQuantity,
              freshnessStatus: input.availableQuantity > 0 ? 'Recently confirmed' : 'Out of stock',
              lastConfirmedIso: new Date().toISOString(),
              lastUpdatedIso: new Date().toISOString(),
            }
          : p
      ),
      requests: prev.requests.map((r) =>
        r.id === request.id
          ? {
              ...r,
              status: 'Offers Received',
              offers: [offer, ...r.offers],
            }
          : r
      ),
      activityLog: [logItem, ...prev.activityLog],
    }));

    pushToast('Quotation Sent to Factory', `${supplier.name} offer is now live on Factory Dashboard.`, 'success');
  };

  const approveAlternativeEngineer = (requestId: string, offerId: string, engineerName: string) => {
    setState((prev) => ({
      ...prev,
      requests: prev.requests.map((r) =>
        r.id === requestId
          ? {
              ...r,
              offers: r.offers.map((o) =>
                o.id === offerId
                  ? { ...o, engineerApproved: true, engineerApprovedBy: engineerName }
                  : o
              ),
            }
          : r
      ),
    }));
    pushToast('Maintenance Engineer Sign-off Recorded', `Approved by ${engineerName} for procurement.`, 'success');
  };

  const acceptOfferAndCreateOrder = (requestId: string, offerId: string): ProcurementOrder | null => {
    const request = state.requests.find((r) => r.id === requestId);
    const offer = request?.offers.find((o) => o.id === offerId);
    if (!request || !offer) return null;

    if (offer.engineerApprovalRequired && !offer.engineerApproved) {
      pushToast(
        'Engineer Approval Required',
        'Potential alternative parts require maintenance engineer approval before acceptance.',
        'warning'
      );
      return null;
    }

    const supplier = DEMO_SUPPLIERS.find((s) => s.id === offer.supplierId);
    const part = state.parts.find((p) => p.id === offer.partId);
    if (!supplier || !part) return null;

    const nowIso = new Date().toISOString();
    const orderId = `ORD-2026-${Math.floor(5100 + Math.random() * 4800)}`;
    const partTotal = offer.quotedPriceInr * request.quantity;
    const totalAmount = partTotal + offer.deliveryChargeInr;

    const order: ProcurementOrder = {
      id: orderId,
      requestId: request.id,
      factoryId: request.factoryId,
      factoryName: request.factoryName,
      supplierId: supplier.id,
      supplierName: supplier.name,
      partId: part.id,
      partName: part.partName,
      partNumber: part.partNumber,
      quantity: request.quantity,
      partTotalInr: partTotal,
      deliveryChargeInr: offer.deliveryChargeInr,
      totalAmountInr: totalAmount,
      estimatedDeliveryMinutes: offer.estimatedDeliveryMinutes,
      currentStatus: 'Order Accepted',
      createdAtIso: nowIso,
      traditionalBaselineHours: 12,
      engineerApprovedAlternative: offer.engineerApproved,
      timeline: [
        {
          status: 'Request Created',
          timestampIso: request.createdAtIso,
          actor: request.factoryName,
          note: `${request.urgency} emergency on ${request.machineName}`,
        },
        {
          status: 'Part Confirmed',
          timestampIso: offer.respondedAtIso,
          actor: supplier.name,
          note: `Confirmed ${offer.availableQuantity} units @ ₹${offer.quotedPriceInr}`,
        },
        {
          status: 'Order Accepted',
          timestampIso: nowIso,
          actor: request.factoryName,
          note: `Accepted offer (${offer.estimatedDeliveryMinutes} min ETA)`,
        },
      ],
      isDemoRecord: true,
    };

    const logItem = addActivity(
      'factory',
      `Order Accepted (${orderId})`,
      `${request.factoryName} accepted ${supplier.name}'s quote for ${part.partNumber}.`,
      'success'
    );

    setState((prev) => ({
      ...prev,
      parts: prev.parts.map((p) => {
        if (p.id !== part.id) return p;
        const remaining = Math.max(0, p.quantityAvailable - request.quantity);
        return {
          ...p,
          quantityAvailable: remaining,
          freshnessStatus: remaining === 0 ? 'Out of stock' : p.freshnessStatus,
          lastUpdatedIso: nowIso,
        };
      }),
      requests: prev.requests.map((r) =>
        r.id === request.id
          ? {
              ...r,
              status: 'Order Accepted',
              selectedOfferId: offer.id,
              offers: r.offers.map((o) => ({
                ...o,
                status: o.id === offer.id ? 'Accepted' : 'Declined',
              })),
            }
          : r
      ),
      orders: [order, ...prev.orders],
      activityLog: [logItem, ...prev.activityLog],
    }));

    pushToast(`Order ${orderId} Created`, 'Supplier has been notified to dispatch.', 'success');
    return order;
  };

  const advanceOrderStatus = (
    orderId: string,
    nextStatus: OrderWorkflowStatus,
    actorNote?: string
  ) => {
    const nowIso = new Date().toISOString();
    const order = state.orders.find((o) => o.id === orderId);
    if (!order) return;

    const linkedReq = state.requests.find((r) => r.id === order.requestId);
    const hourlyLoss = linkedReq?.hourlyDowntimeCostInr || 20000;

    let actualHours: number | undefined = order.actualHoursToRestart;
    let avoidedHours: number | undefined = order.downtimeAvoidedHours;
    let savingsInr: number | undefined = order.estimatedSavingsInr;

    if (nextStatus === 'Production Restarted') {
      // Realistic demo elapsed calculation bounded cleanly to ~1 hr when completed quickly in demo
      const elapsedHrs = Math.max(
        0.5,
        Math.min(
          2.5,
          Number(
            (
              (Date.now() - new Date(order.createdAtIso).getTime()) /
              3600000
            ).toFixed(2)
          )
        )
      );
      actualHours = Math.max(1, Number(elapsedHrs.toFixed(1)));
      avoidedHours = Number((order.traditionalBaselineHours - actualHours).toFixed(1));
      savingsInr = Math.round(avoidedHours * hourlyLoss);
    }

    const defaultNotes: Record<string, string> = {
      Dispatched: 'Spare part handed over to local express runner (Simulated Demo Dispatch)',
      Delivered: 'Component received and inspected at factory maintenance gate',
      'Production Restarted': `Line restarted successfully — ~${avoidedHours ?? 11}h downtime avoided (Estimated Demo Impact)`,
    };

    const logItem = addActivity(
      nextStatus === 'Dispatched' ? 'supplier' : 'factory',
      `Order ${order.id} → ${nextStatus}`,
      actorNote || defaultNotes[nextStatus] || `Status updated to ${nextStatus}`,
      'success'
    );

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              currentStatus: nextStatus,
              deliveredAtIso: nextStatus === 'Delivered' ? nowIso : o.deliveredAtIso,
              restartedAtIso: nextStatus === 'Production Restarted' ? nowIso : o.restartedAtIso,
              actualHoursToRestart: actualHours,
              downtimeAvoidedHours: avoidedHours,
              estimatedSavingsInr: savingsInr,
              timeline: [
                ...o.timeline,
                {
                  status: nextStatus,
                  timestampIso: nowIso,
                  actor: nextStatus === 'Dispatched' ? o.supplierName : o.factoryName,
                  note: actorNote || defaultNotes[nextStatus] || `Moved to ${nextStatus}`,
                },
              ],
            }
          : o
      ),
      requests: prev.requests.map((r) =>
        r.id === order.requestId ? { ...r, status: nextStatus } : r
      ),
      activityLog: [logItem, ...prev.activityLog],
    }));

    pushToast(`Order ${orderId}: ${nextStatus}`, defaultNotes[nextStatus], 'success');
  };

  const addInventoryPart = (partInput: Omit<SparePart, 'id' | 'lastUpdatedIso' | 'isDemoData'>) => {
    const nowIso = new Date().toISOString();
    const newPart: SparePart = {
      ...partInput,
      id: `prt-usr-${Date.now()}`,
      lastUpdatedIso: nowIso,
      lastConfirmedIso: partInput.freshnessStatus === 'Recently confirmed' ? nowIso : undefined,
      isDemoData: true,
    };
    setState((prev) => ({
      ...prev,
      parts: [newPart, ...prev.parts],
      activityLog: [
        addActivity(
          'supplier',
          `Inventory Added: ${newPart.partNumber}`,
          `${newPart.partName} (${newPart.quantityAvailable} units) is now searchable across the network.`,
          'success'
        ),
        ...prev.activityLog,
      ],
    }));
    pushToast('Part Added to Network', `${newPart.partName} is immediately searchable.`, 'success');
  };

  const bulkImportParts = (
    newParts: Array<Omit<SparePart, 'id' | 'lastUpdatedIso' | 'isDemoData'>>
  ) => {
    const nowIso = new Date().toISOString();
    const created: SparePart[] = newParts.map((p, i) => ({
      ...p,
      id: `prt-imp-${Date.now()}-${i}`,
      lastUpdatedIso: nowIso,
      lastConfirmedIso: nowIso,
      isDemoData: true,
    }));
    setState((prev) => ({
      ...prev,
      parts: [...created, ...prev.parts],
      activityLog: [
        addActivity(
          'supplier',
          `Bulk Imported ${created.length} Spare Parts`,
          'Digitized records added to local search index.',
          'success'
        ),
        ...prev.activityLog,
      ],
    }));
    pushToast(
      `Imported ${created.length} Inventory Items`,
      'All imported parts are now live in Factory Smart Search.',
      'success'
    );
  };

  const updateInventoryPart = (partId: string, updates: Partial<SparePart>) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      parts: prev.parts.map((p) => {
        if (p.id !== partId) return p;
        const nextQty = updates.quantityAvailable ?? p.quantityAvailable;
        const nextFreshness: InventoryFreshness =
          nextQty <= 0
            ? 'Out of stock'
            : updates.freshnessStatus ||
              (p.freshnessStatus === 'Out of stock' ? 'Recently confirmed' : p.freshnessStatus);
        return {
          ...p,
          ...updates,
          quantityAvailable: nextQty,
          freshnessStatus: nextFreshness,
          lastUpdatedIso: nowIso,
        };
      }),
    }));
  };

  const deleteInventoryPart = (partId: string) => {
    setState((prev) => ({
      ...prev,
      parts: prev.parts.filter((p) => p.id !== partId),
    }));
    pushToast('Inventory Record Deleted', 'Removed from supplier catalog.', 'info');
  };

  const confirmPartStock = (partId: string) => {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      parts: prev.parts.map((p) =>
        p.id === partId
          ? {
              ...p,
              freshnessStatus: p.quantityAvailable > 0 ? 'Recently confirmed' : 'Out of stock',
              lastConfirmedIso: nowIso,
              lastUpdatedIso: nowIso,
            }
          : p
      ),
    }));
    pushToast('Stock Confirmed', 'Freshness timestamp updated to Recently confirmed.', 'success');
  };

  const reportIncorrectInventory = (partId: string, reason: string) => {
    setState((prev) => ({
      ...prev,
      parts: prev.parts.map((p) =>
        p.id === partId
          ? {
              ...p,
              reportedIncorrect: true,
              reportReason: reason,
              freshnessStatus: 'Confirmation required',
            }
          : p
      ),
      activityLog: [
        addActivity(
          'factory',
          'Inventory Discrepancy Flagged',
          `Listing ${partId} flagged for re-verification: ${reason}`,
          'warning'
        ),
        ...prev.activityLog,
      ],
    }));
    pushToast('Discrepancy Reported', 'Listing flagged as "Confirmation required" in demo trust log.', 'warning');
  };

  const startLiveDemo = () => {
    const step1 = HACKATHON_DEMO_STEPS[0];
    setState((prev) => ({
      ...prev,
      demoModeActive: true,
      demoStep: 1,
      role: step1.role,
      activeSection: step1.targetSection,
      activeFactoryId: DEMO_FACTORIES[0].id, // Vidarbha Precision Gears, Hingna MIDC, ₹20,000/hr
      activeSupplierId: DEMO_SUPPLIERS[0].id, // Shree Sai Bearing & Mill Stores, Hingna MIDC
    }));
    pushToast(
      'Guided Hackathon Demo Started',
      '13-step live scenario: SKF 6205 bearing failure in Hingna MIDC (₹20,000/hr loss).',
      'info'
    );
  };

  const goToDemoStep = (targetStep: number) => {
    const clamped = Math.max(1, Math.min(HACKATHON_DEMO_STEPS.length, targetStep));
    const info = HACKATHON_DEMO_STEPS[clamped - 1];
    setState((prev) => ({
      ...prev,
      demoStep: clamped,
      role: info.role,
      activeSection: info.targetSection,
    }));
  };

  const nextDemoStep = () => goToDemoStep(state.demoStep + 1);
  const prevDemoStep = () => goToDemoStep(state.demoStep - 1);
  const exitDemo = () => setState((prev) => ({ ...prev, demoModeActive: false }));

  const resetDemoState = () => {
    const fresh = buildInitialState();
    setState((prev) => ({
      ...fresh,
      darkMode: prev.darkMode,
      activeSection: prev.demoModeActive ? 'emergency-requests' : 'factory-dashboard',
      demoModeActive: prev.demoModeActive,
      demoStep: 1,
    }));
    pushToast('Demo Environment Reset', 'All simulated Nagpur factories, suppliers, and orders restored.', 'info');
  };

  const activeFactory =
    DEMO_FACTORIES.find((f) => f.id === state.activeFactoryId) || DEMO_FACTORIES[0];
  const activeSupplier =
    DEMO_SUPPLIERS.find((s) => s.id === state.activeSupplierId) || DEMO_SUPPLIERS[0];

  return (
    <PartBridgeContext.Provider
      value={{
        role: state.role,
        setRole,
        activeSection: state.activeSection,
        setActiveSection,
        darkMode: state.darkMode,
        toggleDarkMode,
        lowPerfMode: state.lowPerfMode,
        toggleLowPerfMode,
        forceWebglFallback,
        toggleForceWebglFallback,
        presentationOpen,
        setPresentationOpen,
        factories: DEMO_FACTORIES,
        suppliers: DEMO_SUPPLIERS,
        activeFactory,
        setActiveFactoryId,
        activeSupplier,
        setActiveSupplierId,
        parts: state.parts,
        requests: state.requests,
        orders: state.orders,
        activityLog: state.activityLog,
        toasts,
        dismissToast,
        pushToast,
        createEmergencyRequest,
        submitSupplierQuotation,
        approveAlternativeEngineer,
        acceptOfferAndCreateOrder,
        advanceOrderStatus,
        addInventoryPart,
        bulkImportParts,
        updateInventoryPart,
        deleteInventoryPart,
        confirmPartStock,
        reportIncorrectInventory,
        demoModeActive: state.demoModeActive,
        demoStep: state.demoStep,
        startLiveDemo,
        nextDemoStep,
        prevDemoStep,
        exitDemo,
        resetDemoState,
      }}
    >
      {children}
    </PartBridgeContext.Provider>
  );
};

export function usePartBridge(): PartBridgeContextValue {
  const ctx = useContext(PartBridgeContext);
  if (!ctx) throw new Error('usePartBridge must be used within PartBridgeProvider');
  return ctx;
}
