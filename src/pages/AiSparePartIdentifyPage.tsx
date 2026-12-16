import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  AlertCircle,
  Box,
  Camera,
  CheckCircle2,
  FileSearch,
  ScanLine,
  Search,
  Siren,
  Upload,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { usePartBridge } from '../context/PartBridgeContext';
import {
  OcrResult,
  runBrowserOcr,
  SAMPLE_DEMO_IMAGES,
  SamplePartImage,
} from '../engines/ocrAndImportEngine';
import { searchAndRankParts } from '../engines/searchAndRankingEngine';
import { PartCategory } from '../types/partbridge';
import { CompatibilityBadge, FreshnessBadge } from '../components/BadgePrimitives';
import { formatINR } from '../utils/geoAndFormat';
import { categoryTo3DKind } from '../components/three/SparePartViewer3D';

const SparePartViewer3D = lazy(() =>
  import('../components/three/SparePartViewer3D').then((m) => ({ default: m.SparePartViewer3D }))
);

export const AiSparePartIdentifyPage: React.FC = () => {
  const {
    parts,
    suppliers,
    activeFactory,
    createEmergencyRequest,
    setActiveSection,
    pushToast,
    lowPerfMode,
    forceWebglFallback,
  } = usePartBridge();
  const [show3DPreview, setShow3DPreview] = useState(false);

  const [selectedImageUrl, setSelectedImageUrl] = useState<string>(SAMPLE_DEMO_IMAGES[0].dataUrl);
  const [selectedSample, setSelectedSample] = useState<SamplePartImage | null>(
    SAMPLE_DEMO_IMAGES[0]
  );
  const [isScanning, setIsScanning] = useState(false);
  const [ocrResult, setOcrResult] = useState<OcrResult | null>(null);

  // User-entered specification inputs (explicitly separated from OCR text)
  const [manualPartNumber, setManualPartNumber] = useState('');
  const [machineDetails, setMachineDetails] = useState('Haas VF-3 CNC Mill — Main Spindle');
  const [selectedCategory, setSelectedCategory] = useState<PartCategory>('Bearings');
  const [boreMm, setBoreMm] = useState('25');
  const [voltageSpec, setVoltageSpec] = useState('');
  const [dimensionsSpec, setDimensionsSpec] = useState('25 x 52 x 15 mm');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSelectedImageUrl(reader.result);
        setSelectedSample(null);
        setOcrResult(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePickSample = (sample: SamplePartImage) => {
    setSelectedSample(sample);
    setSelectedImageUrl(sample.dataUrl);
    setSelectedCategory(sample.category);
    setBoreMm(sample.specsHint.boreMm ? String(sample.specsHint.boreMm) : '');
    setVoltageSpec(sample.specsHint.voltage || '');
    setDimensionsSpec(sample.specsHint.dimensions || '');
    setOcrResult(null);
  };

  const handleRunScan = async () => {
    setIsScanning(true);
    const res = await runBrowserOcr(selectedImageUrl, selectedSample?.simulatedLabelText);
    setOcrResult(res);
    setIsScanning(false);
    pushToast(
      res.usedRealOcr ? 'Browser OCR Complete' : 'Demo Label Text Parsed',
      res.detectedPartNumbers[0]
        ? `Detected token: ${res.detectedPartNumbers[0]}`
        : 'Review extracted details and match candidates below.',
      'info'
    );
  };

  const effectiveQuery = useMemo(() => {
    if (manualPartNumber.trim()) return manualPartNumber.trim();
    if (ocrResult?.detectedPartNumbers[0]) return ocrResult.detectedPartNumbers[0];
    if (ocrResult?.extractedText) return ocrResult.extractedText.slice(0, 40);
    return selectedSample?.partNumberHint || '';
  }, [manualPartNumber, ocrResult, selectedSample]);

  const localCandidates = useMemo(() => {
    if (!effectiveQuery && !dimensionsSpec && !voltageSpec) return [];
    return searchAndRankParts(
      parts,
      suppliers,
      activeFactory,
      {
        query: effectiveQuery || `${selectedCategory} ${dimensionsSpec} ${voltageSpec}`.trim(),
        maxDistanceKm: 50,
        maxPriceInr: 100000,
        onlyInStock: false,
        category: selectedCategory,
        manufacturer: 'All',
        condition: 'All',
        supplierType: 'All',
        maxDeliveryMinutes: 180,
        freshnessFilter: 'All',
        sortBy: 'best_match',
        urgencyContext: 'Critical',
      },
      {
        partName: effectiveQuery || selectedCategory,
        partNumber: manualPartNumber || ocrResult?.detectedPartNumbers[0] || selectedSample?.partNumberHint,
        category: selectedCategory,
        specs: {
          dimensions: dimensionsSpec || undefined,
          boreMm: boreMm ? Number(boreMm) : undefined,
          voltage: voltageSpec || undefined,
        },
      }
    ).slice(0, 6);
  }, [
    effectiveQuery,
    parts,
    suppliers,
    activeFactory,
    selectedCategory,
    dimensionsSpec,
    boreMm,
    voltageSpec,
    manualPartNumber,
    ocrResult,
    selectedSample,
  ]);

  const missingSpecifications = useMemo(() => {
    const missing: string[] = [];
    if (!manualPartNumber && !ocrResult?.detectedPartNumbers.length) {
      missing.push('Verified OEM Part Number');
    }
    if (selectedCategory === 'Bearings' && !boreMm) {
      missing.push('Inner Bore Diameter (mm)');
    }
    if (
      (selectedCategory === 'Sensors' ||
        selectedCategory === 'Valves' ||
        selectedCategory === 'Contactors') &&
      !voltageSpec
    ) {
      missing.push('Operating / Coil Voltage (e.g., 24V DC or 230V AC)');
    }
    if (!dimensionsSpec) {
      missing.push('Physical Dimensions / Mounting Standard');
    }
    return missing;
  }, [manualPartNumber, ocrResult, selectedCategory, boreMm, voltageSpec, dimensionsSpec]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Spare Part Identification (OCR + Guided Specification Matcher)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Transparent prototype pipeline: uses browser-based Tesseract OCR for labels + guided manual specs for damaged/unlabeled parts. No fabricated vision classifier.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Image Upload + Sample Demo Picker + Scanner */}
        <div className="xl:col-span-6 space-y-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#FF6B35]" />
                1. Component or Label Image
              </h2>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Upload Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Sample Demo Images */}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Sample Demo Images (Simulated Demonstration Assets)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SAMPLE_DEMO_IMAGES.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => handlePickSample(sample)}
                    className={`p-2 text-left rounded border transition-colors ${
                      selectedSample?.id === sample.id
                        ? 'border-[#FF6B35] bg-orange-500/10'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {sample.partNumberHint}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{sample.category}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Image Preview with Technical Targeting Corners, Scan Grid & Scan Beam */}
            <div className="relative rounded-md overflow-hidden border border-slate-700 bg-slate-950 aspect-[16/9] flex items-center justify-center">
              <img
                src={selectedImageUrl}
                alt="Uploaded spare part preview"
                className="max-h-full max-w-full object-contain"
              />
              {/* Technical Targeting Corners */}
              <div className="pointer-events-none absolute inset-2.5">
                <span className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#FF6B35]" />
                <span className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#FF6B35]" />
                <span className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#FF6B35]" />
                <span className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#FF6B35]" />
              </div>
              {isScanning && (
                <div
                  className="pointer-events-none absolute inset-0 opacity-25"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, #FF6B35 1px, transparent 1px), linear-gradient(to bottom, #FF6B35 1px, transparent 1px)',
                    backgroundSize: '24px 24px',
                  }}
                />
              )}
              {isScanning && (
                <motion.div
                  initial={{ top: '0%' }}
                  animate={{ top: ['0%', '92%', '0%'] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                  className="absolute left-0 right-0 h-1 bg-[#FF6B35] shadow-[0_0_16px_4px_rgba(255,107,53,0.75)]"
                />
              )}
              {isScanning && (
                <div className="absolute inset-0 bg-slate-950/35 flex items-center justify-center">
                  <span className="px-3 py-1.5 rounded bg-slate-900/90 text-white text-xs font-mono border border-orange-500/50">
                    Running Tesseract Browser OCR...
                  </span>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleRunScan}
                disabled={isScanning}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#0B1220] dark:bg-[#FF6B35] text-white hover:opacity-95 disabled:opacity-50"
              >
                <ScanLine className="w-4 h-4" />
                {isScanning ? 'Scanning Image...' : 'Scan Label & Extract Part Number'}
              </button>
              <button
                type="button"
                onClick={() => setShow3DPreview((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-md border border-slate-300 dark:border-slate-700 hover:border-[#FF6B35]"
              >
                <Box className="w-4 h-4 text-[#FF6B35]" />
                {show3DPreview ? 'Hide 3D' : '3D Model'}
              </button>
            </div>

            {show3DPreview && (
              <Suspense
                fallback={
                  <div className="h-64 rounded-lg bg-slate-900 animate-pulse flex items-center justify-center text-xs font-mono text-slate-400">
                    Loading 3D Candidate Viewer...
                  </div>
                }
              >
                <SparePartViewer3D
                  kind={categoryTo3DKind(selectedCategory)}
                  title={effectiveQuery || selectedCategory}
                  lowPerfMode={lowPerfMode}
                  forceFallback={forceWebglFallback}
                  heightClass="h-64"
                />
              </Suspense>
            )}
          </div>

          {/* Provenance Separation Box */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Identification Provenance (Transparent Separation)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded border border-blue-500/30 bg-blue-500/5">
                <div className="font-semibold text-blue-700 dark:text-blue-400">
                  OCR-Extracted Information
                </div>
                {ocrResult ? (
                  <div className="mt-1 space-y-1 text-slate-700 dark:text-slate-300">
                    <div className="font-mono text-[11px] break-words">
                      {ocrResult.extractedText || 'No text detected'}
                    </div>
                    {ocrResult.detectedPartNumbers.length > 0 && (
                      <div className="font-semibold">
                        Tokens: {ocrResult.detectedPartNumbers.join(', ')}
                      </div>
                    )}
                    {ocrResult.warning && (
                      <div className="text-[11px] text-amber-600 dark:text-amber-400">
                        {ocrResult.warning}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-1 text-slate-500">Click "Scan Label" to run OCR.</div>
                )}
              </div>

              <div className="p-3 rounded border border-emerald-500/30 bg-emerald-500/5">
                <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                  User-Entered Information
                </div>
                <div className="mt-1 space-y-0.5 text-slate-700 dark:text-slate-300">
                  <div>Part #: {manualPartNumber || 'Not manually entered'}</div>
                  <div>Category: {selectedCategory}</div>
                  <div>Dimensions: {dimensionsSpec || '—'}</div>
                  {voltageSpec && <div>Voltage: {voltageSpec}</div>}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Guided Specification Entry + Local Match Results */}
        <div className="xl:col-span-6 space-y-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileSearch className="w-4 h-4 text-[#FF6B35]" />
              2. Manual Part # & Guided Specification Workflow (For Unlabeled / Damaged Parts)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Manual Part Number (Overrides OCR)
                </label>
                <input
                  type="text"
                  value={manualPartNumber}
                  onChange={(e) => setManualPartNumber(e.target.value)}
                  placeholder="e.g., SKF 6205-2RSH"
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Component Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value as PartCategory)}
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
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Machine / Assembly Details
                </label>
                <input
                  type="text"
                  value={machineDetails}
                  onChange={(e) => setMachineDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Dimensions / Size
                </label>
                <input
                  type="text"
                  value={dimensionsSpec}
                  onChange={(e) => setDimensionsSpec(e.target.value)}
                  placeholder="e.g., 25 x 52 x 15 mm or M12"
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Shaft / Bore Diameter (mm)
                </label>
                <input
                  type="number"
                  value={boreMm}
                  onChange={(e) => setBoreMm(e.target.value)}
                  placeholder="e.g., 25"
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Voltage (if electrical/valve/sensor)
                </label>
                <input
                  type="text"
                  value={voltageSpec}
                  onChange={(e) => setVoltageSpec(e.target.value)}
                  placeholder="e.g., 24V DC or 230V AC"
                  className="w-full px-3 py-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950"
                />
              </div>
            </div>

            {missingSpecifications.length > 0 && (
              <div className="rounded border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong>Missing Specifications:</strong> {missingSpecifications.join(' · ')}.
                  Recommended next step: verify caliper measurement or machine manual before ordering.
                </div>
              </div>
            )}
          </div>

          {/* Local Matching Results */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                3. Local Inventory Matching Results ({localCandidates.length})
              </h2>
              <button
                onClick={() => setActiveSection('smart-search')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B35] hover:underline"
              >
                <Search className="w-3.5 h-3.5" />
                Open Full Search
              </button>
            </div>

            <div className="space-y-2.5">
              {localCandidates.map(({ part, supplier, distanceKm, estimatedDeliveryMinutes, compatibility }) => (
                <div
                  key={part.id}
                  className="rounded-md border border-slate-200 dark:border-slate-800 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {part.partName}
                      </span>
                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800">
                        {part.partNumber}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {compatibility && <CompatibilityBadge status={compatibility.status} />}
                      <FreshnessBadge status={part.freshnessStatus} />
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {supplier.name} · {distanceKm} km · ~{estimatedDeliveryMinutes}m ETA · Qty: {part.quantityAvailable}
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <span className="text-sm font-mono font-bold text-slate-900 dark:text-white">
                      {formatINR(part.unitPriceInr)}
                    </span>
                    <button
                      disabled={compatibility?.status === 'Incompatible' || part.quantityAvailable <= 0}
                      onClick={() => {
                        createEmergencyRequest({
                          factoryId: activeFactory.id,
                          machineName: machineDetails,
                          requiredPartName: part.partName,
                          partNumber: part.partNumber,
                          category: part.category,
                          quantity: 1,
                          urgency: 'Critical',
                          hourlyDowntimeCostInr: activeFactory.hourlyDowntimeLossInr,
                          requiredDeliveryMinutes: 45,
                          requiredSpecs: part.specs,
                          additionalNotes: `Identified via Visual/OCR module (${selectedSample ? 'Simulated Demo Sample' : 'Uploaded Image'}).`,
                          imagePreviewDataUrl: selectedImageUrl,
                        });
                        setActiveSection('emergency-requests');
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-[#FF6B35] text-white hover:bg-[#e55a27] disabled:opacity-40"
                    >
                      <Siren className="w-3 h-3" />
                      Request Now
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
