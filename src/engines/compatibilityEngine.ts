import {
  CompatibilityComparisonRow,
  CompatibilityEvaluation,
  CompatibilityStatus,
  PartCategory,
  PartSpecifications,
  SparePart,
} from '../types/partbridge';

export interface RequestedPartSpec {
  partName?: string;
  partNumber?: string;
  manufacturer?: string;
  modelNumber?: string;
  category?: PartCategory;
  specs: PartSpecifications;
}

function normalizeStr(val?: string | number): string {
  if (val === undefined || val === null) return '';
  return String(val).trim().toLowerCase().replace(/[\s_-]+/g, ' ');
}

function extractBearingSeries(text?: string): string | null {
  if (!text) return null;
  const match = text.toUpperCase().match(/\b(6\d{3}|7\d{3}|3\d{4}|2\d{4}|1\d{3}|5\d{4}|NU\s*\d{3}|UCP\s*\d{3})\b/);
  return match ? match[1].replace(/\s+/g, '') : null;
}

function extractVoltageNum(v?: string): string | null {
  if (!v) return null;
  const m = v.toUpperCase().match(/(\d+\s*V\s*(?:DC|AC)?)/);
  return m ? m[1].replace(/\s+/g, '') : null;
}

function extractCurrentAmps(c?: string): number | null {
  if (!c) return null;
  const m = c.match(/(\d+(?:\.\d+)?)\s*A\b/i);
  return m ? parseFloat(m[1]) : null;
}

export function evaluateCompatibility(
  requested: RequestedPartSpec,
  candidate: SparePart
): CompatibilityEvaluation {
  const rows: CompatibilityComparisonRow[] = [];
  const matchingSpecs: string[] = [];
  const differingSpecs: string[] = [];
  const missingSpecs: string[] = [];

  let hardIncompatible = false;
  let needsVerification = false;

  // 1. Category check
  if (requested.category && requested.category !== candidate.category) {
    // Allow Valve <-> Hydraulic/Pneumatic crossover only with verification; otherwise incompatible
    const fluidGroup = ['Valves', 'Hydraulic components', 'Pneumatic components'];
    const bothFluid =
      fluidGroup.includes(requested.category) && fluidGroup.includes(candidate.category);
    if (!bothFluid) {
      hardIncompatible = true;
      differingSpecs.push(`Category mismatch (${requested.category} vs ${candidate.category})`);
    } else {
      needsVerification = true;
      differingSpecs.push(`Adjacent fluid category (${requested.category} vs ${candidate.category})`);
    }
    rows.push({
      field: 'Component Category',
      requestedValue: requested.category,
      candidateValue: candidate.category,
      match: bothFluid ? 'partial' : 'mismatch',
      explanation: bothFluid
        ? 'Related fluid-power category; verify mounting and port standard.'
        : 'Different industrial component family.',
    });
  } else if (requested.category) {
    matchingSpecs.push(`Category: ${candidate.category}`);
  }

  // 2. Part Number & Bearing Series check
  const reqPartNumNorm = normalizeStr(requested.partNumber);
  const candPartNumNorm = normalizeStr(candidate.partNumber);
  const reqSeries = extractBearingSeries(requested.partNumber || requested.partName);
  const candSeries = extractBearingSeries(candidate.partNumber || candidate.modelNumber || candidate.partName);

  if (reqSeries && candSeries && reqSeries !== candSeries) {
    hardIncompatible = true;
    differingSpecs.push(`Base series mismatch (${reqSeries} vs ${candSeries})`);
    rows.push({
      field: 'Part / Model Series',
      requestedValue: requested.partNumber || reqSeries,
      candidateValue: candidate.partNumber,
      match: 'mismatch',
      explanation: `Series ${candSeries} does not match required series ${reqSeries} (dimensional/fit conflict).`,
    });
  } else if (reqPartNumNorm && candPartNumNorm) {
    if (candPartNumNorm === reqPartNumNorm || candPartNumNorm.includes(reqPartNumNorm)) {
      matchingSpecs.push(`Part Number: ${candidate.partNumber}`);
      rows.push({
        field: 'Part / Model Number',
        requestedValue: requested.partNumber || '—',
        candidateValue: candidate.partNumber,
        match: 'match',
        explanation: 'Direct part number match.',
      });
    } else if (reqSeries && candSeries && reqSeries === candSeries) {
      needsVerification = true;
      differingSpecs.push(`Variant/Suffix differs (${requested.partNumber} vs ${candidate.partNumber})`);
      rows.push({
        field: 'Part / Model Number',
        requestedValue: requested.partNumber || '—',
        candidateValue: candidate.partNumber,
        match: 'partial',
        explanation: `Same base series (${reqSeries}), but suffix/seal/clearance or OEM brand differs — maintenance engineer must verify.`,
      });
    } else {
      needsVerification = true;
      differingSpecs.push(`Part Number differs (${requested.partNumber} vs ${candidate.partNumber})`);
      rows.push({
        field: 'Part / Model Number',
        requestedValue: requested.partNumber || '—',
        candidateValue: candidate.partNumber,
        match: 'partial',
        explanation: 'Different part number; verify functional equivalence.',
      });
    }
  } else {
    missingSpecs.push('Part number not fully specified');
  }

  // 3. Manufacturer check
  if (requested.manufacturer) {
    const reqMfg = normalizeStr(requested.manufacturer);
    const candMfg = normalizeStr(candidate.manufacturer);
    if (candMfg.includes(reqMfg) || reqMfg.includes(candMfg)) {
      matchingSpecs.push(`Manufacturer: ${candidate.manufacturer}`);
      rows.push({
        field: 'Manufacturer',
        requestedValue: requested.manufacturer,
        candidateValue: candidate.manufacturer,
        match: 'match',
        explanation: 'Same OEM manufacturer.',
      });
    } else {
      needsVerification = true;
      differingSpecs.push(`OEM differs (${requested.manufacturer} vs ${candidate.manufacturer})`);
      rows.push({
        field: 'Manufacturer',
        requestedValue: requested.manufacturer,
        candidateValue: candidate.manufacturer,
        match: 'partial',
        explanation: 'Cross-brand equivalent; verify tolerances and warranty policy.',
      });
    }
  }

  // 4. Bore / Critical Dimensions check
  if (requested.specs.boreMm !== undefined) {
    if (candidate.specs.boreMm === undefined) {
      missingSpecs.push('Candidate bore size missing');
      rows.push({
        field: 'Bore / Shaft Size (mm)',
        requestedValue: `${requested.specs.boreMm} mm`,
        candidateValue: 'Not specified',
        match: 'missing',
        explanation: 'Cannot confirm shaft fit without bore diameter.',
      });
    } else if (Number(requested.specs.boreMm) !== Number(candidate.specs.boreMm)) {
      hardIncompatible = true;
      differingSpecs.push(`Bore mismatch (${requested.specs.boreMm}mm vs ${candidate.specs.boreMm}mm)`);
      rows.push({
        field: 'Bore / Shaft Size (mm)',
        requestedValue: `${requested.specs.boreMm} mm`,
        candidateValue: `${candidate.specs.boreMm} mm`,
        match: 'mismatch',
        explanation: 'Critical shaft bore mismatch — component will NOT fit shaft.',
      });
    } else {
      matchingSpecs.push(`Bore Size: ${candidate.specs.boreMm} mm`);
      rows.push({
        field: 'Bore / Shaft Size (mm)',
        requestedValue: `${requested.specs.boreMm} mm`,
        candidateValue: `${candidate.specs.boreMm} mm`,
        match: 'match',
        explanation: 'Exact shaft bore match.',
      });
    }
  }

  if (requested.specs.dimensions) {
    if (!candidate.specs.dimensions) {
      missingSpecs.push('Candidate dimensions missing');
    } else if (normalizeStr(requested.specs.dimensions) === normalizeStr(candidate.specs.dimensions)) {
      matchingSpecs.push(`Dimensions: ${candidate.specs.dimensions}`);
      rows.push({
        field: 'Dimensions',
        requestedValue: requested.specs.dimensions,
        candidateValue: candidate.specs.dimensions,
        match: 'match',
        explanation: 'Exact dimensional match.',
      });
    } else {
      // Check if bore/OD numbers differ
      const reqNums: string[] = requested.specs.dimensions.match(/\d+(?:\.\d+)?/g) ?? [];
      const candNums: string[] = candidate.specs.dimensions.match(/\d+(?:\.\d+)?/g) ?? [];
      const overlap = reqNums.filter((n) => candNums.includes(n));
      if (reqNums.length >= 2 && overlap.length === 0) {
        hardIncompatible = true;
        differingSpecs.push(`Dimensions incompatible (${requested.specs.dimensions} vs ${candidate.specs.dimensions})`);
        rows.push({
          field: 'Dimensions',
          requestedValue: requested.specs.dimensions,
          candidateValue: candidate.specs.dimensions,
          match: 'mismatch',
          explanation: 'Physical dimensions conflict.',
        });
      } else {
        needsVerification = true;
        differingSpecs.push(`Dimensions note: ${requested.specs.dimensions} vs ${candidate.specs.dimensions}`);
        rows.push({
          field: 'Dimensions',
          requestedValue: requested.specs.dimensions,
          candidateValue: candidate.specs.dimensions,
          match: 'partial',
          explanation: 'Verify mounting clearances and envelope.',
        });
      }
    }
  }

  // 5. Voltage check (critical for sensors, valves, contactors, relays, motors, PLCs)
  if (requested.specs.voltage) {
    const reqV = extractVoltageNum(requested.specs.voltage);
    const candV = extractVoltageNum(candidate.specs.voltage);
    if (!candidate.specs.voltage) {
      missingSpecs.push('Candidate voltage rating missing');
      rows.push({
        field: 'Voltage Rating',
        requestedValue: requested.specs.voltage,
        candidateValue: 'Not specified',
        match: 'missing',
        explanation: 'Missing voltage rating prevents safe electrical confirmation.',
      });
    } else if (reqV && candV && reqV !== candV) {
      // Allow 24V DC inside 10-30V DC range
      const candRange = candidate.specs.voltage.match(/(\d+)\s*[–-]\s*(\d+)\s*V\s*(DC|AC)/i);
      const reqNumMatch = reqV.match(/(\d+)V(DC|AC)?/i);
      let withinRange = false;
      if (candRange && reqNumMatch) {
        const minV = parseInt(candRange[1], 10);
        const maxV = parseInt(candRange[2], 10);
        const targetV = parseInt(reqNumMatch[1], 10);
        const sameType = !reqNumMatch[2] || reqNumMatch[2].toUpperCase() === candRange[3].toUpperCase();
        if (sameType && targetV >= minV && targetV <= maxV) {
          withinRange = true;
        }
      }
      if (withinRange) {
        matchingSpecs.push(`Voltage compatible: ${candidate.specs.voltage}`);
        rows.push({
          field: 'Voltage Rating',
          requestedValue: requested.specs.voltage,
          candidateValue: candidate.specs.voltage,
          match: 'match',
          explanation: 'Requested voltage falls safely within candidate operating range.',
        });
      } else {
        hardIncompatible = true;
        differingSpecs.push(`Voltage mismatch (${requested.specs.voltage} vs ${candidate.specs.voltage})`);
        rows.push({
          field: 'Voltage Rating',
          requestedValue: requested.specs.voltage,
          candidateValue: candidate.specs.voltage,
          match: 'mismatch',
          explanation: 'Electrical supply mismatch — risk of coil burnout or safety hazard.',
        });
      }
    } else {
      matchingSpecs.push(`Voltage: ${candidate.specs.voltage}`);
      rows.push({
        field: 'Voltage Rating',
        requestedValue: requested.specs.voltage,
        candidateValue: candidate.specs.voltage,
        match: 'match',
        explanation: 'Voltage rating matches.',
      });
    }
  }

  // 6. Current rating check
  if (requested.specs.currentRating) {
    const reqA = extractCurrentAmps(requested.specs.currentRating);
    const candA = extractCurrentAmps(candidate.specs.currentRating);
    if (!candidate.specs.currentRating) {
      missingSpecs.push('Candidate current rating missing');
    } else if (reqA !== null && candA !== null) {
      if (candA < reqA) {
        hardIncompatible = true;
        differingSpecs.push(`Under-rated current (${candA}A < required ${reqA}A)`);
        rows.push({
          field: 'Current Rating',
          requestedValue: requested.specs.currentRating,
          candidateValue: candidate.specs.currentRating,
          match: 'mismatch',
          explanation: 'Candidate current capacity is lower than required load.',
        });
      } else if (candA === reqA) {
        matchingSpecs.push(`Current Rating: ${candidate.specs.currentRating}`);
        rows.push({
          field: 'Current Rating',
          requestedValue: requested.specs.currentRating,
          candidateValue: candidate.specs.currentRating,
          match: 'match',
          explanation: 'Exact current rating match.',
        });
      } else {
        needsVerification = true;
        rows.push({
          field: 'Current Rating',
          requestedValue: requested.specs.currentRating,
          candidateValue: candidate.specs.currentRating,
          match: 'partial',
          explanation: 'Higher current capacity; verify physical frame size and overload trip range.',
        });
      }
    }
  }

  // 7. Seal type, Material, Load, Temp, Connection Type
  const secondaryKeys: Array<{ key: keyof PartSpecifications; label: string }> = [
    { key: 'sealType', label: 'Seal / Shield Type' },
    { key: 'material', label: 'Material' },
    { key: 'loadCapacity', label: 'Load Capacity' },
    { key: 'operatingTemp', label: 'Operating Temp' },
    { key: 'connectionType', label: 'Connection / Mounting' },
    { key: 'pressureRating', label: 'Pressure Rating' },
  ];

  for (const { key, label } of secondaryKeys) {
    const reqVal = requested.specs[key];
    const candVal = candidate.specs[key];
    if (reqVal) {
      if (!candVal) {
        missingSpecs.push(`${label} not listed on candidate`);
        rows.push({
          field: label,
          requestedValue: String(reqVal),
          candidateValue: 'Not specified',
          match: 'missing',
          explanation: `Verify ${label.toLowerCase()} directly with supplier.`,
        });
      } else if (normalizeStr(reqVal) === normalizeStr(candVal) || normalizeStr(candVal).includes(normalizeStr(reqVal))) {
        matchingSpecs.push(`${label}: ${candVal}`);
        rows.push({
          field: label,
          requestedValue: String(reqVal),
          candidateValue: String(candVal),
          match: 'match',
          explanation: `${label} matches requirement.`,
        });
      } else {
        needsVerification = true;
        differingSpecs.push(`${label} differs (${reqVal} vs ${candVal})`);
        rows.push({
          field: label,
          requestedValue: String(reqVal),
          candidateValue: String(candVal),
          match: 'partial',
          explanation: `Differs from requested ${label.toLowerCase()} — check operating environment suitability.`,
        });
      }
    }
  }

  // Determine final rule-based classification (no invented AI confidence percentages)
  let status: CompatibilityStatus;
  let summary: string;

  if (hardIncompatible) {
    status = 'Incompatible';
    summary = `Incompatible due to critical specification conflict (${differingSpecs[0] || 'parameter mismatch'}). Do NOT install without engineering redesign.`;
  } else if (matchingSpecs.length === 0 && missingSpecs.length >= 2) {
    status = 'Insufficient information';
    summary = 'Insufficient structured specifications provided to verify safe interchangeability.';
  } else if (!needsVerification && differingSpecs.length === 0 && matchingSpecs.length >= 2) {
    status = 'Exact specification match';
    summary = `All verified parameters (${matchingSpecs.length}) match the requested component specification.`;
  } else if (missingSpecs.length > 0 && matchingSpecs.length < 2) {
    status = 'Insufficient information';
    summary = `Key parameters missing (${missingSpecs.slice(0, 2).join(', ')}). Confirm specs with supplier before dispatch.`;
  } else {
    status = 'Potential alternative — verification required';
    summary =
      'Core dimensions/category align, but OEM, seal, or secondary specs differ. Maintenance engineer sign-off is required before acceptance.';
  }

  return {
    status,
    summary,
    matchingSpecs,
    differingSpecs,
    missingSpecs,
    rows,
    requiresEngineerApproval: status === 'Potential alternative — verification required',
  };
}
