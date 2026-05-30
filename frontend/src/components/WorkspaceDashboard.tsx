import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/store';
import type { DocumentBlock } from '../store/store';
import { api } from '../services/api';
import { 
  FileSpreadsheet, Upload, Search, PlusCircle, CheckCircle, FileText, 
  RefreshCw, Layers, Database, ArrowRight, Loader2, Users, AlertCircle, Copy
} from 'lucide-react';

export const WorkspaceDashboard: React.FC = () => {
  const activeQuotation = useAppStore(state => state.activeQuotation);
  const setActiveQuotation = useAppStore(state => state.setActiveQuotation);
  const updateQuotationMetadata = useAppStore(state => state.updateQuotationMetadata);
  const history = useAppStore(state => state.history);
  const setHistory = useAppStore(state => state.setHistory);
  const products = useAppStore(state => state.products);
  const setProducts = useAppStore(state => state.setProducts);
  const setSuggestions = useAppStore(state => state.setSuggestions);
  const setExtractionReview = useAppStore(state => state.setExtractionReview);
  const setExcelMapping = useAppStore(state => state.setExcelMapping);

  const [activeTab, setActiveTab] = useState<'quotations' | 'products' | 'clients'>('quotations');
  const [searchQuery, setSearchQuery] = useState('');
  
  // OCR File state
  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const [ocrMessage, setOcrMessage] = useState('');
  const [ocrError, setOcrError] = useState('');

  // Catalog Excel Import state
  const [isImporting, setIsImporting] = useState(false);
  const [importMessage, setImportMessage] = useState('');

  // Search & List filters
  const [listSearch, setListSearch] = useState('');

  const loadData = async () => {
    try {
      const qDocs = await api.getQuotations(listSearch);
      setHistory(qDocs);
      
      const prods = await api.getProducts();
      setProducts(prods);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [listSearch]);

  // Handle OCR Document Drag & Drop / Selection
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
      
      // Scaffold a new quotation revision
      setActiveQuotation({
        id: null,
        quotation_number: `TI/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
        customer_name: response.customer?.name || "Extracted Customer",
        customer_address: response.customer?.address || "",
        customer_gstin: response.customer?.gstin || "",
        date: new Date().toISOString().split('T')[0],
        subject: `Proposal generated from ${file.name}`,
        blocks: [
          { id: 'b-head', type: 'header', content: { company: 'TRANSOFT INFOTECH', logo: true } },
          { id: 'b-cust', type: 'customer', content: { name: response.customer?.name || 'Extracted Customer', address: response.customer?.address || '', gstin: response.customer?.gstin || '' } },
          { id: 'b-tbl', type: 'table', content: { items: [] } },
          { id: 'b-trms', type: 'terms', content: { title: 'Terms & Conditions', body: '1. Warranty: 1 year standard warranty.\n2. Payment: 50% advance, balance against delivery.' } },
          { id: 'b-sig', type: 'signature', content: { signer_name: 'Authorized Signee' } }
        ],
        status: 'draft',
        version: 1
      });

    } catch (err: any) {
      setOcrError(err.message || "Failed to parse document details.");
    } finally {
      setIsOcrLoading(false);
    }
  };

  // Handle Excel Import Selection
  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    setIsImporting(true);
    setImportMessage("Parsing product catalog...");
    
    try {
      const res = await api.importProductsExcel(file);
      setImportMessage(res.message);
      
      // Reload products catalog
      const prods = await api.getProducts();
      setProducts(prods);
    } catch (err: any) {
      setImportMessage(`Import Error: ${err.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleCreateNew = () => {
    setActiveQuotation({
      id: null,
      quotation_number: `TI/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
      customer_name: 'New Customer',
      customer_id: null,
      customer_address: '',
      customer_gstin: '',
      date: new Date().toISOString().split('T')[0],
      subject: '',
      discount_amount: 0,
      discount_type: 'absolute',
      tax_type: 'CGST_SGST',
      tcs_percentage: 0,
      freight_charges: 0,
      blocks: [
        { id: 'b-head', type: 'header', content: { company: 'TRANSOFT INFOTECH', logo: true } },
        { id: 'b-cust', type: 'customer', content: { name: 'New Customer', address: '', gstin: '', phone: '', email: '' } },
        { id: 'b-tbl', type: 'table', content: { items: [] } },
        { id: 'b-trms', type: 'terms', content: { title: 'Terms & Conditions', body: '1. Warranty: 1 year standard warranty.\n2. Payment: 50% advance, balance against delivery.' } },
        { id: 'b-sig', type: 'signature', content: { signer_name: 'Authorized Signee' } }
      ],
      status: 'draft',
      version: 1
    });
    setOcrMessage('');
    setOcrError('');
    setSuggestions([]);
  };

  const handleLoadSavedDoc = async (id: number) => {
    try {
      const doc = await api.getQuotation(id);
      setActiveQuotation({
        id: doc.id,
        quotation_number: doc.quotation_number,
        customer_name: doc.customer_name,
        customer_id: doc.customer_id,
        customer_address: doc.customer_address,
        customer_gstin: doc.customer_gstin,
        date: doc.date,
        subject: doc.subject,
        discount_amount: doc.discount_amount,
        discount_type: doc.discount_type as any,
        tax_type: doc.tax_type as any,
        tcs_percentage: doc.tcs_percentage,
        freight_charges: doc.freight_charges,
        blocks: doc.blocks_json,
        status: doc.status as any,
        version: doc.version
      });
      
      // Load suggestions from Graph engine
      const suggestionsResponse = await api.resolveDependencies(doc.blocks_json);
      setSuggestions(suggestionsResponse);
      setOcrMessage("Workspace loaded successfully.");
      setOcrError('');
    } catch (err: any) {
      alert("Error loading workspace: " + err.message);
    }
  };

  const handleDuplicateDoc = async (id: number, currentNumber: string) => {
    const newNum = prompt("Enter new Quotation Number:", `${currentNumber}-REV`);
    if (!newNum) return;
    
    try {
      const dup = await api.duplicateQuotation(id, newNum);
      setActiveQuotation({
        id: dup.id,
        quotation_number: dup.quotation_number,
        customer_name: dup.customer_name,
        customer_id: dup.customer_id,
        customer_address: dup.customer_address,
        customer_gstin: dup.customer_gstin,
        date: dup.date,
        subject: dup.subject,
        discount_amount: dup.discount_amount,
        discount_type: dup.discount_type as any,
        tax_type: dup.tax_type as any,
        tcs_percentage: dup.tcs_percentage,
        freight_charges: dup.freight_charges,
        blocks: dup.blocks_json,
        status: dup.status as any,
        version: dup.version
      });
      loadData();
      alert("Quotation duplicated successfully!");
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSaveWorkspace = async () => {
    if (!activeQuotation) return;
    
    const payload = {
      quotation_number: activeQuotation.quotation_number,
      customer_name: activeQuotation.customer_name,
      customer_id: activeQuotation.customer_id,
      customer_address: activeQuotation.customer_address,
      customer_gstin: activeQuotation.customer_gstin,
      date: activeQuotation.date,
      subject: activeQuotation.subject,
      discount_amount: activeQuotation.discount_amount,
      discount_type: activeQuotation.discount_type,
      tax_type: activeQuotation.tax_type,
      tcs_percentage: activeQuotation.tcs_percentage,
      freight_charges: activeQuotation.freight_charges,
      status: activeQuotation.status,
      blocks_json: activeQuotation.blocks,
      version: activeQuotation.version
    };

    try {
      if (activeQuotation.id) {
        await api.updateQuotation(activeQuotation.id, payload);
      } else {
        const res = await api.createQuotation(payload);
        setActiveQuotation({ id: res.id });
      }
      loadData();
      alert("Workspace saved to Database!");
    } catch (err: any) {
      alert("Save failed: " + err.message);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Dynamic Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 text-blue-500/10 -z-10">
          <Layers className="w-40 h-40 animate-pulse" />
        </div>
        
        <h1 className="text-xl font-bold font-outfit text-white">AI Document Workspace</h1>
        <p className="text-slate-400 text-xs mt-1">TRANSOFT INFOTECH quotations, proposals, and catalog controller.</p>
        
        <div className="flex gap-3 mt-6">
          <button
            onClick={handleCreateNew}
            className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 shadow-sm active:scale-[0.98]"
          >
            <PlusCircle className="w-4 h-4" />
            New Blank Quotation
          </button>
          
          {activeQuotation && (
            <button
              onClick={handleSaveWorkspace}
              className="bg-slate-800 border border-slate-700 hover:border-slate-600 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 active:scale-[0.98]"
            >
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              Save Active Workspace
            </button>
          )}
        </div>
      </div>

      {/* Main split: File uploader and Search Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Document OCR upload card */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-6 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold font-outfit text-white">Advanced AI Extraction</h3>
            <p className="text-xs text-slate-400">Upload vendor BOQs, old quotations, or specs sheets. The parser extracts metadata and matches standard products.</p>
          </div>
          
          {/* Uploader Box */}
          <div className="relative border-2 border-dashed border-slate-800 hover:border-blue-500/50 hover:bg-blue-500/5 rounded-2xl p-6 text-center transition cursor-pointer">
            <input
              type="file"
              onChange={handleOcrFileSelect}
              accept=".pdf,.png,.jpg,.jpeg,.xlsx,.xls,.csv"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={isOcrLoading}
            />
            
            <div className="flex flex-col items-center gap-2">
              {isOcrLoading ? (
                <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
              ) : (
                <Upload className="w-8 h-8 text-slate-500 group-hover:text-blue-400 transition" />
              )}
              <span className="text-xs font-semibold text-slate-300">Drag & Drop Document</span>
              <span className="text-[10px] text-slate-500">PDF, Image, Excel, CSV</span>
            </div>
          </div>

          {ocrMessage && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-300 text-[10px] flex items-center gap-2 font-medium">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-400" />
              {ocrMessage}
            </div>
          )}

          {ocrError && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-300 text-[10px] flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              {ocrError}
            </div>
          )}
        </div>

        {/* Catalog import card */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-6 flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold font-outfit text-white">Catalog Spreadsheet Importer</h3>
            <p className="text-xs text-slate-400">Load or update standard products, HSN, rates, and category rules using standard Excel / CSV templates.</p>
          </div>
          
          {/* Excel Uploader Box */}
          <div className="relative border-2 border-dashed border-slate-800 hover:border-blue-500/50 hover:bg-blue-500/5 rounded-2xl p-6 text-center transition cursor-pointer">
            <input
              type="file"
              onChange={handleExcelImport}
              accept=".xlsx,.xls,.csv"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={isImporting}
            />
            
            <div className="flex flex-col items-center gap-2">
              {isImporting ? (
                <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-8 h-8 text-slate-500 group-hover:text-blue-400 transition" />
              )}
              <span className="text-xs font-semibold text-slate-300">Upload Product Master</span>
              <span className="text-[10px] text-slate-500">Excel (.xlsx) or CSV</span>
            </div>
          </div>

          {importMessage && (
            <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-300 text-[10px] flex items-center gap-2 font-medium leading-relaxed">
              <InfoCirclePlaceholder />
              {importMessage}
            </div>
          )}
        </div>

        {/* Document Stats Info Card */}
        <div className="bg-gradient-to-br from-blue-900/10 to-indigo-900/10 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold font-outfit text-white">Active Quotation Context</h3>
            {activeQuotation ? (
              <div className="mt-4 space-y-2">
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-xs text-slate-500 font-medium">Document ID:</span>
                  <span className="text-xs font-mono text-white font-semibold">{activeQuotation.quotation_number}</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-xs text-slate-500 font-medium">Customer:</span>
                  <span className="text-xs text-white font-semibold truncate max-w-40">{activeQuotation.customer_name}</span>
                </div>
                <div className="flex justify-between border-b border-slate-800 pb-1.5">
                  <span className="text-xs text-slate-500 font-medium">Grand Total:</span>
                  <span className="text-xs text-blue-400 font-mono font-bold">₹{activeQuotation.grand_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-xs text-slate-500 font-medium">Status:</span>
                  <span className="text-xs font-bold text-emerald-400 uppercase tracking-wide">{activeQuotation.status}</span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic mt-6">No workspace loaded. Add or upload a file.</div>
            )}
          </div>
          
          {activeQuotation && (
            <div className="pt-4 border-t border-slate-800 flex gap-2">
              <button
                onClick={() => updateQuotationMetadata({ status: activeQuotation.status === 'draft' ? 'finalized' : 'draft' })}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 px-3 py-2 rounded-xl text-[10px] uppercase font-bold tracking-wider transition w-full"
              >
                Mark {activeQuotation.status === 'draft' ? 'Finalized' : 'Draft'}
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Directory Viewer / Tabs */}
      <div className="bg-slate-900/30 border border-slate-800 rounded-2xl">
        <div className="border-b border-slate-800 px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          
          {/* Tab buttons */}
          <div className="flex bg-slate-950 p-1.5 rounded-xl border border-slate-800/80">
            <button
              onClick={() => setActiveTab('quotations')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition ${
                activeTab === 'quotations' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5 inline mr-1.5" />
              Saved Quotations Revisions
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition ${
                activeTab === 'products' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Database className="w-3.5 h-3.5 inline mr-1.5" />
              Master Product Database
            </button>
          </div>

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={listSearch}
              onChange={(e) => setListSearch(e.target.value)}
              placeholder={`Search ${activeTab}...`}
              className="bg-slate-950 border border-slate-800 pl-9 pr-4 py-2 rounded-xl text-xs text-white placeholder-slate-600 outline-none focus:border-blue-500 w-full md:w-64 transition"
            />
          </div>
        </div>

        {/* Tab contents */}
        <div className="p-6">
          {activeTab === 'quotations' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 font-semibold">
                    <th className="pb-3 pr-4">Quotation Number</th>
                    <th className="pb-3 pr-4">Customer</th>
                    <th className="pb-3 pr-4">Subject</th>
                    <th className="pb-3 pr-4 text-right">Grand Total (₹)</th>
                    <th className="pb-3 pr-4 text-center">Version</th>
                    <th className="pb-3 pr-4 text-center">Status</th>
                    <th className="pb-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {history.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-900/20 group transition-colors">
                      <td className="py-3.5 pr-4 font-mono font-semibold text-white">{doc.quotation_number}</td>
                      <td className="py-3.5 pr-4 font-semibold text-slate-200">{doc.customer_name}</td>
                      <td className="py-3.5 pr-4 text-slate-400 truncate max-w-56">{doc.subject || '—'}</td>
                      <td className="py-3.5 pr-4 text-right font-mono font-bold text-blue-400">
                        {doc.grand_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 pr-4 text-center text-slate-400">v{doc.version}</td>
                      <td className="py-3.5 pr-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide uppercase ${
                          doc.status === 'finalized' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {doc.status}
                        </span>
                      </td>
                      <td className="py-3.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => handleLoadSavedDoc(doc.id)}
                            className="bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/25 px-2 py-1 rounded transition font-medium"
                          >
                            Load
                          </button>
                          <button
                            onClick={() => handleDuplicateDoc(doc.id, doc.quotation_number)}
                            className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition"
                            title="Duplicate Revision"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {history.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-500 italic">No quotation history records found. Create one.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-500 font-semibold">
                    <th className="pb-3 pr-4">Product Name</th>
                    <th className="pb-3 pr-4">Brand</th>
                    <th className="pb-3 pr-4">HSN</th>
                    <th className="pb-3 pr-4 text-right">Standard Rate (₹)</th>
                    <th className="pb-3 pr-4 text-center">GST Rate</th>
                    <th className="pb-3 pr-4 text-center">Category</th>
                    <th className="pb-3 text-center">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {products.map((prod) => (
                    <tr key={prod.id} className="hover:bg-slate-900/20 transition-colors">
                      <td className="py-3.5 pr-4 font-semibold text-white">
                        {prod.name}
                        <div className="text-[10px] text-slate-500 font-normal mt-0.5">{prod.description_template}</div>
                      </td>
                      <td className="py-3.5 pr-4 text-slate-300">{prod.brand || 'General'}</td>
                      <td className="py-3.5 pr-4 font-mono text-slate-400">{prod.hsn || '8471'}</td>
                      <td className="py-3.5 pr-4 text-right font-mono font-semibold text-white">
                        {prod.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 pr-4 text-center text-slate-400">{prod.gst}%</td>
                      <td className="py-3.5 pr-4 text-center">
                        <span className="bg-slate-950 border border-slate-800 text-slate-400 px-2 py-0.5 rounded text-[10px]">
                          {prod.category}
                        </span>
                      </td>
                      <td className="py-3.5 text-center font-mono text-slate-400">{prod.stock}</td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-slate-500 italic">No products registered in the database catalog. Upload template.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

const InfoCirclePlaceholder = () => (
  <svg className="w-4 h-4 text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
