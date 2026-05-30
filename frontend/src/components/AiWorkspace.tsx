import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/store';
import { api } from '../services/api';
import { 
  Upload, FileSpreadsheet, Sparkles, CheckCircle, AlertCircle, 
  HelpCircle, RefreshCw, Loader2, User, MapPin, Database, Trash2, 
  ArrowRight, Link, Check, X, ShieldAlert, ArrowUpRight
} from 'lucide-react';

export const AiWorkspace: React.FC = () => {
  const excelMapping = useAppStore(state => state.excelMapping);
  const setExcelMapping = useAppStore(state => state.setExcelMapping);
  const extractionReview = useAppStore(state => state.extractionReview);
  const setExtractionReview = useAppStore(state => state.setExtractionReview);
  const updateExtractionReviewItem = useAppStore(state => state.updateExtractionReviewItem);
  const approveExtractionReview = useAppStore(state => state.approveExtractionReview);
  const clearReviewState = useAppStore(state => state.clearReviewState);
  const products = useAppStore(state => state.products);
  const setProducts = useAppStore(state => state.setProducts);
  const history = useAppStore(state => state.history);
  const setHistory = useAppStore(state => state.setHistory);
  const setActiveQuotation = useAppStore(state => state.setActiveQuotation);

  // Local State
  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const [ocrMessage, setOcrMessage] = useState('');
  const [ocrError, setOcrError] = useState('');
  const [uploadQuotationType, setUploadQuotationType] = useState<'sales' | 'purchase'>('sales');

  // Excel mapping state
  const [selectedSheet, setSelectedSheet] = useState(excelMapping?.selected_sheet || '');
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>(excelMapping?.suggested_mapping || {});
  const [isMappingLoading, setIsMappingLoading] = useState(false);

  // Link suggestions helper state
  const [unlinkedPqs, setUnlinkedPqs] = useState<any[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [showLinkSuggestions, setShowLinkSuggestions] = useState(false);
  const [linkingPq, setLinkingPq] = useState<any | null>(null);
  const [targetSqs, setTargetSqs] = useState<any[]>([]);
  const [selectedTargetSqId, setSelectedTargetSqId] = useState<number | null>(null);
  const [targetSqDetails, setTargetSqDetails] = useState<any | null>(null);
  const [loadingSqDetails, setLoadingSqDetails] = useState(false);
  const [linkingStatus, setLinkingStatus] = useState('');

  // Fetch unlinked quotes
  const fetchUnlinkedQuotes = async () => {
    try {
      setLoadingSuggestions(true);
      const res = await api.getRelationshipHub();
      setUnlinkedPqs(res.unlinked_pqs || []);
    } catch (err) {
      console.error("Failed to load unlinked quotes:", err);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  useEffect(() => {
    fetchUnlinkedQuotes();
    if (products.length === 0) {
      api.getProducts().then(setProducts).catch(console.error);
    }
  }, []);

  const handleOcrFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    setIsOcrLoading(true);
    setOcrMessage("Uploading file for AI analysis...");
    setOcrError('');

    try {
      const response = await api.uploadDocumentOcr(file);
      
      if (response.file_type === 'excel_csv') {
        setExcelMapping(response);
        setExtractionReview(null);
        setOcrMessage("Excel sheet structure analyzed! Defining column mappings.");
      } else {
        setExtractionReview(response);
        setExcelMapping(null);
        setOcrMessage("PDF layout analyzed! Verifying items verification grid.");
      }
      
      setActiveQuotation({
        id: null,
        quotation_number: '',
        customer_name: response.customer?.name || "Extracted Customer",
        print_name: response.customer?.name || "Extracted Customer",
        customer_address: response.customer?.address || "",
        customer_gstin: response.customer?.gstin || "",
        date: new Date().toISOString().split('T')[0],
        subject: `Proposal generated from ${file.name}`,
        round_off_amount: 0,
        blocks: [
          { id: 'b-head', type: 'header', content: { company: 'TRANSOFT INFOTECH', logo: true } },
          { id: 'b-cust', type: 'customer', content: { name: response.customer?.name || 'Extracted Customer', print_name: response.customer?.name || 'Extracted Customer', address: response.customer?.address || '', gstin: response.customer?.gstin || '' } },
          { id: 'b-tbl', type: 'table', content: { items: [] } },
          { id: 'b-trms', type: 'terms', content: { title: 'Terms & Conditions', body: '1. Warranty: 1 year standard warranty.\n2. Payment: 50% advance, balance against delivery.' } },
          { id: 'b-sig', type: 'signature', content: { signer_name: 'Authorized Signee' } }
        ],
        status: 'draft',
        version: 1,
        quotation_type: uploadQuotationType
      });

    } catch (err: any) {
      setOcrError(err.message || "Failed to parse document details.");
    } finally {
      setIsOcrLoading(false);
    }
  };

  const handleProcessExcelMapping = async () => {
    if (!excelMapping) return;
    setIsMappingLoading(true);
    setOcrError('');
    
    try {
      const response = await api.processExcelMapping({
        filename: excelMapping.filename,
        sheet_name: selectedSheet,
        column_mapping: columnMapping
      });
      setExtractionReview(response);
    } catch (err: any) {
      setOcrError(err.message || "Failed to process column mappings.");
    } finally {
      setIsMappingLoading(false);
    }
  };

  const handleSelectProductMatch = (itemIndex: number, prod: any) => {
    updateExtractionReviewItem(itemIndex, {
      matched_product_id: prod.id,
      matched_name: prod.name,
      unit_rate: prod.price,
      gst_percentage: prod.gst,
      hsn_sac: prod.hsn || '',
      technical_description: prod.description_template || prod.name,
      confidence: 100.0
    });
  };

  const handleClearProductMatch = (itemIndex: number) => {
    const originalRawName = extractionReview?.items[itemIndex]?.raw_name || "";
    updateExtractionReviewItem(itemIndex, {
      matched_product_id: null,
      matched_name: originalRawName,
      confidence: 0.0
    });
  };

  // Linking Suggestion helpers
  const handleStartLinking = async (pq: any) => {
    setLinkingPq(pq);
    setLoadingSqDetails(true);
    try {
      const quotes = await api.getQuotations();
      const sqs = quotes.filter((q: any) => q.quotation_type !== 'purchase');
      setTargetSqs(sqs);
      if (sqs.length > 0) {
        setSelectedTargetSqId(sqs[0].id);
        const details = await api.getQuotation(sqs[0].id);
        setTargetSqDetails(details);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSqDetails(false);
    }
  };

  const handleSelectTargetSq = async (sqId: number) => {
    setSelectedTargetSqId(sqId);
    setLoadingSqDetails(true);
    try {
      const details = await api.getQuotation(sqId);
      setTargetSqDetails(details);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSqDetails(false);
    }
  };

  const handleConfirmItemLink = async (pqItemId: number, sqItemId: number) => {
    try {
      setLinkingStatus("Linking items...");
      await api.createQuotationRelationship(pqItemId, sqItemId);
      setLinkingStatus("Linked!");
      
      if (selectedTargetSqId) {
        const details = await api.getQuotation(selectedTargetSqId);
        setTargetSqDetails(details);
      }
      fetchUnlinkedQuotes();
      setTimeout(() => setLinkingStatus(''), 1500);
    } catch (err: any) {
      alert("Linking failed: " + err.message);
      setLinkingStatus('');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn text-slate-100 font-sans h-full overflow-y-auto pb-12">
      
      {/* Page Header */}
      <div className="flex justify-between items-center border-b border-slate-850 pb-4">
        <div>
          <h1 className="text-xl font-outfit font-extrabold text-white flex items-center gap-2 uppercase tracking-wide">
            <Sparkles className="w-5 h-5 text-blue-500" />
            AI BOQ Workspace
          </h1>
          <p className="text-[10px] text-slate-500 mt-1">
            Upload client specifications or vendor estimates to extract structured items and resolve relationships
          </p>
        </div>
      </div>

      {/* PIPELINE VIEW 1: DRAG AND DROP BOQ UPLOAD */}
      {!excelMapping && !extractionReview && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6 space-y-4 shadow-xl">
              <h3 className="text-xs uppercase font-extrabold tracking-wider text-slate-300">Extract New Quotation</h3>
              
              <div className="space-y-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-slate-500">Quotation Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setUploadQuotationType('purchase')}
                    className={`relative p-4 rounded-xl border transition-all ${
                      uploadQuotationType === 'purchase'
                        ? 'border-amber-500 bg-amber-500/10 shadow-lg'
                        : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        uploadQuotationType === 'purchase' ? 'bg-amber-500/20' : 'bg-slate-800'
                      }`}>
                        <ArrowRight className="w-4 h-4 rotate-180 text-amber-400" />
                      </div>
                      <div className="text-left">
                        <div className="text-xs font-bold text-white">Purchase Estimate</div>
                        <div className="text-[9px] text-slate-500">Vendor / OEM Price list</div>
                      </div>
                    </div>
                  </button>

                  <button
                    onClick={() => setUploadQuotationType('sales')}
                    className={`relative p-4 rounded-xl border transition-all ${
                      uploadQuotationType === 'sales'
                        ? 'border-blue-500 bg-blue-500/10 shadow-lg'
                        : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        uploadQuotationType === 'sales' ? 'bg-blue-500/20' : 'bg-slate-800'
                      }`}>
                        <ArrowRight className="w-4 h-4 text-blue-400" />
                      </div>
                      <div className="text-left">
                        <div className="text-xs font-bold text-white">Sales proposal</div>
                        <div className="text-[9px] text-slate-500">Client spec list / Tender BOQ</div>
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Upload Drop Zone */}
              <div className="relative border-2 border-dashed border-slate-850 hover:border-blue-500/40 hover:bg-blue-600/5 rounded-2xl p-10 text-center cursor-pointer transition">
                <input
                  type="file"
                  onChange={handleOcrFileSelect}
                  accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.csv"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  disabled={isOcrLoading}
                />
                <div className="flex flex-col items-center gap-3">
                  {isOcrLoading ? (
                    <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />
                  ) : (
                    <Upload className="w-10 h-10 text-slate-500" />
                  )}
                  <div>
                    <span className="text-xs font-bold text-slate-200 block">Drag & Drop file to start extraction</span>
                    <span className="text-[10px] text-slate-500 font-mono mt-1 block">Supports PDF, PNG, JPG, XLSX formats</span>
                  </div>
                </div>
              </div>

              {ocrMessage && (
                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-300 text-[10px] flex items-center gap-2 font-medium">
                  <CheckCircle className="w-4 h-4 text-blue-400 shrink-0" />
                  {ocrMessage}
                </div>
              )}
              {ocrError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-300 text-[10px] flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  {ocrError}
                </div>
              )}
            </div>
          </div>

          {/* Relationship Linkage Suggestion Resolver */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase font-extrabold tracking-widest text-slate-400 flex items-center gap-1.5">
              <Link className="w-4 h-4 text-amber-500" />
              Unlinked OEM Quotes
            </h3>
            
            {loadingSuggestions ? (
              <div className="bg-slate-900/10 border border-slate-850 p-6 rounded-2xl text-center text-xs text-slate-500 italic">
                Scanning relationship suggestions...
              </div>
            ) : unlinkedPqs.length === 0 ? (
              <div className="bg-slate-900/10 border border-slate-850 p-6 rounded-2xl text-center text-xs text-slate-500 italic">
                All uploaded vendor quotes are linked.
              </div>
            ) : (
              <div className="space-y-3">
                {unlinkedPqs.map((pq) => (
                  <div key={pq.id} className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl space-y-3 shadow-lg hover:border-slate-800 transition">
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="font-mono font-bold text-amber-500 text-xs">{pq.quotation_number}</span>
                        <span className="text-[8px] bg-amber-500/15 text-amber-400 border border-amber-500/20 px-1 py-0.5 rounded uppercase font-semibold">
                          Unlinked
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white mt-1 truncate">{pq.quot_name || pq.subject}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">Supplier: {pq.customer_name}</div>
                      <div className="text-[9px] text-slate-500 font-mono mt-2 pt-2 border-t border-slate-850/60 flex justify-between">
                        <span>{new Date(pq.date).toLocaleDateString()}</span>
                        <span className="text-white font-bold">₹{pq.grand_total.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => handleStartLinking(pq)}
                      className="w-full py-1.5 bg-blue-600/15 hover:bg-blue-600 text-blue-400 hover:text-white rounded-lg text-[9px] font-bold uppercase tracking-wider transition border border-blue-500/20"
                    >
                      Resolve Matches & Link
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* PIPELINE VIEW 2: EXCEL COLUMN MAPPING */}
      {excelMapping && !extractionReview && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex justify-between items-center border-b border-slate-850 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-600/10 border border-blue-500/20 rounded-xl text-blue-400">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white font-outfit">Worksheet Column Mapper</h2>
                <p className="text-slate-400 text-xs mt-0.5">Define columns from your file so the catalog engine can parse products correctly.</p>
              </div>
            </div>
            <button
              onClick={clearReviewState}
              className="text-xs text-slate-500 hover:text-white font-semibold"
            >
              Cancel Import
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-slate-550">Active Worksheet</label>
                <select
                  value={selectedSheet}
                  onChange={(e) => setSelectedSheet(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-xs text-white outline-none focus:border-blue-500"
                >
                  {excelMapping.sheets.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="p-4 bg-slate-950/65 border border-slate-850 rounded-2xl space-y-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Mapping Configuration</span>
                
                {[
                  { key: 'product_name', label: 'Product Name / Details', req: true },
                  { key: 'qty', label: 'Quantity Column', req: true },
                  { key: 'unit_rate', label: 'Unit rate / Price', req: true },
                  { key: 'gst_percentage', label: 'GST Percentage', req: false },
                  { key: 'hsn_sac', label: 'HSN / SAC Code', req: false }
                ].map(field => (
                  <div key={field.key} className="space-y-1">
                    <div className="flex justify-between">
                      <label className="text-[10px] font-bold text-slate-400">{field.label}</label>
                      {field.req && <span className="text-[8px] text-red-400 uppercase font-bold">Required</span>}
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
                disabled={isMappingLoading || !columnMapping.product_name || !columnMapping.qty || !columnMapping.unit_rate}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/30 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition active:scale-95 shadow-glow"
              >
                {isMappingLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Parsing Worksheet rows...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Extract Catalog items
                  </>
                )}
              </button>
            </div>

            {/* Excel Row preview */}
            <div className="lg:col-span-2 flex flex-col h-[400px] bg-slate-950 border border-slate-850 rounded-2xl overflow-hidden">
              <div className="px-4 py-2 bg-slate-900/50 border-b border-slate-900 flex justify-between items-center text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0">
                <span>Row Preview (First 20)</span>
              </div>
              <div className="flex-1 overflow-auto">
                <table className="w-full text-left border-collapse text-[10px]">
                  <thead>
                    <tr className="border-b border-slate-850 text-slate-500">
                      <th className="p-2 text-center font-mono">Row</th>
                      {excelMapping.headers.map((h, idx) => (
                        <th key={idx} className="p-2 font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 text-slate-300 font-mono">
                    {excelMapping.raw_rows.slice(1, 20).map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-900/30">
                        <td className="p-2 text-center text-slate-500">{idx + 2}</td>
                        {row.map((cell, cidx) => (
                          <td key={cidx} className="p-2 truncate max-w-44">{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PIPELINE VIEW 3: EXTRACTION REVIEW GRID WITH DROPDOWN RESOLVER */}
      {extractionReview && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-850 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-indigo-600/10 border border-indigo-500/20 rounded-xl text-indigo-400">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white font-outfit">AI Verification Review</h2>
                <p className="text-slate-400 text-xs mt-0.5">
                  Confirm matched items and mapping weights. Set manual overrides where necessary.
                </p>
              </div>
            </div>

            <div className="flex gap-2 shrink-0">
              <button
                onClick={clearReviewState}
                className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white text-xs px-4 py-2 rounded-xl transition"
              >
                Cancel Import
              </button>
              <button
                onClick={approveExtractionReview}
                className="bg-emerald-650 hover:bg-emerald-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition shadow-glow"
              >
                Approve & Save Workspace
              </button>
            </div>
          </div>

          {/* Client Metadata verification cards */}
          <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl space-y-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Party Billing Metadata</span>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="flex items-center gap-2 bg-slate-900 border border-slate-850 px-3 py-2 rounded-xl">
                <User className="w-4 h-4 text-blue-400 shrink-0" />
                <input
                  type="text"
                  value={extractionReview.customer.name}
                  onChange={(e) => {
                    setExtractionReview({
                      ...extractionReview,
                      customer: { ...extractionReview.customer, name: e.target.value }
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
                  value={extractionReview.customer.address}
                  onChange={(e) => {
                    setExtractionReview({
                      ...extractionReview,
                      customer: { ...extractionReview.customer, address: e.target.value }
                    });
                  }}
                  placeholder="Client Billing Address"
                  className="bg-transparent text-xs text-white outline-none w-full"
                />
              </div>

              <div className="flex items-center gap-2 bg-slate-900 border border-slate-850 px-3 py-2 rounded-xl">
                <Database className="w-4 h-4 text-blue-400 shrink-0" />
                <input
                  type="text"
                  value={extractionReview.customer.gstin}
                  onChange={(e) => {
                    setExtractionReview({
                      ...extractionReview,
                      customer: { ...extractionReview.customer, gstin: e.target.value }
                    });
                  }}
                  placeholder="Client GSTIN"
                  className="bg-transparent text-xs text-white outline-none w-full font-mono uppercase"
                />
              </div>
            </div>
          </div>

          {/* Table list */}
          <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
            <div className="overflow-x-auto max-h-[400px]">
              <table className="w-full text-left border-collapse text-xs select-none">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/50 text-slate-500 font-semibold">
                    <th className="p-3 text-center">Ignore</th>
                    <th className="p-3">Confidence</th>
                    <th className="p-3">Extracted Name</th>
                    <th className="p-3">Catalog Match Resolver</th>
                    <th className="p-3 text-center">Qty</th>
                    <th className="p-3 text-right">Rate (₹)</th>
                    <th className="p-3 text-center">GST %</th>
                    <th className="p-3 text-center">HSN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850">
                  {extractionReview.items.map((item, idx) => {
                    let confColor = 'bg-red-500/10 text-red-400 border-red-500/20';
                    if (item.confidence >= 85) confColor = 'bg-emerald-500/10 text-emerald-450 border-emerald-500/20';
                    else if (item.confidence >= 65) confColor = 'bg-amber-500/10 text-amber-400 border-amber-500/20';

                    return (
                      <tr key={idx} className={`hover:bg-slate-900/30 group transition ${item.ignored ? 'opacity-40' : ''}`}>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={item.ignored}
                            onChange={(e) => updateExtractionReviewItem(idx, "ignored", e.target.checked)}
                            className="rounded border-slate-800 text-blue-600 bg-slate-950 focus:ring-blue-500"
                          />
                        </td>

                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${confColor}`}>
                            {item.confidence}%
                          </span>
                        </td>

                        <td className="p-3 text-slate-300 font-mono truncate max-w-44" title={item.raw_name}>
                          {item.raw_name}
                        </td>

                        {/* PRODUCT MATCH RESOLVER DROPDOWN */}
                        <td className="p-3">
                          <select
                            value={item.matched_product_id || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (!val) {
                                handleClearProductMatch(idx);
                              } else {
                                const prod = products.find(p => p.id === Number(val));
                                if (prod) handleSelectProductMatch(idx, prod);
                              }
                            }}
                            className="w-full max-w-xs bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-semibold cursor-pointer"
                          >
                            <option value="">— Unmapped / Custom Row —</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.brand ? `[${p.brand}] ` : ''}{p.name} (₹{p.price})
                              </option>
                            ))}
                          </select>
                          {!item.matched_product_id && (
                            <input
                              type="text"
                              value={item.matched_name || ''}
                              onChange={(e) => updateExtractionReviewItem(idx, "matched_name", e.target.value)}
                              placeholder="Type custom product name..."
                              className="w-full bg-slate-950 border border-slate-850 px-2 py-1 rounded text-white text-xs mt-1 outline-none focus:border-blue-500 font-medium"
                            />
                          )}
                        </td>

                        <td className="p-3 text-center">
                          <input
                            type="number"
                            value={item.qty}
                            onChange={(e) => updateExtractionReviewItem(idx, "qty", Number(e.target.value))}
                            className="w-12 bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded text-center text-white"
                          />
                        </td>

                        <td className="p-3 text-right">
                          <input
                            type="number"
                            value={item.unit_rate}
                            onChange={(e) => updateExtractionReviewItem(idx, "unit_rate", Number(e.target.value))}
                            className="w-20 bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded text-right font-mono text-white"
                          />
                        </td>

                        <td className="p-3 text-center">
                          <input
                            type="number"
                            value={item.gst_percentage}
                            onChange={(e) => updateExtractionReviewItem(idx, "gst_percentage", Number(e.target.value))}
                            className="w-12 bg-slate-900 border border-slate-850 px-1.5 py-0.5 rounded text-center text-white"
                          />
                        </td>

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
        </div>
      )}

      {/* RESOLUTION OVERLAY FOR OEM LINKING DIALOG */}
      {linkingPq && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh] text-slate-200">
            <div className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex justify-between items-center shrink-0">
              <div>
                <h3 className="font-bold text-sm text-white font-outfit">Match Resolver: Link OEM Quote to Client SQ</h3>
                <p className="text-[10px] text-slate-500 mt-0.5">PQ No: {linkingPq.quotation_number} (Rs. {linkingPq.grand_total.toLocaleString('en-IN')})</p>
              </div>
              <button
                onClick={() => {
                  setLinkingPq(null);
                  setSelectedTargetSqId(null);
                  setTargetSqDetails(null);
                }}
                className="p-1 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Select Target Sales Quotation</label>
                <select
                  value={selectedTargetSqId || ''}
                  onChange={(e) => handleSelectTargetSq(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white outline-none focus:border-blue-500 transition"
                >
                  <option value="" disabled>-- Select SQ --</option>
                  {targetSqs.map(sq => (
                    <option key={sq.id} value={sq.id}>
                      {sq.quotation_number} - {sq.customer_name} (Rs. {sq.grand_total.toLocaleString('en-IN')})
                    </option>
                  ))}
                </select>
              </div>

              {loadingSqDetails && (
                <div className="text-center py-6 text-xs text-blue-400 animate-pulse font-semibold">
                  Analyzing target quotation line items...
                </div>
              )}

              {!loadingSqDetails && targetSqDetails && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="border-t border-slate-850 pt-4 flex items-center justify-between">
                    <h4 className="text-xs uppercase font-extrabold tracking-wider text-slate-350">Link Line Items</h4>
                    {linkingStatus && (
                      <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded font-bold font-mono">
                        {linkingStatus}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Left Column: Vendor items */}
                    <div className="border border-slate-850 rounded-xl p-4 bg-slate-950/20 space-y-3">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 pb-1 border-b border-slate-850/60">
                        Vendor Items (PQ: {linkingPq.quotation_number})
                      </div>
                      <div className="space-y-2">
                        {linkingPq.blocks_json?.find((b: any) => b.type === 'table')?.content?.items?.map((item: any, idx: number) => (
                          <div key={idx} className="p-2.5 bg-slate-950 border border-slate-855 rounded-lg text-xs space-y-1">
                            <div className="font-bold text-white truncate">{item.product_name}</div>
                            <div className="text-[9px] text-slate-500 font-mono">
                              Qty: {item.qty} &bull; Cost Rate: Rs. {item.unit_rate}
                            </div>
                            <div className="text-[9px] text-slate-650 font-mono italic">
                              DB Item ID: {item.id || 'N/A'}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Right Column: Client items */}
                    <div className="border border-slate-850 rounded-xl p-4 bg-slate-950/20 space-y-3">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 pb-1 border-b border-slate-850/60">
                        Client Items (SQ: {targetSqDetails.quotation_number})
                      </div>
                      <div className="space-y-2">
                        {targetSqDetails.blocks_json?.find((b: any) => b.type === 'table')?.content?.items?.map((sqItem: any, idx: number) => {
                          const matchedPqItem = linkingPq.blocks_json?.find((b: any) => b.type === 'table')?.content?.items?.[0]; // simple match
                          
                          return (
                            <div key={idx} className="p-2.5 bg-slate-950 border border-slate-855 rounded-lg text-xs space-y-2">
                              <div>
                                <div className="font-bold text-white truncate">{sqItem.product_name}</div>
                                <div className="text-[9px] text-slate-500 font-mono">
                                  Qty: {sqItem.qty} &bull; Sales Rate: Rs. {sqItem.unit_rate}
                                </div>
                              </div>
                              
                              {matchedPqItem && (
                                <div className="border-t border-slate-900 pt-2 flex flex-col gap-1.5">
                                  <div className="flex justify-between items-center bg-slate-900/60 px-2 py-1 rounded text-[9px] text-slate-400">
                                    <span>Match: {matchedPqItem.product_name}</span>
                                    <span className="font-mono text-emerald-450">Diff: +Rs. {sqItem.unit_rate - matchedPqItem.unit_rate}</span>
                                  </div>
                                  <button
                                    onClick={() => handleConfirmItemLink(matchedPqItem.id, sqItem.id)}
                                    disabled={!matchedPqItem.id || !sqItem.id}
                                    className="py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[8px] font-bold uppercase tracking-wider transition disabled:bg-slate-850 disabled:text-slate-500 active:scale-95"
                                  >
                                    Confirm Link
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-slate-950 border-t border-slate-800 px-6 py-4 flex justify-end gap-3 shrink-0">
              <button
                onClick={() => {
                  setLinkingPq(null);
                  setSelectedTargetSqId(null);
                  setTargetSqDetails(null);
                }}
                className="px-4 py-2 border border-slate-850 hover:border-slate-800 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
export default AiWorkspace;
