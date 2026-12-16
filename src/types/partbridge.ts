export type UserRole = 'factory' | 'supplier' | 'admin';

export type IndustrialArea =
  | 'Hingna MIDC'
  | 'Butibori MIDC'
  | 'MIHAN'
  | 'Wadi'
  | 'Kalmeshwar';

export type PartCategory =
  | 'Bearings'
  | 'Motors'
  | 'Sensors'
  | 'Belts'
  | 'Hydraulic components'
  | 'Pneumatic components'
  | 'Electrical relays'
  | 'Contactors'
  | 'Valves'
  | 'PLC components'
  | 'Gears'
  | 'Industrial fasteners';

export type SupplierType =
  | 'Authorized Dealer'
  | 'Nearby Factory'
  | 'Industrial Distributor'
  | 'Repair & Rewind Shop';

export type PartCondition = 'New' | 'Surplus Unused' | 'Refurbished';

export type InventoryFreshness =
  | 'Recently confirmed'
  | 'Confirmation required'
  | 'Outdated'
  | 'Out of stock';

export type UrgencyLevel = 'Critical' | 'High' | 'Normal';

export type CompatibilityStatus =
  | 'Exact specification match'
  | 'Potential alternative — verification required'
  | 'Insufficient information'
  | 'Incompatible';

export type OrderWorkflowStatus =
  | 'Request Created'
  | 'Suppliers Notified'
  | 'Offers Received'
  | 'Part Confirmed'
  | 'Order Accepted'
  | 'Dispatched'
  | 'Delivered'
  | 'Production Restarted';

export interface GeoCoord {
  lat: number;
  lng: number;
  xPct: number; // Schematic fallback map X (0-100)
  yPct: number; // Schematic fallback map Y (0-100)
}

export interface FactoryEntity {
  id: string;
  name: string;
  area: IndustrialArea;
  sector: string;
  primaryMachines: string[];
  hourlyDowntimeLossInr: number;
  contactEngineer: string;
  coord: GeoCoord;
  isDemoEntity: true;
}

export interface SupplierEntity {
  id: string;
  name: string;
  type: SupplierType;
  area: IndustrialArea;
  address: string;
  coord: GeoCoord;
  demoVerificationStatus: 'Demo Verified' | 'Demo Standard' | 'Demo Unverified';
  simulatedReliabilityScore: number; // 0-100 explicitly labeled simulated
  avgResponseMinutes: number;
  completedDemoOrders: number;
  operatingHours: string;
  dispatchNote: string;
  isDemoEntity: true;
}

export interface PartSpecifications {
  dimensions?: string;
  boreMm?: number;
  outerDiameterMm?: number;
  widthMm?: number;
  voltage?: string;
  currentRating?: string;
  material?: string;
  loadCapacity?: string;
  operatingTemp?: string;
  connectionType?: string;
  sealType?: string;
  pressureRating?: string;
  powerRating?: string;
  speedRpm?: string;
  threadOrPitch?: string;
  [key: string]: string | number | undefined;
}

export interface SparePart {
  id: string;
  supplierId: string;
  partName: string;
  partNumber: string;
  manufacturer: string;
  modelNumber: string;
  category: PartCategory;
  condition: PartCondition;
  specs: PartSpecifications;
  quantityAvailable: number;
  unitPriceInr: number;
  freshnessStatus: InventoryFreshness;
  lastUpdatedIso: string;
  lastConfirmedIso?: string;
  warrantyInfo: string;
  keywords: string[];
  reportedIncorrect?: boolean;
  reportReason?: string;
  isDemoData: true;
}

export interface SupplierOffer {
  id: string;
  requestId: string;
  supplierId: string;
  partId: string;
  confirmedAvailable: boolean;
  availableQuantity: number;
  quotedPriceInr: number;
  deliveryChargeInr: number;
  estimatedDeliveryMinutes: number;
  compatibilityStatus: CompatibilityStatus;
  compatibilityNotes: string;
  engineerApprovalRequired: boolean;
  engineerApproved?: boolean;
  engineerApprovedBy?: string;
  notes: string;
  respondedAtIso: string;
  status: 'Pending' | 'Accepted' | 'Declined';
}

export interface EmergencyRequest {
  id: string;
  factoryId: string;
  factoryName: string;
  area: IndustrialArea;
  machineName: string;
  requiredPartName: string;
  partNumber: string;
  category: PartCategory;
  quantity: number;
  breakdownStartedIso: string;
  urgency: UrgencyLevel;
  hourlyDowntimeCostInr: number;
  requiredDeliveryMinutes: number;
  requiredSpecs: PartSpecifications;
  additionalNotes: string;
  imagePreviewDataUrl?: string;
  status: OrderWorkflowStatus;
  notifiedSupplierIds: string[];
  offers: SupplierOffer[];
  selectedOfferId?: string;
  createdAtIso: string;
  isDemoRecord?: boolean;
}

export interface OrderTimelineEvent {
  status: OrderWorkflowStatus;
  timestampIso: string;
  actor: string;
  note: string;
}

export interface ProcurementOrder {
  id: string;
  requestId: string;
  factoryId: string;
  factoryName: string;
  supplierId: string;
  supplierName: string;
  partId: string;
  partName: string;
  partNumber: string;
  quantity: number;
  partTotalInr: number;
  deliveryChargeInr: number;
  totalAmountInr: number;
  estimatedDeliveryMinutes: number;
  currentStatus: OrderWorkflowStatus;
  createdAtIso: string;
  deliveredAtIso?: string;
  restartedAtIso?: string;
  traditionalBaselineHours: number;
  actualHoursToRestart?: number;
  downtimeAvoidedHours?: number;
  estimatedSavingsInr?: number;
  timeline: OrderTimelineEvent[];
  engineerApprovedAlternative?: boolean;
  isDemoRecord?: boolean;
}

export interface ActivityLogItem {
  id: string;
  timestampIso: string;
  role: UserRole | 'system';
  title: string;
  description: string;
  severity: 'info' | 'success' | 'warning' | 'critical';
}

export interface CompatibilityComparisonRow {
  field: string;
  requestedValue: string;
  candidateValue: string;
  match: 'match' | 'partial' | 'mismatch' | 'missing';
  explanation: string;
}

export interface CompatibilityEvaluation {
  status: CompatibilityStatus;
  summary: string;
  matchingSpecs: string[];
  differingSpecs: string[];
  missingSpecs: string[];
  rows: CompatibilityComparisonRow[];
  requiresEngineerApproval: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  type: 'success' | 'error' | 'warning' | 'info';
}
