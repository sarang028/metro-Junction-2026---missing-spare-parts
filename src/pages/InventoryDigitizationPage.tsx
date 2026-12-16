import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  ScanLine,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePartBridge } from '../context/PartBridgeContext';
import {
  parseCsvInventoryFile,
  parseExcelInventoryFile,
  parsePaperOcrTextToRows,
  runBrowserOcr,
  SAMPLE_INVENTORY_CSV,
  SAMPLE_PAPER_REGISTER_IMAGE,
  StagedInventoryRow,
} from '../engines/ocrAndImportEngine';
import { PartCategory } from '../types/partbridge';

export const InventoryDigitizationPage: React.FC = () => {
  const { activeSupplier, parts, bulkImportParts, setActiveSection, pushToast } =
    usePartBridge();

  const [stagedRows, setStagedRows] = useState<StagedInventoryRow[]>([]);
  const [ocrScanning, setOcrScanning] = useState(false);
  const [paperPreviewUrl, setPaperPreviewUrl] = useState<string>(SAMPLE_PAPER_REGISTER_IMAGE);
  const [rawOcrText, setRawOcrText] = useState('');

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_INVENTORY_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'partbridge-sample-inventory.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseCsvInventoryFile(file, parts, activeSupplier.id);
      setStagedRows(rows);
      pushToast('CSV Parsed', `${rows.length} rows staged for review before import.`, 'info');
    } catch {
      pushToast('CSV Parse Failed', 'Check CSV column headers and try again.', 'error');
    }
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseExcelInventoryFile(file, parts, activeSupplier.id);
      setStagedRows(rows);
      pushToast('Excel Parsed', `${rows.length} rows staged for review before import.`, 'info');
    } catch {
      pushToast('Excel Parse Failed', 'Could not read Excel workbook.', 'error');
    }
  };

  const handlePaperPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPaperPreviewUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleRunPaperOcr = async () => {
    setOcrScanning(true);
    const fallbackText =
      'SKF 6205-2RSH : QTY 8 | ₹490\nFENNER B-52 BELT : QTY 12 | ₹410\nSCHNEIDER LC1D32M7 : QTY 4 | ₹2400';
    const res = await runBrowserOcr(
      paperPreviewUrl,
      paperPreviewUrl === SAMPLE_PAPER_REGISTER_IMAGE ? fallbackText : undefined
    );
    setRawOcrText(res.extractedText);
    const parsed = parsePaperOcrTextToRows(
      res.extractedText || fallbackText,
      parts,
      activeSupplier.id
    );
    setStagedRows(parsed);
    setOcrScanning(false);
    pushToast(
      'Paper Register Digitized (Review Required)',
      'Verify every OCR-extracted quantity and price before importing.',
      'warning'
    );
  };

  const updateRow = (tempId: string, patch: Partial<StagedInventoryRow>) => {
    setStagedRows((prev) =>
      prev.map((r) => {
        if (r.tempId !== tempId) return r;
        const next = { ...r, ...patch };
        const missing: string[] = [];
        if (!next.partName.trim()) missing.push('Part Name');
        if (!next.partNumber.trim()) missing.push('Part Number');
        if (!next.manufacturer.trim()) missing.push('Manufacturer');
        if (next.quantityAvailable < 0) missing.push('Quantity');
        if (next.unitPriceInr <= 0) missing.push('Price (INR)');
        return { ...next, missingFields: missing };
      })
    );
  };

  const removeRow = (tempId: string) => {
    setStagedRows((prev) => prev.filter((r) => r.tempId !== tempId));
  };

  const validRows = stagedRows.filter((r) => r.missingFields.length === 0);

  const handleConfirmImport = () => {
    if (validRows.length === 0) {
      pushToast('No Valid Rows', 'Fix missing required fields before importing.', 'error');
      return;
    }
    bulkImportParts(
      validRows.map((r) => ({
        supplierId: activeSupplier.id,
        partName: r.partName,
        partNumber: r.partNumber,
        manufacturer: r.manufacturer,
        modelNumber: r.modelNumber || r.partNumber,
        category: r.category,
        condition: r.condition,
        specs: {
          dimensions: r.dimensions || undefined,
          voltage: r.voltage || undefined,
        },
        quantityAvailable: r.quantityAvailable,
        unitPriceInr: r.unitPriceInr,
        freshnessStatus: r.quantityAvailable > 0 ? 'Recently confirmed' : 'Out of stock',
        warrantyInfo: 'Imported supplier stock (Demo)',
        keywords: [r.partName.toLowerCase(), r.partNumber.toLowerCase()],
      }))
    );
    setStagedRows([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Industrial Inventory Digitization ({activeSupplier.name})
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Convert paper store registers, CSV exports, and Excel spreadsheets into searchable PartBridge stock. Imported items appear immediately in Factory Smart Search.
          </p>
        </div>
        <button
          onClick={handleDownloadSampleCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          <Download className="w-4 h-4 text-[#FF6B35]" />
          Download Sample CSV
        </button>
      </div>

      {/* Three Ingestion Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* CSV Upload */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            1. CSV Upload (PapaParse)
          </div>
          <p className="text-xs text-slate-500">
            Import structured or messy CSV sheets. Automatic duplicate & missing-field checks before commit.
          </p>
          <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#FF6B35] cursor-pointer">
            <Upload className="w-4 h-4" />
            Select .CSV File
            <input type="file" accept=".csv,text/csv" onChange={handleCsvUpload} className="hidden" />
          </label>
        </div>

        {/* Excel Upload */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <FileSpreadsheet className="w-4 h-4 text-blue-600" />
            2. Excel Upload (.XLSX)
          </div>
          <p className="text-xs text-slate-500">
            Upload .xlsx maintenance store workbooks directly in your browser (secure client parser, zero backend needed).
          </p>
          <label className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded border border-dashed border-slate-300 dark:border-slate-700 hover:border-[#FF6B35] cursor-pointer">
            <Upload className="w-4 h-4" />
            Select .XLSX File
            <input
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={handleExcelUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* Paper Register OCR */}
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Camera className="w-4 h-4 text-[#FF6B35]" />
            3. Paper Register Photo (OCR)
          </div>
          <p className="text-xs text-slate-500">
            Extract part codes from handwritten/printed register photos. Never trusted blindly — manual review required.
          </p>
          <div className="flex gap-2">
            <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded border border-slate-300 dark:border-slate-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Photo
              <input type="file" accept="image/*" onChange={handlePaperPhotoUpload} className="hidden" />
            </label>
            <button
              onClick={handleRunPaperOcr}
              disabled={ocrScanning}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded bg-[#FF6B35] text-white"
            >
              <ScanLine className="w-3.5 h-3.5" />
              {ocrScanning ? 'Scanning...' : 'Scan Sample'}
            </button>
          </div>
        </div>
      </div>

      {rawOcrText && (
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
          <strong>Raw OCR Output (Verify Before Importing):</strong>{' '}
          <span className="font-mono">{rawOcrText}</span>
        </div>
      )}

      {/* Editable Staging Preview */}
      {stagedRows.length > 0 && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Editable Inventory Preview ({stagedRows.length} staged · {validRows.length} ready)
              </h2>
              <p className="text-[11px] text-slate-500">
                Review OCR/spreadsheet rows, resolve missing fields or duplicates, then confirm import.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStagedRows([])}
                className="px-3 py-1.5 text-xs rounded border border-slate-300 dark:border-slate-700"
              >
                Clear
              </button>
              <button
                onClick={handleConfirmImport}
                disabled={validRows.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded bg-[#16A34A] text-white disabled:opacity-40"
              >
                <CheckCircle2 className="w-4 h-4" />
                Confirm & Import {validRows.length} Parts
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 dark:bg-slate-800 uppercase text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="px-2.5 py-2">Part Name</th>
                  <th className="px-2.5 py-2">Part Number</th>
                  <th className="px-2.5 py-2">Manufacturer</th>
                  <th className="px-2.5 py-2">Category</th>
                  <th className="px-2.5 py-2">Qty</th>
                  <th className="px-2.5 py-2">Price (₹)</th>
                  <th className="px-2.5 py-2">Validation</th>
                  <th className="px-2.5 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {stagedRows.map((row) => (
                  <tr key={row.tempId}>
                    <td className="p-2">
                      <input
                        value={row.partName}
                        onChange={(e) => updateRow(row.tempId, { partName: e.target.value })}
                        className="w-44 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        value={row.partNumber}
                        onChange={(e) => updateRow(row.tempId, { partNumber: e.target.value })}
                        className="w-36 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-transparent font-mono"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        value={row.manufacturer}
                        onChange={(e) => updateRow(row.tempId, { manufacturer: e.target.value })}
                        className="w-28 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                      />
                    </td>
                    <td className="p-2">
                      <select
                        value={row.category}
                        onChange={(e) =>
                          updateRow(row.tempId, { category: e.target.value as PartCategory })
                        }
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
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
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        value={row.quantityAvailable}
                        onChange={(e) =>
                          updateRow(row.tempId, { quantityAvailable: Number(e.target.value) })
                        }
                        className="w-16 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-transparent font-mono"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        value={row.unitPriceInr}
                        onChange={(e) =>
                          updateRow(row.tempId, { unitPriceInr: Number(e.target.value) })
                        }
                        className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-transparent font-mono"
                      />
                    </td>
                    <td className="p-2">
                      <div className="space-y-0.5">
                        {row.isDuplicate && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-medium">
                            <AlertTriangle className="w-3 h-3" /> Duplicate Part #
                          </span>
                        )}
                        {row.missingFields.length > 0 ? (
                          <span className="block text-[11px] text-red-600">
                            Missing: {row.missingFields.join(', ')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
                            <CheckCircle2 className="w-3 h-3" /> Ready
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-2 text-right">
                      <button
                        onClick={() => removeRow(row.tempId)}
                        className="p-1 text-red-600 hover:bg-red-500/10 rounded"
                        aria-label="Remove staged row"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={() => setActiveSection('smart-search')}
          className="text-xs font-semibold text-[#FF6B35] hover:underline"
        >
          Verify imported parts in Factory Smart Search →
        </button>
      </div>
    </div>
  );
};
