import Papa from 'papaparse';
import readXlsxFile from 'read-excel-file';
import Tesseract from 'tesseract.js';
import { PartCategory, PartCondition, SparePart } from '../types/partbridge';

export interface OcrResult {
  extractedText: string;
  detectedPartNumbers: string[];
  usedRealOcr: boolean;
  warning?: string;
}

export interface SamplePartImage {
  id: string;
  title: string;
  subtitle: string;
  partNumberHint: string;
  category: PartCategory;
  simulatedLabelText: string;
  specsHint: {
    dimensions?: string;
    boreMm?: number;
    voltage?: string;
    sealType?: string;
    pressureRating?: string;
  };
  dataUrl: string;
}

function makeIndustrialLabelSvgDataUrl(
  title: string,
  code: string,
  specLine: string,
  accentHex: string,
  kind: 'bearing' | 'sensor' | 'valve' | 'paper'
): string {
  const bg = kind === 'paper' ? '#FEFCE8' : '#0F172A';
  const fg = kind === 'paper' ? '#1E293B' : '#F8FAFC';
  const sub = kind === 'paper' ? '#475569' : '#94A3B8';
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="640" height="380" viewBox="0 0 640 380">
  <rect width="640" height="380" rx="12" fill="${bg}" />
  <rect x="20" y="20" width="600" height="340" rx="8" fill="none" stroke="${accentHex}" stroke-width="2" stroke-dasharray="${kind === 'paper' ? '6 4' : 'none'}"/>
  ${
    kind === 'bearing'
      ? `<circle cx="135" cy="190" r="82" fill="#1E293B" stroke="#94A3B8" stroke-width="8"/>
         <circle cx="135" cy="190" r="56" fill="#0B1220" stroke="${accentHex}" stroke-width="4"/>
         <circle cx="135" cy="190" r="28" fill="#334155" stroke="#E2E8F0" stroke-width="4"/>
         <circle cx="135" cy="122" r="9" fill="#CBD5E1"/><circle cx="135" cy="258" r="9" fill="#CBD5E1"/>
         <circle cx="67" cy="190" r="9" fill="#CBD5E1"/><circle cx="203" cy="190" r="9" fill="#CBD5E1"/>`
      : kind === 'sensor'
        ? `<rect x="65" y="155" width="140" height="58" rx="6" fill="#94A3B8" stroke="#E2E8F0" stroke-width="3"/>
           <rect x="180" y="160" width="34" height="48" rx="4" fill="${accentHex}"/>
           <path d="M40 184 L65 184" stroke="#F8FAFC" stroke-width="8" stroke-linecap="round"/>`
        : kind === 'valve'
          ? `<rect x="65" y="140" width="145" height="90" rx="6" fill="#334155" stroke="#94A3B8" stroke-width="3"/>
             <rect x="92" y="102" width="90" height="38" rx="4" fill="${accentHex}"/>
             <circle cx="110" cy="185" r="14" fill="#0B1220"/><circle cx="165" cy="185" r="14" fill="#0B1220"/>`
          : `<line x1="50" y1="110" x2="590" y2="110" stroke="#CBD5E1" stroke-width="1"/>
             <line x1="50" y1="165" x2="590" y2="165" stroke="#CBD5E1" stroke-width="1"/>
             <line x1="50" y1="220" x2="590" y2="220" stroke="#CBD5E1" stroke-width="1"/>
             <line x1="50" y1="275" x2="590" y2="275" stroke="#CBD5E1" stroke-width="1"/>`
  }
  <text x="${kind === 'paper' ? 50 : 250}" y="95" fill="${accentHex}" font-family="monospace" font-size="16" font-weight="bold">DEMO INDUSTRIAL SAMPLE LABEL</text>
  <text x="${kind === 'paper' ? 50 : 250}" y="145" fill="${fg}" font-family="sans-serif" font-size="24" font-weight="bold">${title}</text>
  <text x="${kind === 'paper' ? 50 : 250}" y="195" fill="${fg}" font-family="monospace" font-size="28" font-weight="bold">${code}</text>
  <text x="${kind === 'paper' ? 50 : 250}" y="240" fill="${sub}" font-family="monospace" font-size="17">${specLine}</text>
  <text x="${kind === 'paper' ? 50 : 250}" y="310" fill="${sub}" font-family="sans-serif" font-size="13">Simulated Demo Photo for PartBridge AI OCR &amp; Matching Flow</text>
</svg>`.trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_DEMO_IMAGES: SamplePartImage[] = [
  {
    id: 'sample-skf-6205',
    title: 'SKF 6205-2RSH Bearing Label (Demo)',
    subtitle: '25 x 52 x 15 mm Deep Groove Ball Bearing',
    partNumberHint: 'SKF 6205-2RSH',
    category: 'Bearings',
    simulatedLabelText: 'SKF EXPLORER 6205-2RSH MADE IN INDIA 25x52x15mm 2RS SEAL',
    specsHint: {
      dimensions: '25 x 52 x 15 mm',
      boreMm: 25,
      sealType: '2RS Dual Rubber Contact Seal',
    },
    dataUrl: makeIndustrialLabelSvgDataUrl(
      'SKF EXPLORER BEARING',
      'SKF 6205-2RSH',
      '25 x 52 x 15 mm | 2RS Seal',
      '#FF6B35',
      'bearing'
    ),
  },
  {
    id: 'sample-siemens-sensor',
    title: 'Siemens M12 Proximity Sensor (Demo)',
    subtitle: '24V DC PNP Inductive Sensor',
    partNumberHint: 'SIEMENS 3RG4012-3AG01',
    category: 'Sensors',
    simulatedLabelText: 'SIEMENS 3RG4012-3AG01 10-30VDC 200mA PNP NO IP67 M12',
    specsHint: {
      dimensions: 'M12 x 60 mm threaded barrel',
      voltage: '24V DC',
    },
    dataUrl: makeIndustrialLabelSvgDataUrl(
      'SIEMENS PROXIMITY',
      '3RG4012-3AG01',
      '10-30V DC | PNP NO | M12',
      '#38BDF8',
      'sensor'
    ),
  },
  {
    id: 'sample-yuken-valve',
    title: 'Yuken Hydraulic Solenoid Valve (Demo)',
    subtitle: 'NG6 CETOP 3 24V DC Coil',
    partNumberHint: 'YUKEN DSG-01-3C2-D24-N1-50',
    category: 'Valves',
    simulatedLabelText: 'YUKEN DSG-01-3C2-D24-N1-50 24VDC 315BAR CETOP3',
    specsHint: {
      dimensions: 'NG6 / CETOP 3 Mounting',
      voltage: '24V DC',
      pressureRating: '315 bar max',
    },
    dataUrl: makeIndustrialLabelSvgDataUrl(
      'YUKEN SOLENOID VALVE',
      'DSG-01-3C2-D24',
      '24V DC | 315 bar | NG6',
      '#22C55E',
      'valve'
    ),
  },
];

export const SAMPLE_PAPER_REGISTER_IMAGE = makeIndustrialLabelSvgDataUrl(
  'HANDWRITTEN STORE REGISTER (DEMO)',
  'SKF 6205-2RSH : QTY 8 | ₹490',
  'FENNER B-52 BELT : QTY 12 | ₹410 | LC1D32M7 : QTY 4',
  '#B45309',
  'paper'
);

export function extractPartNumberTokens(text: string): string[] {
  const candidates = new Set<string>();
  const upper = text.toUpperCase();
  const patterns = [
    /\b(?:SKF|FAG|NSK|NTN|TIMKEN)?\s*6\d{3}(?:-[A-Z0-9]+)?\b/g,
    /\b[A-Z]{2,8}[-\s]?\d{2,6}[A-Z0-9-]*\b/g,
    /\bLC1D\d+[A-Z0-9]*\b/g,
    /\bDSG-\d{2}-[A-Z0-9-]+\b/g,
    /\bPT100[-\w]*\b/g,
  ];
  for (const re of patterns) {
    const matches = upper.match(re) || [];
    for (const m of matches) {
      const cleaned = m.trim();
      if (cleaned.length >= 4) candidates.add(cleaned);
    }
  }
  return Array.from(candidates).slice(0, 6);
}

export async function runBrowserOcr(
  imageSrc: string,
  simulatedFallbackText?: string
): Promise<OcrResult> {
  // SVG data URLs cannot always be decoded directly into canvas inside workers in all browsers;
  // convert via Image->Canvas PNG if needed, and enforce a 12s timeout so offline demos never hang.
  try {
    const pngDataUrl = await rasterizeToPngDataUrl(imageSrc);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('OCR timeout (offline or slow worker)')), 12000)
    );
    const ocrPromise = Tesseract.recognize(pngDataUrl, 'eng');
    const result = await Promise.race([ocrPromise, timeoutPromise]);
    const text = (result.data?.text || '').replace(/\s+/g, ' ').trim();
    if (text.length >= 4) {
      return {
        extractedText: text,
        detectedPartNumbers: extractPartNumberTokens(text),
        usedRealOcr: true,
      };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'OCR worker unavailable';
    if (simulatedFallbackText) {
      return {
        extractedText: simulatedFallbackText,
        detectedPartNumbers: extractPartNumberTokens(simulatedFallbackText),
        usedRealOcr: false,
        warning: `Browser OCR worker fallback used (${msg}). Verify extracted text manually.`,
      };
    }
    return {
      extractedText: '',
      detectedPartNumbers: [],
      usedRealOcr: false,
      warning: `Browser OCR could not read text (${msg}). Enter part number or specifications manually.`,
    };
  }

  if (simulatedFallbackText) {
    return {
      extractedText: simulatedFallbackText,
      detectedPartNumbers: extractPartNumberTokens(simulatedFallbackText),
      usedRealOcr: false,
      warning: 'OCR returned sparse text; populated demo label text for verification.',
    };
  }

  return {
    extractedText: '',
    detectedPartNumbers: [],
    usedRealOcr: true,
    warning: 'No clear text detected in image. Use the guided specification workflow below.',
  };
}

function rasterizeToPngDataUrl(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(img.width, 640);
      canvas.height = Math.max(img.height, 380);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(src);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Failed to load image for OCR'));
    img.src = src;
  });
}

export interface StagedInventoryRow {
  tempId: string;
  partName: string;
  partNumber: string;
  manufacturer: string;
  modelNumber: string;
  category: PartCategory;
  condition: PartCondition;
  dimensions: string;
  voltage: string;
  quantityAvailable: number;
  unitPriceInr: number;
  isDuplicate: boolean;
  missingFields: string[];
  source: 'csv' | 'excel' | 'ocr' | 'manual';
}

const VALID_CATEGORIES: PartCategory[] = [
  'Bearings',
  'Motors',
  'Sensors',
  'Belts',
  'Hydraulic components',
  'Pneumatic components',
  'Electrical relays',
  'Contactors',
  'Valves',
  'PLC components',
  'Gears',
  'Industrial fasteners',
];

function coerceCategory(raw?: string): PartCategory {
  if (!raw) return 'Bearings';
  const found = VALID_CATEGORIES.find((c) => c.toLowerCase() === raw.trim().toLowerCase());
  if (found) return found;
  const partial = VALID_CATEGORIES.find((c) => c.toLowerCase().includes(raw.trim().toLowerCase()));
  return partial || 'Bearings';
}

export function validateStagedRows(
  rawRows: Array<Record<string, unknown>>,
  existingParts: SparePart[],
  supplierId: string,
  source: 'csv' | 'excel' | 'ocr'
): StagedInventoryRow[] {
  const existingPartNums = new Set(
    existingParts
      .filter((p) => p.supplierId === supplierId)
      .map((p) => p.partNumber.trim().toUpperCase())
  );
  const seenInBatch = new Set<string>();

  return rawRows.map((row, idx) => {
    const pick = (...keys: string[]) => {
      for (const k of keys) {
        const entry = Object.entries(row).find(
          ([rk]) => rk.trim().toLowerCase() === k.toLowerCase()
        );
        if (entry && entry[1] !== undefined && entry[1] !== null && String(entry[1]).trim() !== '') {
          return String(entry[1]).trim();
        }
      }
      return '';
    };

    const partName = pick('partName', 'part_name', 'Part Name', 'Name', 'Description');
    const partNumber = pick('partNumber', 'part_number', 'Part Number', 'SKU', 'Code');
    const manufacturer = pick('manufacturer', 'Manufacturer', 'Brand', 'Make');
    const modelNumber = pick('modelNumber', 'model_number', 'Model', 'Model Number') || partNumber;
    const category = coerceCategory(pick('category', 'Category', 'Type'));
    const condRaw = pick('condition', 'Condition');
    const condition: PartCondition =
      condRaw === 'Refurbished' || condRaw === 'Surplus Unused' ? condRaw : 'New';
    const dimensions = pick('dimensions', 'Dimensions', 'Size', 'Specs');
    const voltage = pick('voltage', 'Voltage');
    const qtyRaw = Number(pick('quantityAvailable', 'quantity', 'Quantity', 'Qty', 'Stock'));
    const priceRaw = Number(pick('unitPriceInr', 'price', 'Price', 'Rate', 'UnitPrice'));

    const missingFields: string[] = [];
    if (!partName) missingFields.push('Part Name');
    if (!partNumber) missingFields.push('Part Number');
    if (!manufacturer) missingFields.push('Manufacturer');
    if (Number.isNaN(qtyRaw) || qtyRaw < 0) missingFields.push('Quantity');
    if (Number.isNaN(priceRaw) || priceRaw <= 0) missingFields.push('Price (INR)');

    const normPN = partNumber.toUpperCase();
    const isDuplicate =
      Boolean(normPN) && (existingPartNums.has(normPN) || seenInBatch.has(normPN));
    if (normPN) seenInBatch.add(normPN);

    return {
      tempId: `stg-${Date.now()}-${idx}`,
      partName,
      partNumber,
      manufacturer,
      modelNumber,
      category,
      condition,
      dimensions,
      voltage,
      quantityAvailable: Number.isNaN(qtyRaw) ? 0 : qtyRaw,
      unitPriceInr: Number.isNaN(priceRaw) ? 0 : priceRaw,
      isDuplicate,
      missingFields,
      source,
    };
  });
}

export function parseCsvInventoryFile(
  file: File,
  existingParts: SparePart[],
  supplierId: string
): Promise<StagedInventoryRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        resolve(validateStagedRows(res.data, existingParts, supplierId, 'csv'));
      },
      error: (err) => reject(err),
    });
  });
}

export async function parseExcelInventoryFile(
  file: File,
  existingParts: SparePart[],
  supplierId: string
): Promise<StagedInventoryRow[]> {
  const sheetRows = await readXlsxFile(file);
  if (!sheetRows || sheetRows.length < 2) return [];
  const headers = sheetRows[0].map((cell) => String(cell ?? '').trim());
  const records: Array<Record<string, unknown>> = [];
  for (let i = 1; i < sheetRows.length; i++) {
    const row = sheetRows[i];
    if (!row || row.every((c) => c === null || c === undefined || String(c).trim() === '')) {
      continue;
    }
    const obj: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      if (h) obj[h] = row[idx];
    });
    records.push(obj);
  }
  return validateStagedRows(records, existingParts, supplierId, 'excel');
}

export function parsePaperOcrTextToRows(
  ocrText: string,
  existingParts: SparePart[],
  supplierId: string
): StagedInventoryRow[] {
  // Parse lines like "SKF 6205-2RSH : QTY 8 | ₹490" or generic part codes
  const lines = ocrText
    .split(/[\n|;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 3);

  const syntheticRows: Array<Record<string, unknown>> = [];
  for (const line of lines) {
    const tokens = extractPartNumberTokens(line);
    if (tokens.length === 0) continue;
    const qtyMatch = line.match(/(?:QTY|Q|STOCK)[:\s]*(\d+)/i);
    const priceMatch = line.match(/(?:₹|RS\.?|INR)\s*(\d+)/i);
    const pn = tokens[0];
    syntheticRows.push({
      partName: line.slice(0, 48),
      partNumber: pn,
      manufacturer: pn.startsWith('SKF') ? 'SKF' : pn.startsWith('FENNER') ? 'Fenner' : '',
      category: pn.includes('6205') ? 'Bearings' : pn.includes('B-52') ? 'Belts' : 'Contactors',
      quantityAvailable: qtyMatch ? Number(qtyMatch[1]) : 1,
      unitPriceInr: priceMatch ? Number(priceMatch[1]) : 0,
    });
  }

  if (syntheticRows.length === 0) {
    syntheticRows.push({
      partName: 'Unparsed Register Entry (Verify)',
      partNumber: '',
      manufacturer: '',
      category: 'Bearings',
      quantityAvailable: 1,
      unitPriceInr: 0,
    });
  }

  return validateStagedRows(syntheticRows, existingParts, supplierId, 'ocr');
}

export const SAMPLE_INVENTORY_CSV = `partName,partNumber,manufacturer,modelNumber,category,condition,dimensions,voltage,quantityAvailable,unitPriceInr
Deep Groove Ball Bearing 6205-2RS,SKF 6205-2RSH-NEW,SKF,6205-2RSH,Bearings,New,25 x 52 x 15 mm,,10,495
Inductive Proximity Sensor M12 PNP,OMRON E2B-M12KS04-NEW,Omron,E2B-M12KS04,Sensors,New,M12 x 59 mm,24V DC,6,1480
Industrial V-Belt B-54,FENNER PB-B54,Fenner,B-54,Belts,New,17 x 11 mm / 1420 mm,,15,450
3-Pole Power Contactor 25A 240V,SCHNEIDER LC1D25M7,Schneider Electric,LC1D25M7,Contactors,New,45 x 85 x 92 mm,240V AC,8,2150
`;
