import Fuse from 'fuse.js';
import {
  CompatibilityEvaluation,
  FactoryEntity,
  InventoryFreshness,
  PartCategory,
  PartCondition,
  SparePart,
  SupplierEntity,
  SupplierType,
  UrgencyLevel,
} from '../types/partbridge';
import { estimateDeliveryMinutes, haversineKm } from '../utils/geoAndFormat';
import { evaluateCompatibility, RequestedPartSpec } from './compatibilityEngine';

const SYNONYM_MAP: Array<[RegExp, string]> = [
  [/\bbaring\b|\bbearng\b|\bbering\b/gi, 'bearing'],
  [/\bproxymity\b|\bproximty\b/gi, 'proximity'],
  [/\bcontacter\b/gi, 'contactor'],
  [/\bv[\s-]?belt\b/gi, 'v-belt'],
  [/\bplummer\s*block\b/gi, 'pillow block'],
  [/\b25\s*mm\b/gi, '25mm 25 x 52'],
  [/\b6205\s*zz\b/gi, '6205 2z'],
  [/\bsolinoid\b/gi, 'solenoid'],
  [/\bhydralic\b|\bhydrulic\b/gi, 'hydraulic'],
  [/\bnumatic\b|\bpnumatic\b/gi, 'pneumatic'],
  [/\bindustrial\s*motor\b/gi, 'motor drive'],
];

export function normalizeQuery(raw: string): string {
  let q = raw.trim();
  for (const [pattern, replacement] of SYNONYM_MAP) {
    q = q.replace(pattern, replacement);
  }
  return q;
}

export interface SearchFilters {
  query: string;
  maxDistanceKm: number;
  maxPriceInr: number;
  onlyInStock: boolean;
  category: PartCategory | 'All';
  manufacturer: string;
  condition: PartCondition | 'All';
  supplierType: SupplierType | 'All';
  maxDeliveryMinutes: number;
  freshnessFilter: InventoryFreshness | 'All';
  sortBy: 'best_match' | 'fastest_delivery' | 'closest_distance' | 'lowest_price';
  urgencyContext: UrgencyLevel;
}

export interface EnrichedPartResult {
  part: SparePart;
  supplier: SupplierEntity;
  distanceKm: number;
  estimatedDeliveryMinutes: number;
  searchScore: number;
  recommendationScore: number;
  matchExplanation: string;
  compatibility?: CompatibilityEvaluation;
}

export function searchAndRankParts(
  parts: SparePart[],
  suppliers: SupplierEntity[],
  requestingFactory: FactoryEntity,
  filters: SearchFilters,
  requestedSpec?: RequestedPartSpec
): EnrichedPartResult[] {
  const supplierMap = new Map(suppliers.map((s) => [s.id, s]));
  const normalizedQuery = normalizeQuery(filters.query);

  let matchedIds: Map<string, number> | null = null;
  if (normalizedQuery.length > 0) {
    const searchable = parts.map((p) => ({
      ...p,
      supplierName: supplierMap.get(p.supplierId)?.name || '',
      supplierArea: supplierMap.get(p.supplierId)?.area || '',
      specBlob: Object.values(p.specs)
        .filter((v) => v !== undefined)
        .join(' '),
    }));

    const fuse = new Fuse(searchable, {
      includeScore: true,
      threshold: 0.44,
      ignoreLocation: true,
      minMatchCharLength: 2,
      keys: [
        { name: 'partNumber', weight: 0.32 },
        { name: 'partName', weight: 0.28 },
        { name: 'manufacturer', weight: 0.14 },
        { name: 'modelNumber', weight: 0.12 },
        { name: 'specBlob', weight: 0.1 },
        { name: 'keywords', weight: 0.12 },
        { name: 'category', weight: 0.08 },
      ],
    });

    const tokens = normalizedQuery
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);

    const fuseResults = fuse.search(normalizedQuery);
    matchedIds = new Map();
    for (const r of fuseResults) {
      // Fuse score: 0 is exact, 1 is mismatch
      const relevance = Math.max(0.05, 1 - (r.score ?? 0.5));
      matchedIds.set(r.item.id, relevance);
    }

    // Boost multi-token literal specification matches (e.g., "hydraulic valve 24v", "25 mm ball bearing")
    for (const item of searchable) {
      const hay = `${item.partName} ${item.partNumber} ${item.manufacturer} ${item.modelNumber} ${item.category} ${item.specBlob} ${item.keywords.join(' ')}`.toLowerCase();
      const hitCount = tokens.filter((t) => hay.includes(t.toLowerCase())).length;
      if (hitCount > 0) {
        const tokenRatio = hitCount / Math.max(1, tokens.length);
        const prev = matchedIds.get(item.id) || 0;
        if (tokenRatio >= 0.5 || hitCount >= 2) {
          matchedIds.set(item.id, Math.max(prev, 0.45 + tokenRatio * 0.55));
        }
      }
    }
  }

  const results: EnrichedPartResult[] = [];

  for (const part of parts) {
    const supplier = supplierMap.get(part.supplierId);
    if (!supplier) continue;

    if (matchedIds && !matchedIds.has(part.id)) continue;
    const searchScore = matchedIds ? matchedIds.get(part.id) || 0.5 : 0.75;

    const distanceKm = haversineKm(requestingFactory.coord, supplier.coord);
    const etaMins = estimateDeliveryMinutes(distanceKm, supplier.avgResponseMinutes);

    // Apply filters
    if (distanceKm > filters.maxDistanceKm) continue;
    if (part.unitPriceInr > filters.maxPriceInr) continue;
    if (filters.onlyInStock && (part.quantityAvailable <= 0 || part.freshnessStatus === 'Out of stock')) continue;
    if (filters.category !== 'All' && part.category !== filters.category) continue;
    if (filters.manufacturer !== 'All' && part.manufacturer !== filters.manufacturer) continue;
    if (filters.condition !== 'All' && part.condition !== filters.condition) continue;
    if (filters.supplierType !== 'All' && supplier.type !== filters.supplierType) continue;
    if (etaMins > filters.maxDeliveryMinutes) continue;
    if (filters.freshnessFilter !== 'All' && part.freshnessStatus !== filters.freshnessFilter) continue;

    const compatibility = requestedSpec ? evaluateCompatibility(requestedSpec, part) : undefined;

    // Explainable ranking score
    const confirmedStockBoost =
      part.quantityAvailable <= 0 || part.freshnessStatus === 'Out of stock'
        ? -60
        : part.freshnessStatus === 'Recently confirmed'
          ? 28
          : part.freshnessStatus === 'Confirmation required'
            ? 10
            : -10;

    const compatBoost = compatibility
      ? compatibility.status === 'Exact specification match'
        ? 40
        : compatibility.status === 'Potential alternative — verification required'
          ? 18
          : compatibility.status === 'Insufficient information'
            ? 0
            : -100
      : 0;

    const deliveryWeight = filters.urgencyContext === 'Critical' ? 35 : 22;
    const deliveryScore = Math.max(0, deliveryWeight * (1 - Math.min(etaMins, 120) / 120));
    const distanceScore = Math.max(0, 15 * (1 - Math.min(distanceKm, 50) / 50));
    const reliabilityScore = (supplier.simulatedReliabilityScore / 100) * 12;
    const priceWeight = filters.urgencyContext === 'Critical' ? 4 : 14;
    const priceScore = Math.max(0, priceWeight * (1 - Math.min(part.unitPriceInr, 50000) / 50000));

    const recommendationScore = Math.round(
      searchScore * 35 +
        confirmedStockBoost +
        compatBoost +
        deliveryScore +
        distanceScore +
        reliabilityScore +
        priceScore
    );

    // Build human-readable match explanation
    const reasons: string[] = [];
    if (part.freshnessStatus === 'Recently confirmed' && part.quantityAvailable > 0) {
      reasons.push(`supplier confirmed stock (${part.quantityAvailable} units)`);
    } else if (part.quantityAvailable === 0 || part.freshnessStatus === 'Out of stock') {
      reasons.push('currently out of stock');
    } else if (part.freshnessStatus === 'Outdated') {
      reasons.push('inventory timestamp outdated — confirmation needed');
    } else {
      reasons.push(`${part.quantityAvailable} units listed — confirmation recommended`);
    }

    if (compatibility) {
      if (compatibility.status === 'Exact specification match') {
        reasons.push('matches all required specifications');
      } else if (compatibility.status === 'Potential alternative — verification required') {
        reasons.push('potential alternative requiring engineer sign-off');
      } else if (compatibility.status === 'Incompatible') {
        reasons.push('INCOMPATIBLE specification conflict');
      }
    }

    reasons.push(`estimated delivery time is ${etaMins} minutes (${distanceKm} km from ${requestingFactory.area})`);

    const prefix =
      compatibility?.status === 'Incompatible'
        ? 'Excluded from recommendations because '
        : part.quantityAvailable > 0 && part.freshnessStatus === 'Recently confirmed'
          ? 'Recommended because '
          : 'Candidate listed — ';

    results.push({
      part,
      supplier,
      distanceKm,
      estimatedDeliveryMinutes: etaMins,
      searchScore,
      recommendationScore,
      matchExplanation: `${prefix}${reasons.join(', ')}.`,
      compatibility,
    });
  }

  results.sort((a, b) => {
    switch (filters.sortBy) {
      case 'fastest_delivery':
        return a.estimatedDeliveryMinutes - b.estimatedDeliveryMinutes;
      case 'closest_distance':
        return a.distanceKm - b.distanceKm;
      case 'lowest_price':
        return a.part.unitPriceInr - b.part.unitPriceInr;
      case 'best_match':
      default:
        return b.recommendationScore - a.recommendationScore;
    }
  });

  return results;
}
