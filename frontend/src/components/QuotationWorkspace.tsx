import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/store';
import { api } from '../services/api';
import { 
  X, Edit3, Download, Eye, Layers, FileText, Calendar, 
  Users, Database, Link, ArrowRight, ArrowLeft, ArrowDown, ChevronRight, Activity
} from 'lucide-react';

interface QuotationWorkspaceProps {
  onNavigateToEditor: () => void;
}

export const QuotationWorkspace: React.FC<QuotationWorkspaceProps> = ({ onNavigateToEditor }) => {
  const quotation = useAppStore(state => state.selectedQuotationProfile);
  const setSelectedQuotationProfile = useAppStore(state => state.setSelectedQuotationProfile);
  const setActiveQuotation = useAppStore(state => state.setActiveQuotation);
  const setLoading = useAppStore(state => state.setLoading);

  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'links' | 'files' | 'timeline' | 'compare' | 'match-products'>('overview');
  const [relationships, setRelationships] = useState<any[]>([]);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [comparisonTargetId, setComparisonTargetId] = useState<number | null>(null);
  const [comparisonTargetData, setComparisonTargetData] = useState<any | null>(null);
  const [loadingComparison, setLoadingComparison] = useState(false);
  const [previewFile, setPreviewFile] = useState<any | null>(null);

  // New manual linking and product matching states
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [availableQuotes, setAvailableQuotes] = useState<any[]>([]);
  const [searchQuoteQuery, setSearchQuoteQuery] = useState('');
  const [loadingAvailableQuotes, setLoadingAvailableQuotes] = useState(false);
  const [matchingTargetId, setMatchingTargetId] = useState<number | null>(null);
  const [matchingTargetData, setMatchingTargetData] = useState<any | null>(null);
  const [loadingMatchingTarget, setLoadingMatchingTarget] = useState(false);

  useEffect(() => {
    if (quotation) {
      loadDetails();
      // Set active tab to overview initially
      setActiveTab('overview');
      setPreviewFile(null);
      setMatchingTargetId(null);
      setMatchingTargetData(null);
    }
  }, [quotation?.id]);

  const loadDetails = async () => {
    if (!quotation?.id) return;
    try {
      // Fetch relationships & timeline
      const rels = await api.getQuotationRelationships(quotation.id);
      setRelationships(rels || []);

      const events = await api.getQuotationTimeline(quotation.id);
      setTimeline(events || []);

      // If comparison target is available, auto-set first linked quotation ID
      const linked = rels.filter((r: any) => r.status === 'linked');
      if (linked.length > 0) {
        const firstTarget = quotation.quotation_type === 'purchase' ? linked[0].sales_qoid : linked[0].purchase_qoid;
        setComparisonTargetId(firstTarget);
      } else {
        setComparisonTargetId(null);
        setComparisonTargetData(null);
      }
    } catch (err) {
      console.error("Failed to load quotation details:", err);
    }
  };

  useEffect(() => {
    if (comparisonTargetId) {
      loadComparisonTarget();
    } else {
      setComparisonTargetData(null);
    }
  }, [comparisonTargetId]);

  const loadComparisonTarget = async () => {
    if (!comparisonTargetId) return;
    try {
      setLoadingComparison(true);
      const targetDoc = await api.getQuotation(comparisonTargetId);
      setComparisonTargetData(targetDoc);
    } catch (err) {
      console.error("Failed to load comparison document:", err);
    } finally {
      setLoadingComparison(false);
    }
  };

  const openLinkModal = async () => {
    setShowLinkModal(true);
    setSearchQuoteQuery('');
    try {
      setLoadingAvailableQuotes(true);
      const quotes = await api.getQuotations();
      // Filter out current quote and only keep opposite type quotes
      const filtered = quotes.filter((q: any) => 
        q.id !== quotation.id && 
        q.quotation_type !== quotation.quotation_type
      );
      setAvailableQuotes(filtered);
    } catch (err) {
      console.error("Failed to load quotations for linking:", err);
    } finally {
      setLoadingAvailableQuotes(false);
    }
  };

  const handleCreateQuoteLink = async (targetQoid: number) => {
    try {
      setLoading(true);
      const purchaseQoid = quotation.quotation_type === 'purchase' ? quotation.id : targetQoid;
      const salesQoid = quotation.quotation_type === 'purchase' ? targetQoid : quotation.id;
      await api.createQuotationLink(purchaseQoid, salesQoid);
      setShowLinkModal(false);
      await loadDetails();
      alert("Quotations linked successfully!");
    } catch (err: any) {
      alert("Failed to link quotations: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUnlinkQuote = async (relationshipId: number) => {
    if (!confirm("Are you sure you want to unlink this quotation? This will also remove any product-level links between these two quotations.")) return;
    try {
      setLoading(true);
      await api.deleteQuotationRelationship(relationshipId);
      // Reset matching states if unlinked
      setMatchingTargetId(null);
      setMatchingTargetData(null);
      await loadDetails();
      alert("Quotation unlinked successfully.");
    } catch (err: any) {
      alert("Failed to unlink quotation: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenProductMatching = async (targetQoid: number) => {
    setMatchingTargetId(targetQoid);
    setActiveTab('match-products');
    try {
      setLoadingMatchingTarget(true);
      const targetDoc = await api.getQuotation(targetQoid);
      setMatchingTargetData(targetDoc);
    } catch (err) {
      console.error("Failed to load target quotation for product matching:", err);
    } finally {
      setLoadingMatchingTarget(false);
    }
  };

  const handleCompareQuote = (opposingQoid: number) => {
    setComparisonTargetId(opposingQoid);
    setActiveTab('compare');
  };

  if (!quotation) return null;

  const isPurchase = quotation.quotation_type === 'purchase';

  // Calculations
  const tableBlock = quotation.blocks_json?.find((b: any) => b.type === 'table');
  const items = tableBlock?.content?.items || [];
  
  const activeLinks = relationships.filter((r: any) => r.status === 'linked');
  const files = quotation.uploaded_files || [];

  // Get unique quotation-level relationships
  const quoteRelationships = React.useMemo(() => {
    const uniquePairs = new Map<string, any>();
    
    // First, add all explicit quotation-level links (where item IDs are null)
    relationships.forEach((r: any) => {
      if (r.purchase_qodata_id === null && r.sales_qodata_id === null) {
        const key = `${r.purchase_qoid}-${r.sales_qoid}`;
        uniquePairs.set(key, r);
      }
    });
    
    // Second, if there are item-level links for a pair that doesn't have an explicit quote-level link, add a virtual one
    relationships.forEach((r: any) => {
      const key = `${r.purchase_qoid}-${r.sales_qoid}`;
      if (!uniquePairs.has(key)) {
        uniquePairs.set(key, {
          ...r,
          id: r.id,
          purchase_qodata_id: null,
          sales_qodata_id: null,
          product_name: null,
          qty: null,
          purchase_rate: null,
          sales_rate: null,
          difference: null
        });
      }
    });
    
    return Array.from(uniquePairs.values());
  }, [relationships]);

  // Summary counts
  const summary = {
    linked_purchase_quotes: isPurchase ? 0 : Array.from(new Set(activeLinks.map((r: any) => r.purchase_qoid))).length,
    linked_sales_quotes: isPurchase ? Array.from(new Set(activeLinks.map((r: any) => r.sales_qoid))).length : 0,
    products_linked: activeLinks.filter((r: any) => r.purchase_qodata_id !== null).length,
    files_attached: files.length
  };

  const handleEdit = () => {
    setActiveQuotation({
      id: quotation.id,
      quotation_number: quotation.quotation_number,
      customer_name: quotation.customer_name,
      customer_id: quotation.customer_id,
      customer_address: quotation.customer_address,
      customer_gstin: quotation.customer_gstin,
      date: quotation.date,
      subject: quotation.subject,
      discount_amount: quotation.discount_amount,
      discount_type: quotation.discount_type as any,
      tax_type: quotation.tax_type as any,
      tcs_percentage: quotation.tcs_percentage,
      freight_charges: quotation.freight_charges,
      blocks: quotation.blocks_json,
      status: quotation.status as any,
      version: quotation.version,
      uploaded_files: quotation.uploaded_files,
      quotation_type: quotation.quotation_type
    });
    setSelectedQuotationProfile(null);
    onNavigateToEditor();
  };

  const handleDownloadPdf = () => {
    const url = api.getPdfUrl(quotation.id);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Quotation_${quotation.quotation_number}.pdf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSwitchWorkspace = async (qoid: number) => {
    try {
      setLoading(true);
      const qDoc = await api.getQuotation(qoid);
      setSelectedQuotationProfile(qDoc);
    } catch (err: any) {
      alert("Failed to load linked quotation: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn text-slate-100 font-sans">
      
      {/* Top Status & Quick Action Bar */}
      <div className="bg-slate-900 border border-slate-850 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSelectedQuotationProfile(null)}
            className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition"
            title="Back to Ledger"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-white text-base">{quotation.quotation_number}</span>
              <span className={`text-[8.5px] font-bold px-2 py-0.5 rounded font-mono uppercase ${
                isPurchase 
                  ? 'bg-amber-500/10 border border-amber-500/20 text-amber-450' 
                  : 'bg-blue-500/10 border border-blue-500/20 text-blue-450'
              }`}>
                {quotation.quotation_type} Quotation
              </span>
              <span className={`text-[8.5px] font-bold px-2 py-0.5 rounded font-mono uppercase ${
                quotation.status === 'finalized'
                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                  : 'bg-slate-800 border border-slate-700 text-slate-400'
              }`}>
                {quotation.status}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-1">
              Party: <span className="font-semibold text-slate-200">{quotation.customer_name}</span> &nbsp;|&nbsp; Date: {quotation.date}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleDownloadPdf}
            className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-350 text-[10px] font-bold px-3 py-2 rounded-xl flex items-center gap-1 uppercase transition active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
          <button
            onClick={handleEdit}
            className="bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 uppercase transition active:scale-95 shadow-glow shadow-blue-500/10"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit Quotation
          </button>
        </div>
      </div>

      {/* Relationship Context Summary Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-900/30 border border-slate-850 p-4 rounded-2xl">
        <div className="p-3 text-center border-r border-slate-850 last:border-r-0">
          <div className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500">Linked Purchase Quotes</div>
          <div className="text-xl font-mono font-extrabold text-amber-500 mt-1.5">{summary.linked_purchase_quotes}</div>
        </div>
        <div className="p-3 text-center border-r border-slate-850 last:border-r-0">
          <div className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500">Linked Sales Quotes</div>
          <div className="text-xl font-mono font-extrabold text-blue-400 mt-1.5">{summary.linked_sales_quotes}</div>
        </div>
        <div className="p-3 text-center border-r border-slate-850 last:border-r-0">
          <div className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500">Products Linked</div>
          <div className="text-xl font-mono font-extrabold text-emerald-450 mt-1.5">{summary.products_linked}</div>
        </div>
        <div className="p-3 text-center border-r border-slate-850 last:border-r-0">
          <div className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500">Files Attached</div>
          <div className="text-xl font-mono font-extrabold text-cyan-400 mt-1.5">{summary.files_attached}</div>
        </div>
      </div>

      {/* Workspace Tabs Navigation */}
      <div className="flex border-b border-slate-850 overflow-x-auto gap-2 shrink-0">
        {(['overview', 'products', 'links', 'files', 'timeline', 'compare'] as const).map((tab) => {
          const isActive = activeTab === tab;
          const displayLabel = {
            overview: 'Overview',
            products: 'Line Items',
            links: 'Linked Quotes',
            files: 'Attachments',
            timeline: 'Timeline History',
            compare: 'Side comparison'
          }[tab];
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-xs uppercase font-extrabold tracking-wider border-b-2 transition whitespace-nowrap ${
                isActive 
                  ? 'border-blue-600 text-blue-400' 
                  : 'border-transparent text-slate-450 hover:text-slate-200'
              }`}
            >
              {displayLabel}
            </button>
          );
        })}
      </div>

      {/* Workspace Content Pane */}
      <div className="bg-slate-900/20 border border-slate-850 rounded-2xl p-6 min-h-[350px]">
        
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-slate-850 pb-5">
              <div className="space-y-4">
                <h3 className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">Quotation General Info</h3>
                <div className="space-y-2 text-xs font-medium">
                  <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">Subject:</span> <span className="text-slate-200 font-semibold">{quotation.subject}</span></div>
                  <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">Date Issued:</span> <span className="text-slate-200 font-semibold">{quotation.date}</span></div>
                  <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">Quotation Version:</span> <span className="text-slate-200 font-mono font-bold">v{quotation.version}</span></div>
                  <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">Grand Total Amount:</span> <span className="text-blue-400 font-mono font-bold">₹{quotation.grand_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">Party Registry Folder</h3>
                <div className="space-y-2 text-xs font-medium">
                  <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">Party Name:</span> <span className="text-slate-200 font-semibold">{quotation.customer_name}</span></div>
                  {quotation.customer_gstin && <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">GSTIN:</span> <span className="text-slate-200 font-mono">{quotation.customer_gstin}</span></div>}
                  {quotation.customer_address && <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">Address:</span> <span className="text-slate-200 text-right font-normal max-w-[200px] truncate" title={quotation.customer_address}>{quotation.customer_address}</span></div>}
                </div>
              </div>
            </div>

            {/* Visual Relationship Lineage graph tree */}
            <div className="space-y-4 pt-2">
              <h3 className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider flex items-center gap-1">
                <Link className="w-3.5 h-3.5 text-blue-500" />
                Quotation Lineage Flow
              </h3>
              
              {activeLinks.length === 0 ? (
                <div className="p-8 border border-dashed border-slate-850 rounded-xl text-center text-slate-500 text-xs italic">
                  No linked quotation lineages to display.
                </div>
              ) : (
                <div className="space-y-4">
                  {activeLinks.map((r: any, idx: number) => (
                    <div key={r.id || idx} className="bg-slate-900/60 border border-slate-850/60 rounded-xl p-4.5">
                      <div className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500 mb-4.5">
                        Product Item: {r.product_name || "Unknown Line Item"} (Linked Qty: {r.qty})
                      </div>
                      
                      {/* Flow graph layout */}
                      <div className="flex flex-col md:flex-row items-center justify-between gap-4 py-2 font-sans">
                        
                        {/* Node 1: Vendor */}
                        <div className="w-full md:w-[18%] p-3 bg-slate-950 border border-slate-850 rounded-xl text-center hover:border-amber-500 transition">
                          <div className="text-[8px] uppercase text-slate-500 font-bold">Supplier (Vendor)</div>
                          <div className="text-[10px] font-bold text-slate-200 mt-1 truncate">{r.purchase_party_name}</div>
                        </div>

                        <ChevronRight className="w-4 h-4 text-slate-500 rotate-90 md:rotate-0" />

                        {/* Node 2: Purchase Quote */}
                        <button
                          onClick={() => handleSwitchWorkspace(r.purchase_qoid)}
                          className="w-full md:w-[18%] p-3 bg-slate-950 border border-slate-850 rounded-xl text-center hover:border-amber-500 transition cursor-pointer"
                        >
                          <div className="text-[8px] uppercase text-amber-500 font-bold">Purchase Quote</div>
                          <div className="text-[10px] font-mono font-bold text-white mt-1 truncate">{r.purchase_quotation_no}</div>
                          <div className="text-[8px] text-slate-500 mt-0.5 font-mono">Buy: ₹{r.purchase_rate}</div>
                        </button>

                        <ChevronRight className="w-4 h-4 text-slate-500 rotate-90 md:rotate-0" />

                        {/* Node 3: Product */}
                        <div className="w-full md:w-[18%] p-3 bg-slate-950 border border-slate-850 rounded-xl text-center hover:border-blue-500 transition">
                          <div className="text-[8px] uppercase text-slate-500 font-bold">Product Item</div>
                          <div className="text-[10px] font-bold text-blue-400 mt-1 truncate" title={r.product_name}>{r.product_name}</div>
                          <div className="text-[8px] text-emerald-450 font-bold mt-0.5 font-mono">Margin: +₹{r.difference}</div>
                        </div>

                        <ChevronRight className="w-4 h-4 text-slate-500 rotate-90 md:rotate-0" />

                        {/* Node 4: Sales Quote */}
                        <button
                          onClick={() => handleSwitchWorkspace(r.sales_qoid)}
                          className="w-full md:w-[18%] p-3 bg-slate-950 border border-slate-850 rounded-xl text-center hover:border-blue-500 transition cursor-pointer"
                        >
                          <div className="text-[8px] uppercase text-blue-450 font-bold">Sales Quote</div>
                          <div className="text-[10px] font-mono font-bold text-white mt-1 truncate">{r.sales_quotation_no}</div>
                          <div className="text-[8px] text-slate-500 mt-0.5 font-mono">Sell: ₹{r.sales_rate}</div>
                        </button>

                        <ChevronRight className="w-4 h-4 text-slate-500 rotate-90 md:rotate-0" />

                        {/* Node 5: Customer */}
                        <div className="w-full md:w-[18%] p-3 bg-slate-950 border border-slate-850 rounded-xl text-center hover:border-blue-500 transition">
                          <div className="text-[8px] uppercase text-slate-500 font-bold">Client (Customer)</div>
                          <div className="text-[10px] font-bold text-slate-200 mt-1 truncate">{r.sales_party_name}</div>
                        </div>

                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-850 bg-slate-900/40 text-[9px] uppercase font-extrabold text-slate-400 tracking-wider">
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Item Description</th>
                    <th className="py-2.5 px-3 text-center">HSN/SAC</th>
                    <th className="py-2.5 px-3 text-center">Qty</th>
                    <th className="py-2.5 px-3 text-center">Unit</th>
                    <th className="py-2.5 px-3 text-right">Unit Rate</th>
                    <th className="py-2.5 px-3 text-center">GST %</th>
                    <th className="py-2.5 px-3 text-right">Taxable</th>
                    <th className="py-2.5 px-3 text-right">Tax</th>
                    <th className="py-2.5 px-3 text-right">Total (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/60 font-medium">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-500 italic">
                        No line items added to this quotation document.
                      </td>
                    </tr>
                  ) : (
                    items.map((item: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-900/20">
                        <td className="py-2.5 px-3 text-slate-500 font-mono">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <div className="text-slate-250 font-bold">{item.product_name}</div>
                          {item.technical_description && (
                            <div className="text-[9px] text-slate-500 mt-0.5 font-normal leading-normal whitespace-pre-line max-w-[320px]">
                              {item.technical_description}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center text-slate-400 font-mono">{item.hsn_sac || 'N/A'}</td>
                        <td className="py-2.5 px-3 text-center text-white font-bold font-mono">{item.qty}</td>
                        <td className="py-2.5 px-3 text-center text-slate-400">{item.unit || 'Nos'}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-300">₹{Number(item.unit_rate).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="py-2.5 px-3 text-center text-slate-400 font-mono">{item.gst_percentage || 18}%</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-350">₹{Number(item.taxable_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-450">₹{Number(item.tax_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-white font-bold">₹{Number(item.total_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Calculations summaries */}
            <div className="flex justify-end pt-4 border-t border-slate-850">
              <div className="w-80 space-y-2 text-xs font-medium font-mono text-slate-300">
                <div className="flex justify-between"><span className="text-slate-500">Gross Subtotal:</span> <span>₹{quotation.subtotal?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                {quotation.discount_amount > 0 && (
                  <div className="flex justify-between text-red-400">
                    <span>Discount {quotation.discount_type === 'percentage' ? `(${quotation.discount_amount}%)` : ''}:</span>
                    <span>-₹{(quotation.discount_type === 'percentage' ? (quotation.subtotal * quotation.discount_amount / 100) : quotation.discount_amount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                  </div>
                )}
                {quotation.cgst_total > 0 && (
                  <>
                    <div className="flex justify-between"><span className="text-slate-500">CGST Amount:</span> <span>₹{quotation.cgst_total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">SGST Amount:</span> <span>₹{quotation.sgst_total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                  </>
                )}
                {quotation.igst_total > 0 && (
                  <div className="flex justify-between"><span className="text-slate-500">IGST Amount:</span> <span>₹{quotation.igst_total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                )}
                {quotation.freight_charges > 0 && (
                  <div className="flex justify-between"><span className="text-slate-500">Freight & Shipping:</span> <span>₹{quotation.freight_charges?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                )}
                {quotation.tcs_amount > 0 && (
                  <div className="flex justify-between"><span className="text-slate-500">TCS ({quotation.tcs_percentage}%):</span> <span>₹{quotation.tcs_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
                )}
                <div className="flex justify-between border-t border-slate-800 pt-2 text-white font-extrabold text-sm">
                  <span>Grand Total (Net):</span>
                  <span className="text-blue-400">₹{quotation.grand_total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="text-[9px] text-slate-500 text-right font-normal capitalize mt-1 leading-normal font-sans italic">
                  ({quotation.amount_in_words})
                </div>
              </div>
            </div>
          </div>
        )}
        {activeTab === 'links' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-slate-850 pb-3">
              <h3 className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">
                Associated Quotation References
              </h3>
              <button
                onClick={openLinkModal}
                className="bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold px-3 py-1.5 rounded-xl flex items-center gap-1 uppercase transition active:scale-95 shadow-glow shadow-blue-500/10"
              >
                + Link Quotation
              </button>
            </div>

            {quoteRelationships.length === 0 ? (
              <div className="p-8 border border-dashed border-slate-850 rounded-xl text-center text-slate-500 text-xs italic">
                No active links established for this quote. Click "+ Link Quotation" to associate vendor purchase or client sales quotes.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quoteRelationships.map((r: any) => {
                  const isTargetSales = !isPurchase;
                  const targetQoid = isPurchase ? r.sales_qoid : r.purchase_qoid;
                  const targetQuoteNo = isPurchase ? r.sales_quotation_no : r.purchase_quotation_no;
                  const targetPartyName = isPurchase ? r.sales_party_name : r.purchase_party_name;
                  const targetDate = isPurchase ? r.sales_date : r.purchase_date;
                  
                  return (
                    <div key={r.id} className="bg-slate-950/60 border border-slate-850 rounded-xl p-4 flex flex-col justify-between hover:border-blue-500/60 transition shadow">
                      <div>
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-mono font-bold text-white text-xs block">{targetQuoteNo}</span>
                            <span className={`text-[8px] font-bold px-1 py-0.5 rounded font-mono uppercase mt-1 inline-block ${
                              isTargetSales 
                                ? 'bg-amber-500/10 border border-amber-500/20 text-amber-450' 
                                : 'bg-blue-500/10 border border-blue-500/20 text-blue-450'
                            }`}>
                              {isTargetSales ? 'Vendor Purchase' : 'Customer Sales'}
                            </span>
                          </div>
                          <span className="text-[8px] bg-blue-500/10 border border-blue-500/20 text-blue-400 font-bold px-2 py-0.5 rounded font-mono uppercase">
                            {r.status}
                          </span>
                        </div>
                        
                        <div className="space-y-1 mt-3 text-[10px] text-slate-400">
                          <div>
                            Party: <span className="font-bold text-slate-200">{targetPartyName}</span>
                          </div>
                          <div>
                            Date: <span className="font-mono text-slate-300">{targetDate || "N/A"}</span>
                          </div>
                          <div className="text-emerald-450 font-bold border-t border-slate-900/60 pt-2 mt-2 flex items-center justify-between">
                            <span>Products Matched:</span>
                            <span className="font-mono bg-emerald-500/10 px-2 py-0.5 rounded text-[10px] border border-emerald-500/20">
                              {r.matched_products_count} / {r.total_products_count}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="border-t border-slate-900 mt-4 pt-3 flex flex-wrap gap-2 justify-end">
                        <button
                          onClick={() => handleSwitchWorkspace(targetQoid)}
                          className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:text-white rounded-lg text-[9px] font-bold uppercase transition"
                        >
                          Open
                        </button>
                        <button
                          onClick={() => handleCompareQuote(targetQoid)}
                          className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 hover:border-slate-700 hover:text-white rounded-lg text-[9px] font-bold uppercase transition"
                        >
                          Compare
                        </button>
                        <button
                          onClick={() => handleOpenProductMatching(targetQoid)}
                          className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[9px] font-bold uppercase transition"
                        >
                          Match Products
                        </button>
                        <button
                          onClick={() => handleUnlinkQuote(r.id)}
                          className="px-2.5 py-1.5 bg-slate-900 border border-red-500/20 hover:border-red-500 hover:text-red-400 text-slate-400 rounded-lg text-[9px] font-bold uppercase transition"
                        >
                          Unlink
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ATTACHMENTS/FILES TAB */}
        {activeTab === 'files' && (
          <div className="space-y-6">
            <h3 className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">Quotation File Archives</h3>
            
            {files.length === 0 ? (
              <div className="p-8 border border-dashed border-slate-850 rounded-xl text-center text-slate-500 text-xs italic">
                No uploaded files linked to this quotation document.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Files List */}
                <div className="lg:col-span-1 space-y-2">
                  {files.map((file: any) => (
                    <button
                      key={file.id}
                      onClick={() => setPreviewFile(file)}
                      className={`w-full text-left p-3 border rounded-xl transition flex flex-col ${
                        previewFile?.id === file.id
                          ? 'bg-blue-600/10 border-blue-500 text-white'
                          : 'bg-slate-950 border-slate-850 hover:border-slate-800 text-slate-350'
                      }`}
                    >
                      <div className="text-[11px] font-bold truncate">{file.filename}</div>
                      <div className="text-[9px] text-slate-500 font-mono mt-1">
                        Uploaded: {new Date(file.upload_date).toLocaleDateString()}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Inline Preview IFrame Frame */}
                <div className="lg:col-span-3 bg-slate-950 border border-slate-850 rounded-xl overflow-hidden min-h-[400px] flex flex-col">
                  {previewFile ? (
                    <>
                      <div className="bg-slate-900 border-b border-slate-850 px-4 py-2 flex justify-between items-center text-[10px] uppercase font-extrabold tracking-widest text-slate-450">
                        <span>Preview: {previewFile.filename}</span>
                        <a
                          href={`http://localhost:8000/api/v1/ocr/files/${previewFile.id}/view`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-450 hover:underline"
                        >
                          External link
                        </a>
                      </div>
                      <div className="flex-1 bg-slate-900 relative">
                        <iframe
                          src={`http://localhost:8000/api/v1/ocr/files/${previewFile.id}/view`}
                          className="w-full h-full border-0 absolute inset-0"
                          title="Original File Preview"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col justify-center items-center text-slate-500 text-xs italic p-12">
                      <FileText className="w-8 h-8 text-slate-700 mb-2" />
                      Select an attached file on the left to load its interactive preview.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TIMELINE TAB */}
        {activeTab === 'timeline' && (
          <div className="space-y-4">
            <h3 className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">Audit Log & Event History</h3>
            
            {timeline.length === 0 ? (
              <div className="p-8 border border-dashed border-slate-850 rounded-xl text-center text-slate-500 text-xs italic">
                No logged timeline events found for this quotation.
              </div>
            ) : (
              <div className="relative border-l border-slate-800 pl-4 ml-2 space-y-5">
                {timeline.map((event: any, index: number) => (
                  <div key={event.id || index} className="relative group">
                    {/* Timeline Node Bullet */}
                    <div className="absolute -left-[20.5px] top-1 w-2.5 h-2.5 rounded-full border border-blue-500 bg-slate-950 group-hover:bg-blue-500 transition" />
                    
                    <div className="text-[10px] text-slate-500 font-mono">
                      {event.created_date ? new Date(event.created_date).toLocaleString() : 'Date N/A'}
                    </div>
                    <div className="text-[11px] font-bold text-white mt-0.5">
                      {event.event_type?.toUpperCase().replace('_', ' ')}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 max-w-xl leading-relaxed">
                      {event.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* COMPARE TAB (Side-by-Side Comparison) */}
        {activeTab === 'compare' && (
          <div className="space-y-6">
            
            {/* Compare Configuration Header */}
            <div className="flex justify-between items-center bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
              <div>
                <h3 className="text-[10px] uppercase font-extrabold text-slate-400 tracking-wider">Side-by-Side Comparator</h3>
                <p className="text-[9px] text-slate-500 mt-0.5">Compare purchase unit rates against sales estimates to trace margins and items count</p>
              </div>
              
              <div className="flex items-center gap-2">
                <span className="text-[9px] uppercase font-extrabold text-slate-500">Compare with:</span>
                {activeLinks.length === 0 ? (
                  <span className="text-xs text-slate-500 italic">No linked quotations</span>
                ) : (
                  <select
                    value={comparisonTargetId || ''}
                    onChange={(e) => setComparisonTargetId(Number(e.target.value))}
                    className="bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 px-3 py-1.5 focus:outline-none"
                  >
                    <option value="">Select linked quote...</option>
                    {Array.from(new Set(activeLinks.map((r: any) => isPurchase ? r.sales_qoid : r.purchase_qoid))).map((linkedId: any) => {
                      const matchingRel = activeLinks.find((r: any) => (isPurchase ? r.sales_qoid : r.purchase_qoid) === linkedId);
                      const targetQuoteNo = isPurchase ? matchingRel?.sales_quotation_no : matchingRel?.purchase_quotation_no;
                      const targetPartyName = isPurchase ? matchingRel?.sales_party_name : matchingRel?.purchase_party_name;
                      return (
                        <option key={linkedId} value={linkedId}>
                          {targetQuoteNo} ({targetPartyName})
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>
            </div>

            {/* Split Screen Tables */}
            {loadingComparison ? (
              <div className="p-12 text-center text-slate-500 text-xs italic">
                Loading target comparison quotation details...
              </div>
            ) : comparisonTargetData ? (
              <div className="space-y-6">
                
                {/* 2-Column Split Tables */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* Left Column: Purchase Quote (PQs) */}
                  <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-4 space-y-3">
                    <div className="border-b border-slate-850 pb-2 flex justify-between items-center">
                      <h4 className="text-[10px] uppercase font-extrabold text-amber-500 tracking-wider">
                        {isPurchase ? `[THIS] Purchase Quote` : `[LINKED] Purchase Quote`}
                      </h4>
                      <span className="text-[10px] text-slate-450 font-mono font-bold">
                        {isPurchase ? quotation.quotation_number : comparisonTargetData.quotation_number}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Supplier: <span className="font-bold text-slate-200">{isPurchase ? quotation.customer_name : comparisonTargetData.customer_name}</span>
                    </div>
                    <table className="w-full text-[10px] text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-900 text-[8.5px] uppercase font-bold text-slate-500 tracking-wider">
                          <th className="py-1.5">Item</th>
                          <th className="py-1.5 text-center">Qty</th>
                          <th className="py-1.5 text-right">Cost (₹)</th>
                          <th className="py-1.5 text-right">Total (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(isPurchase ? items : (comparisonTargetData.blocks_json?.find((b: any) => b.type === 'table')?.content?.items || [])).map((item: any, i: number) => (
                          <tr key={i} className="border-b border-slate-900/40">
                            <td className="py-2 pr-2 font-semibold text-slate-300 truncate max-w-[150px]" title={item.product_name}>{item.product_name}</td>
                            <td className="py-2 text-center font-mono">{item.qty}</td>
                            <td className="py-2 text-right font-mono">₹{item.unit_rate}</td>
                            <td className="py-2 text-right font-mono">₹{item.total_amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Right Column: Sales Quote (SQs) */}
                  <div className="bg-slate-950/40 border border-slate-850 rounded-xl p-4 space-y-3">
                    <div className="border-b border-slate-850 pb-2 flex justify-between items-center">
                      <h4 className="text-[10px] uppercase font-extrabold text-blue-400 tracking-wider">
                        {!isPurchase ? `[THIS] Sales Quote` : `[LINKED] Sales Quote`}
                      </h4>
                      <span className="text-[10px] text-slate-450 font-mono font-bold">
                        {!isPurchase ? quotation.quotation_number : comparisonTargetData.quotation_number}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Customer: <span className="font-bold text-slate-200">{!isPurchase ? quotation.customer_name : comparisonTargetData.customer_name}</span>
                    </div>
                    <table className="w-full text-[10px] text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-900 text-[8.5px] uppercase font-bold text-slate-500 tracking-wider">
                          <th className="py-1.5">Item</th>
                          <th className="py-1.5 text-center">Qty</th>
                          <th className="py-1.5 text-right">Rate (₹)</th>
                          <th className="py-1.5 text-right">Total (₹)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(!isPurchase ? items : (comparisonTargetData.blocks_json?.find((b: any) => b.type === 'table')?.content?.items || [])).map((item: any, i: number) => (
                          <tr key={i} className="border-b border-slate-900/40">
                            <td className="py-2 pr-2 font-semibold text-slate-300 truncate max-w-[150px]" title={item.product_name}>{item.product_name}</td>
                            <td className="py-2 text-center font-mono">{item.qty}</td>
                            <td className="py-2 text-right font-mono">₹{item.unit_rate}</td>
                            <td className="py-2 text-right font-mono">₹{item.total_amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                </div>

                {/* Margins breakdown comparison */}
                <div className="bg-slate-950/60 border border-slate-850 rounded-xl p-4.5 space-y-3">
                  <h4 className="text-[10px] uppercase font-extrabold text-emerald-450 tracking-wider">
                    Detailed Margins Audit breakdown
                  </h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[10px] text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-900 text-[8.5px] uppercase font-bold text-slate-500 tracking-wider">
                          <th className="py-2">Item Name</th>
                          <th className="py-2 text-center">Qty</th>
                          <th className="py-2 text-right">Buy Rate (₹)</th>
                          <th className="py-2 text-right">Sell Rate (₹)</th>
                          <th className="py-2 text-right">Unit Margin</th>
                          <th className="py-2 text-right">Total Margin</th>
                          <th className="py-2 text-right">Markup %</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900">
                        {activeLinks
                          .filter((r: any) => (isPurchase ? r.sales_qoid : r.purchase_qoid) === comparisonTargetId)
                          .map((r: any, idx: number) => {
                            const buy = r.purchase_rate || 0;
                            const sell = r.sales_rate || 0;
                            const unitMargin = sell - buy;
                            const netMargin = unitMargin * r.qty;
                            const markup = buy > 0 ? (unitMargin / buy) * 100 : 0;

                            return (
                              <tr key={idx}>
                                <td className="py-2 font-medium text-slate-200">{r.product_name}</td>
                                <td className="py-2 text-center font-mono">{r.qty}</td>
                                <td className="py-2 text-right font-mono text-amber-500">₹{buy.toLocaleString('en-IN')}</td>
                                <td className="py-2 text-right font-mono text-blue-400">₹{sell.toLocaleString('en-IN')}</td>
                                <td className="py-2 text-right font-mono text-slate-300">₹{unitMargin.toLocaleString('en-IN')}</td>
                                <td className="py-2 text-right font-mono font-bold text-emerald-400">₹{netMargin.toLocaleString('en-IN')}</td>
                                <td className="py-2 text-right font-mono font-bold text-emerald-450">+{markup.toFixed(1)}%</td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            ) : (
              <div className="p-12 text-center border border-dashed border-slate-850 rounded-xl text-slate-500 text-xs italic">
                Select a linked quotation from the dropdown above to load comparison analytics.
              </div>
            )}
          </div>
        )}

        {/* MATCH PRODUCTS TAB (Dedicated Screen) */}
        {activeTab === 'match-products' && matchingTargetId && (
          <div className="space-y-6">
            <div className="flex justify-between items-center bg-slate-950/60 border border-slate-850 p-4 rounded-xl">
              <div>
                <h3 className="text-xs uppercase font-extrabold text-white tracking-wider flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-blue-500" />
                  Product Matching Workspace
                </h3>
                <p className="text-[9px] text-slate-400 mt-1">
                  Pairing items between <span className="font-mono text-amber-500 font-bold">{isPurchase ? quotation.quotation_number : matchingTargetData?.quotation_number}</span> and <span className="font-mono text-blue-400 font-bold">{isPurchase ? matchingTargetData?.quotation_number : quotation.quotation_number}</span>
                </p>
              </div>
              <button
                onClick={() => {
                  setMatchingTargetId(null);
                  setMatchingTargetData(null);
                  setActiveTab('links');
                }}
                className="text-[10px] text-slate-400 hover:text-white font-extrabold uppercase tracking-wider transition border border-slate-850 hover:border-slate-700 bg-slate-900 px-3 py-1.5 rounded-xl"
              >
                &larr; Back to Linked Quotes
              </button>
            </div>

            {loadingMatchingTarget ? (
              <div className="p-12 text-center text-slate-500 text-xs italic">
                Loading matching target quotation details...
              </div>
            ) : matchingTargetData ? (
              <div className="space-y-4">
                <div className="p-3 bg-slate-950/45 border border-slate-850 rounded-xl flex justify-between items-center">
                  <span className="text-[10px] uppercase font-extrabold tracking-widest text-slate-500">
                    Active Linkage Summary
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-450">
                    Products Matched: {
                      relationships.filter((r: any) => 
                        r.purchase_qoid === (isPurchase ? quotation.id : matchingTargetId) &&
                        r.sales_qoid === (isPurchase ? matchingTargetId : quotation.id) &&
                        r.purchase_qodata_id !== null &&
                        r.sales_qodata_id !== null &&
                        r.status === 'linked'
                      ).length
                    } / {isPurchase ? (matchingTargetData.blocks_json?.find((b: any) => b.type === 'table')?.content?.items || []).length : items.length}
                  </span>
                </div>

                <div className="border border-slate-850 bg-slate-950/60 rounded-xl overflow-hidden">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-850 bg-slate-900/40 text-[9px] uppercase font-extrabold text-slate-400 tracking-wider">
                        <th className="py-3 px-4 w-[45%]">{isPurchase ? "Vendor Purchase Item (This Quote)" : "Client Sales Item (This Quote)"}</th>
                        <th className="py-3 px-4 w-[10%] text-center">Status</th>
                        <th className="py-3 px-4 w-[45%]">{isPurchase ? "Client Sales Item" : "Vendor Purchase Item"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850/60 font-medium">
                      {items.map((item: any, idx: number) => {
                        // Find if this item is linked
                        const rel = relationships.find((r: any) => 
                          r.status === 'linked' &&
                          (isPurchase 
                            ? r.purchase_qodata_id === item.id && r.sales_qoid === matchingTargetId
                            : r.sales_qodata_id === item.id && r.purchase_qoid === matchingTargetId
                          )
                        );

                        // Available items to link in the target quote
                        const targetTableBlock = matchingTargetData.blocks_json?.find((b: any) => b.type === 'table');
                        const targetItems = targetTableBlock?.content?.items || [];

                        return (
                          <tr key={item.id || idx} className="hover:bg-slate-900/10">
                            <td className="py-3.5 px-4">
                              <div className="text-white font-bold">{item.product_name}</div>
                              <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                                Qty: {item.qty} | Rate: ₹{Number(item.unit_rate).toLocaleString('en-IN')}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              {rel ? (
                                <span className="text-[8px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold px-2 py-0.5 rounded font-mono uppercase">
                                  Matched
                                </span>
                              ) : (
                                <span className="text-[8px] bg-slate-800 border border-slate-700 text-slate-500 font-bold px-2 py-0.5 rounded font-mono uppercase">
                                  Open
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              {rel ? (
                                <div className="flex justify-between items-center gap-3">
                                  <div>
                                    <div className="text-slate-300 font-semibold">{rel.product_name || "Linked Item"}</div>
                                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                                      Rate: ₹{Number(isPurchase ? rel.sales_rate : rel.purchase_rate).toLocaleString('en-IN')} | Margin: ₹{Number(rel.difference).toLocaleString('en-IN')}
                                    </div>
                                  </div>
                                  <button
                                    onClick={async () => {
                                      try {
                                        setLoading(true);
                                        await api.deleteQuotationRelationship(rel.id);
                                        await loadDetails();
                                        // Also refresh matchingTargetData
                                        const targetDoc = await api.getQuotation(matchingTargetId);
                                        setMatchingTargetData(targetDoc);
                                      } catch (err: any) {
                                        alert("Failed to delete link: " + err.message);
                                      } finally {
                                        setLoading(false);
                                      }
                                    }}
                                    className="text-[9px] text-red-400 hover:text-red-300 font-bold uppercase tracking-wider transition border border-red-500/20 hover:border-red-500/40 bg-red-500/5 px-2 py-1 rounded-lg"
                                  >
                                    Unmatch
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <select
                                    id={`match-select-${item.id}`}
                                    className="bg-slate-900 border border-slate-800 rounded-lg text-xs text-slate-200 px-3 py-1.5 focus:outline-none flex-1 max-w-[280px]"
                                  >
                                    <option value="">Select matching item...</option>
                                    {targetItems.map((tItem: any) => (
                                      <option key={tItem.id} value={tItem.id}>
                                        {tItem.product_name} (₹{tItem.unit_rate})
                                      </option>
                                    ))}
                                  </select>
                                  <button
                                    onClick={async () => {
                                      const selectEl = document.getElementById(`match-select-${item.id}`) as HTMLSelectElement;
                                      const targetItemId = selectEl ? Number(selectEl.value) : null;
                                      if (!targetItemId) {
                                        alert("Please select an item to match.");
                                        return;
                                      }
                                      try {
                                        setLoading(true);
                                        const pqItemId = isPurchase ? item.id : targetItemId;
                                        const sqItemId = isPurchase ? targetItemId : item.id;
                                        await api.createQuotationRelationship(pqItemId, sqItemId);
                                        await loadDetails();
                                        // Also refresh matchingTargetData
                                        const targetDoc = await api.getQuotation(matchingTargetId);
                                        setMatchingTargetData(targetDoc);
                                      } catch (err: any) {
                                        alert("Failed to match items: " + err.message);
                                      } finally {
                                        setLoading(false);
                                      }
                                    }}
                                    className="text-[9px] text-blue-400 hover:text-blue-300 font-bold uppercase tracking-wider transition border border-blue-500/20 hover:border-blue-500/40 bg-blue-500/5 px-3 py-1.5 rounded-lg shrink-0"
                                  >
                                    Match
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        )}

      </div>

      {/* SEARCHABLE QUOTATION PICKER MODAL */}
      {showLinkModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[80vh] animate-scaleIn">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-850 flex justify-between items-center bg-slate-950/20">
              <div>
                <h3 className="text-xs uppercase font-extrabold text-white tracking-wider flex items-center gap-1.5">
                  <Link className="w-4 h-4 text-blue-500" />
                  Link Quotation
                </h3>
                <p className="text-[9px] text-slate-500 mt-0.5">
                  Select a {isPurchase ? "Sales" : "Purchase"} Quotation to establish a relationship.
                </p>
              </div>
              <button
                onClick={() => setShowLinkModal(false)}
                className="p-1.5 text-slate-500 hover:text-white hover:bg-slate-850 rounded-xl transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Search Bar */}
            <div className="p-3 border-b border-slate-850 bg-slate-900/40">
              <input
                type="text"
                value={searchQuoteQuery}
                onChange={(e) => setSearchQuoteQuery(e.target.value)}
                placeholder="Search by quote number or party name..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition"
              />
            </div>

            {/* Modal List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {loadingAvailableQuotes ? (
                <div className="text-center py-8 text-xs text-slate-500 italic">
                  Loading eligible quotations...
                </div>
              ) : availableQuotes.filter((q: any) => {
                const search = searchQuoteQuery.toLowerCase();
                return (q.quotation_number?.toLowerCase().includes(search) || 
                        q.customer_name?.toLowerCase().includes(search));
              }).length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 italic">
                  No eligible {isPurchase ? "sales" : "purchase"} quotations found.
                </div>
              ) : (
                availableQuotes
                  .filter((q: any) => {
                    const search = searchQuoteQuery.toLowerCase();
                    return (q.quotation_number?.toLowerCase().includes(search) || 
                            q.customer_name?.toLowerCase().includes(search));
                  })
                  .map((q: any) => (
                    <div
                      key={q.id}
                      className="p-3 bg-slate-950/40 border border-slate-850 hover:border-blue-500/50 rounded-xl flex justify-between items-center transition"
                    >
                      <div>
                        <span className="font-mono font-bold text-white text-xs block">{q.quotation_number}</span>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          Party: <span className="font-semibold text-slate-200">{q.customer_name}</span> | Date: {q.date}
                        </span>
                      </div>
                      <button
                        onClick={() => handleCreateQuoteLink(q.id)}
                        className="bg-blue-600 hover:bg-blue-500 text-white text-[9px] font-bold px-3 py-1.5 rounded-lg uppercase tracking-wider transition"
                      >
                        Link
                      </button>
                    </div>
                  ))
              )}
            </div>
            
            {/* Modal Footer */}
            <div className="p-3 border-t border-slate-850 bg-slate-950/20 flex justify-end">
              <button
                onClick={() => setShowLinkModal(false)}
                className="text-[9px] text-slate-400 hover:text-white font-bold uppercase tracking-wider transition border border-slate-850 hover:border-slate-700 bg-slate-900 px-4 py-2 rounded-xl"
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
