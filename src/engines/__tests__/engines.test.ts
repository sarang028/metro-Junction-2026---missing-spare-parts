import { describe, expect, it } from 'vitest';
import {
  DEMO_EMERGENCY_REQUESTS,
  DEMO_FACTORIES,
  DEMO_ORDERS,
  DEMO_SPARE_PARTS,
  DEMO_SUPPLIERS,
} from '../../data/nagpurDataset';
import { evaluateCompatibility } from '../compatibilityEngine';
import { searchAndRankParts } from '../searchAndRankingEngine';
import { validateStagedRows } from '../ocrAndImportEngine';

describe('Nagpur Demo Dataset Completeness', () => {
  it('meets minimum entity counts across 5 industrial areas and 12 categories', () => {
    expect(DEMO_FACTORIES.length).toBeGreaterThanOrEqual(15);
    expect(DEMO_SUPPLIERS.length).toBeGreaterThanOrEqual(25);
    expect(DEMO_SPARE_PARTS.length).toBeGreaterThanOrEqual(100);
    expect(DEMO_EMERGENCY_REQUESTS.length).toBeGreaterThanOrEqual(20);
    expect(DEMO_ORDERS.length).toBeGreaterThanOrEqual(15);
  });
});

describe('Compatibility Intelligence Engine', () => {
  const skf6205Req = {
    partName: 'Deep Groove Ball Bearing 6205-2RS',
    partNumber: 'SKF 6205-2RSH',
    manufacturer: 'SKF',
    category: 'Bearings' as const,
    specs: {
      dimensions: '25 x 52 x 15 mm',
      boreMm: 25,
      sealType: '2RS Dual Rubber Contact Seal',
    },
  };

  it('classifies exact SKF 6205-2RSH as Exact specification match', () => {
    const exactPart = DEMO_SPARE_PARTS.find((p) => p.id === 'prt-001')!;
    const evalRes = evaluateCompatibility(skf6205Req, exactPart);
    expect(evalRes.status).toBe('Exact specification match');
    expect(evalRes.requiresEngineerApproval).toBe(false);
  });

  it('classifies FAG 6205-2RSR as Potential alternative requiring engineer approval', () => {
    const altPart = DEMO_SPARE_PARTS.find((p) => p.id === 'prt-003')!;
    const evalRes = evaluateCompatibility(skf6205Req, altPart);
    expect(evalRes.status).toBe('Potential alternative — verification required');
    expect(evalRes.requiresEngineerApproval).toBe(true);
  });

  it('blocks SKF 6206-2RS (30mm bore) as Incompatible', () => {
    const wrongBorePart = DEMO_SPARE_PARTS.find((p) => p.id === 'prt-006')!;
    const evalRes = evaluateCompatibility(skf6205Req, wrongBorePart);
    expect(evalRes.status).toBe('Incompatible');
  });

  it('blocks 230V AC valve when 24V DC is required', () => {
    const valve24Req = {
      partName: 'Hydraulic Solenoid Valve',
      partNumber: 'YUKEN DSG-01-3C2-D24',
      category: 'Valves' as const,
      specs: { voltage: '24V DC', dimensions: 'NG6 / CETOP 3 Mounting' },
    };
    const valve230Part = DEMO_SPARE_PARTS.find((p) => p.id === 'prt-025')!;
    const evalRes = evaluateCompatibility(valve24Req, valve230Part);
    expect(evalRes.status).toBe('Incompatible');
  });
});

describe('Smart Fuzzy Search & Explainable Ranking Engine', () => {
  it('handles typos like "skf 6205 baring" and prioritizes confirmed in-stock local match', () => {
    const results = searchAndRankParts(
      DEMO_SPARE_PARTS,
      DEMO_SUPPLIERS,
      DEMO_FACTORIES[0],
      {
        query: 'skf 6205 baring',
        maxDistanceKm: 50,
        maxPriceInr: 50000,
        onlyInStock: true,
        category: 'All',
        manufacturer: 'All',
        condition: 'All',
        supplierType: 'All',
        maxDeliveryMinutes: 120,
        freshnessFilter: 'All',
        sortBy: 'best_match',
        urgencyContext: 'Critical',
      }
    );
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].part.partNumber).toContain('6205');
    expect(results[0].matchExplanation.length).toBeGreaterThan(20);
  });
});

describe('Inventory Digitization Validation', () => {
  it('flags duplicate part numbers and missing required fields', () => {
    const staged = validateStagedRows(
      [
        { partName: 'Dup Bearing', partNumber: 'SKF 6205-2RSH', manufacturer: 'SKF', quantity: 5, price: 490 },
        { partName: '', partNumber: 'NEW-PART-1', manufacturer: '', quantity: 2, price: 0 },
      ],
      DEMO_SPARE_PARTS,
      'sup-01',
      'csv'
    );
    expect(staged[0].isDuplicate).toBe(true);
    expect(staged[0].missingFields).toEqual([]);
    expect(staged[1].missingFields).toContain('Part Name');
    expect(staged[1].missingFields).toContain('Manufacturer');
    expect(staged[1].missingFields).toContain('Price (INR)');
  });
});
