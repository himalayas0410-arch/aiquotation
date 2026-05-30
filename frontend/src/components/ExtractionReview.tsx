import React, { useState } from 'react';
import { useAppStore } from '../store/store';
import { api } from '../services/api';
import { 
  Check, X, FileSpreadsheet, AlertCircle, ArrowRight, Database, 
  HelpCircle, RefreshCw, Eye, Edit2, Loader2, Sparkles, User, MapPin
} from 'lucide-react';

export const ExtractionReview: React.FC = () => {
  const excelMapping = useAppStore(state => state.excelMapping);
  const setExcelMapping = useAppStore(state => state.setExcelMapping);
  const extractionReview = useAppStore(state => state.extractionReview);
  const setExtractionReview = useAppStore(state => state.setExtractionReview);
  const updateExtractionReviewItem = useAppStore(state => state.updateExtractionReviewItem);
  const approveExtractionReview = useAppStore(state => state.approveExtractionReview);
  const clearReviewState = useAppStore(state => state.clearReviewState);
  const products = useAppStore(state => state.products);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // 1. STATE FOR EXCEL COLUMN MAPPING VIEW
  const [selectedSheet, setSelectedSheet] = useState(excelMapping?.selected_sheet || '');
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>(excelMapping?.suggested_mapping || {});

  // 2. STATE FOR PRODUCT REMATCH DIALOG
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [productSearch, setProductSearch] = useState('');

  // Handle Sheet Change
  const handleSheetChange = async (sheetName: string) => {
    if (!excelMapping) return;
    setIsLoading(true);
    setError('');
    
    try {
      // Re-read file headers for selected sheet by uploading or analyzing headers again.
      // For simplicity, we scan headers and rows on the sheet in the component
      setSelectedSheet(sheetName);
      
      // Look up if we have cached sheet data, otherwise reload
      // We can update suggested mapping accordingly.
      // But since we can query, we'll keep mapping as-is or guess default columns
      setColumnMapping(prev => ({
        ...prev,
        // Reset or adjust columns if needed
      }));
    } catch (err: any) {
      setError("Failed to change sheet.");
    } finally {
      setIsLoading(false);
    }
  };

  // Submit Excel mappings to generate fuzzy review items
  const handleProcessExcelMapping = async () => {
    if (!excelMapping) return;
    setIsLoading(true);
    setError('');
    
    try {
      const response = await api.processExcelMapping({
        filename: excelMapping.filename,
        sheet_name: selectedSheet,
        column_mapping: columnMapping
      });
      setExtractionReview(response);
    } catch (err: any) {
      setError(err.message || "Failed to process column mappings.");
    } finally {
      setIsLoading(false);
    }
  };

  // Rematch selector handler
  const handleSelectProductMatch = (itemIndex: number, prod: any) => {
    updateExtractionReviewItem(itemIndex, "matched_product_id", prod.id);
    updateExtractionReviewItem(itemIndex, "matched_name", prod.name);
    updateExtractionReviewItem(itemIndex, "unit_rate", prod.price);
    updateExtractionReviewItem(itemIndex, "gst_percentage", prod.gst);
    updateExtractionReviewItem(itemIndex, "hsn_sac", prod.hsn || '');
    updateExtractionReviewItem(itemIndex, "technical_description", prod.description_template || prod.name);
    updateExtractionReviewItem(itemIndex, "confidence", 100.0); // manual override makes confidence 100%
    setEditingItemIndex(null);
  };

  // Clear match completely (staff can override to manual text entry)
  const handleClearProductMatch = (itemIndex: number) => {
    updateExtractionReviewItem(itemIndex, "matched_product_id", null);
    updateExtractionReviewItem(itemIndex, "matched_name", null);
    updateExtractionReviewItem(itemIndex, "confidence", 0.0);
    setEditingItemIndex(null);
  };

  // --- RENDER VIEW 1: EXCEL COLUMN MAPPING ---
  if (excelMapping && !extractionReview) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-600/10 border border-blue-500/20 rounded-xl text-blue-400">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white font-outfit">Excel Mapping Pipeline</h2>
            <p className="text-slate-400 text-xs mt-0.5">Define columns from your file so the AI can extract products correctly.</p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Column list mapping */}
          <div className="md:col-span-1 space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Worksheet</label>
              <select
                value={selectedSheet}
                onChange={(e) => handleSheetChange(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-xs text-white outline-none focus:border-blue-500"
              >
                {excelMapping.sheets.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="p-4 bg-slate-950/60 border border-slate-850 rounded-xl space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">AI Column Map Suggestions</span>
              
              {/* Mapping forms */}
              {[
                { key: 'product_name', label: 'Product Name / Desc', req: true },
                { key: 'qty', label: 'Quantity Column', req: true },
                { key: 'unit_rate', label: 'Unit Rate / Price', req: true },
                { key: 'gst_percentage', label: 'GST Percentage', req: false },
                { key: 'hsn_sac', label: 'HSN / SAC Code', req: false }
              ].map(field => (
                <div key={field.key} className="space-y-1">
                  <div className="flex justify-between">
                    <label className="text-[10px] font-semibold text-slate-400">{field.label}</label>
                    {field.req && <span className="text-[9px] text-red-400 uppercase font-bold">Required</span>}
                  </div>
                  <select
                    value={columnMapping[field.key] || ''}
                    onChange={(e) => setColumnMapping(prev => ({ ...prev, [field.key]: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg text-xs text-white outline-none focus:border-blue-500"
                  >
                    <option value="">— Select Column —</option>
                    {excelMapping.headers.map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <button
              onClick={handleProcessExcelMapping}
              disabled={isLoading || !columnMapping.product_name || !columnMapping.qty || !columnMapping.unit_rate}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/30 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition active:scale-95 shadow-glow shadow-blue-600/10"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing Sheet rows...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Map & Extract Catalog
                </>
              )}
            </button>
          </div>

          {/* Worksheet preview */}
          <div className="md:col-span-2 flex flex-col h-[380px] bg-slate-950 border border-slate-850 rounded-xl overflow-hidden">
            <div className="px-4 py-2 border-b border-slate-900 bg-slate-900/50 flex justify-between items-center shrink-0">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Sheet Grid Preview (First 20 Rows)</span>
              <span className="text-[9px] text-blue-400 font-bold">{selectedSheet}</span>
            </div>
            
            <div className="flex-1 overflow-auto">
              <table className="w-full text-left border-collapse text-[10px] select-none">
                <thead>
                  <tr className="border-b border-slate-850 bg-slate-900/10 sticky top-0 text-slate-500">
                    <th className="p-2 border-r border-slate-850 text-center font-mono">Row</th>
                    {excelMapping.headers.map((h, hidx) => (
                      <th key={hidx} className="p-2 border-r border-slate-850 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850">
                  {excelMapping.raw_rows.slice(1, 20).map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/30">
                      <td className="p-2 border-r border-slate-850 text-center bg-slate-900/10 font-mono text-slate-500">{idx + 2}</td>
                      {row.map((cell, cidx) => (
                        <td key={cidx} className="p-2 border-r border-slate-850 text-slate-300 font-mono truncate max-w-44">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- RENDER VIEW 2: CONFIDENCE REVIEW SPREADSHEET ---
  if (extractionReview) {
    // Customer Overrides
    const customer = extractionReview.customer;
    
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
        
        {/* Header summary */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-600/10 border border-indigo-500/20 rounded-xl text-indigo-400">
              <Sparkles className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-outfit">AI Extraction Verification</h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Extracted {extractionReview.items.length} items. Review mappings and resolve mismatches before importing.
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={clearReviewState}
              className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 text-xs px-4 py-2 rounded-xl transition"
            >
              Cancel Import
            </button>
            <button
              onClick={approveExtractionReview}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition shadow-glow shadow-emerald-500/10"
            >
              Approve & Import to Builder
            </button>
          </div>
        </div>

        {/* Customer Detail Verification Card */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Verified Client Billing Metadata</span>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-850 px-3 py-2 rounded-xl">
              <User className="w-4 h-4 text-blue-400 shrink-0" />
              <input
                type="text"
                value={customer.name}
                onChange={(e) => {
                  setExtractionReview({
                    ...extractionReview,
                    customer: { ...customer, name: e.target.value }
                  });
                }}
                placeholder="Client Business Name"
                className="bg-transparent text-xs text-white outline-none w-full font-semibold"
              />
            </div>
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-850 px-3 py-2 rounded-xl">
              <MapPin className="w-4 h-4 text-blue-400 shrink-0" />
              <input
                type="text"
                value={customer.address}
                onChange={(e) => {
                  setExtractionReview({
                    ...extractionReview,
                    customer: { ...customer, address: e.target.value }
                  });
                }}
                placeholder="Client Remittance Address"
                className="bg-transparent text-xs text-white outline-none w-full"
              />
            </div>
            <div className="flex items-center gap-2 bg-slate-900 border border-slate-850 px-3 py-2 rounded-xl">
              <Database className="w-4 h-4 text-blue-400 shrink-0" />
              <input
                type="text"
                value={customer.gstin}
                onChange={(e) => {
                  setExtractionReview({
                    ...extractionReview,
                    customer: { ...customer, gstin: e.target.value }
                  });
                }}
                placeholder="Client GSTIN"
                className="bg-transparent text-xs text-white outline-none w-full font-mono uppercase"
              />
            </div>
          </div>
        </div>

        {/* Tabular review grid */}
        <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
          <div className="overflow-x-auto max-h-[350px]">
            <table className="w-full text-left border-collapse text-xs select-none">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/50 text-slate-500 font-semibold">
                  <th className="p-3 text-center">Ignore</th>
                  <th className="p-3">Confidence</th>
                  <th className="p-3">Extracted Vendor Item</th>
                  <th className="p-3">Catalog Matched Product</th>
                  <th className="p-3 text-center">Qty</th>
                  <th className="p-3 text-right">Rate (₹)</th>
                  <th className="p-3 text-center">GST %</th>
                  <th className="p-3 text-center">HSN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {extractionReview.items.map((item, idx) => {
                  // Determine confidence class color
                  let confColor = 'bg-red-500/10 text-red-400 border-red-500/20';
                  if (item.confidence >= 85) confColor = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
                  else if (item.confidence >= 65) confColor = 'bg-amber-500/10 text-amber-400 border-amber-500/20';

                  return (
                    <tr key={idx} className={`hover:bg-slate-900/30 group transition-colors ${item.ignored ? 'opacity-40' : ''}`}>
                      {/* Ignore checkbox */}
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={item.ignored}
                          onChange={(e) => updateExtractionReviewItem(idx, "ignored", e.target.checked)}
                          className="rounded border-slate-800 text-blue-600 bg-slate-950 focus:ring-blue-500"
                        />
                      </td>

                      {/* Confidence Score Pill */}
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-wider uppercase border ${confColor}`}>
                          {item.confidence}%
                        </span>
                      </td>

                      {/* Raw vendor name */}
                      <td className="p-3 text-slate-400 font-mono truncate max-w-44" title={item.raw_name}>{item.raw_name}</td>

                      {/* Matched product from Catalog */}
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span className="text-white font-semibold truncate max-w-48">
                            {item.matched_name || '— Unmapped / Custom Row —'}
                          </span>
                          
                          <button
                            onClick={() => {
                              setEditingItemIndex(idx);
                              setProductSearch(item.matched_name || item.raw_name);
                            }}
                            className="p-1 text-slate-500 hover:text-white rounded hover:bg-slate-900 transition shrink-0"
                            title="Rematch with database catalog"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Qty */}
                      <td className="p-3 text-center">
                        <input
                          type="number"
                          value={item.qty}
                          onChange={(e) => updateExtractionReviewItem(idx, "qty", Number(e.target.value))}
                          className="w-12 bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded text-center text-white"
                        />
                      </td>

                      {/* Rate */}
                      <td className="p-3 text-right">
                        <input
                          type="number"
                          value={item.unit_rate}
                          onChange={(e) => updateExtractionReviewItem(idx, "unit_rate", Number(e.target.value))}
                          className="w-20 bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded text-right font-mono text-white"
                        />
                      </td>

                      {/* GST */}
                      <td className="p-3 text-center">
                        <input
                          type="number"
                          value={item.gst_percentage}
                          onChange={(e) => updateExtractionReviewItem(idx, "gst_percentage", Number(e.target.value))}
                          className="w-12 bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded text-center text-white"
                        />
                      </td>

                      {/* HSN */}
                      <td className="p-3 text-center">
                        <input
                          type="text"
                          value={item.hsn_sac}
                          onChange={(e) => updateExtractionReviewItem(idx, "hsn_sac", e.target.value)}
                          className="w-16 bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded text-center font-mono text-white text-[10px]"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Catalog Rematcher Search Modal Dialog */}
        {editingItemIndex !== null && (
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-premium overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-800 flex justify-between items-center">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Catalog Database Rematch</span>
                <button
                  onClick={() => setEditingItemIndex(null)}
                  className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Type to search catalog catalog..."
                  className="w-full bg-slate-950 border border-slate-850 px-3 py-2 rounded-xl text-xs text-white outline-none focus:border-blue-500"
                />

                <div className="max-h-56 overflow-y-auto space-y-1.5">
                  {/* Manual / custom entry option */}
                  <button
                    onClick={() => handleClearProductMatch(editingItemIndex)}
                    className="w-full text-left p-2 bg-slate-950 border border-dashed border-slate-850 text-slate-400 hover:text-white rounded-lg text-xs font-medium transition"
                  >
                    Clear Match & Treat as Custom Row
                  </button>
                  
                  {products
                    .filter(p => (p.name || '').toLowerCase().includes(productSearch.toLowerCase()))
                    .slice(0, 15)
                    .map(prod => (
                      <button
                        key={prod.id}
                        onClick={() => handleSelectProductMatch(editingItemIndex, prod)}
                        className="w-full text-left p-2.5 hover:bg-slate-950 border border-transparent hover:border-slate-850 rounded-xl text-xs flex justify-between items-center transition"
                      >
                        <div className="min-w-0 pr-4">
                          <div className="font-semibold text-white truncate">{prod.name}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{prod.brand} | HSN: {prod.hsn}</div>
                        </div>
                        <span className="text-blue-400 font-mono font-bold shrink-0">₹{prod.price.toLocaleString('en-IN')}</span>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    );
  }

  return null;
};
