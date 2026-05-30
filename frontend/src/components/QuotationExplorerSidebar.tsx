import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/store';
import { api } from '../services/api';
import { 
  Network, FileText, Calendar, PlusCircle, Trash2, 
  Sparkles, Layers, ArrowRight, ChevronRight, ChevronDown, X, Eye, Link, Folder
} from 'lucide-react';

export const QuotationExplorerSidebar: React.FC = () => {
  const activeQuotation = useAppStore(state => state.activeQuotation);
  const previewFileUrl = useAppStore(state => state.previewFileUrl);
  const previewFilename = useAppStore(state => state.previewFilename);
  const setPreviewFileUrl = useAppStore(state => state.setPreviewFileUrl);
  
  const setSelectedPartyProfile = useAppStore(state => state.setSelectedPartyProfile);
  const setSelectedProductProfile = useAppStore(state => state.setSelectedProductProfile);
  const setActiveQuotation = useAppStore(state => state.setActiveQuotation);

  // Accordion Expand/Collapse States
  const [relationsExpanded, setRelationsExpanded] = useState(true);
  const [suggestionsExpanded, setSuggestionsExpanded] = useState(true);
  const [filesExpanded, setFilesExpanded] = useState(true);
  const [timelineExpanded, setTimelineExpanded] = useState(true);

  // Active Context Menu for Tree Node
  const [activeMenuNodeId, setActiveMenuNodeId] = useState<number | null>(null);

  const [relationships, setRelationships] = useState<any[]>([]);
  const [timelineEvents, setTimelineEvents] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<Record<string, any[]>>({});
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch relationships and timeline events when active quotation changes
  const loadData = async () => {
    if (!activeQuotation || !activeQuotation.id) return;
    try {
      setLoading(true);
      const rels = await api.getQuotationRelationships(activeQuotation.id);
      setRelationships(rels);

      const events = await api.getQuotationTimeline(activeQuotation.id);
      setTimelineEvents(events);
    } catch (err) {
      console.error("Error loading sidebar explorer data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeQuotation?.id]);

  // Load suggestions for a selected row
  const handleSelectRow = async (rowId: string, qodataDbId: number) => {
    setSelectedRowId(rowId);
    try {
      setLoading(true);
      const sugs = await api.getItemSuggestions(qodataDbId);
      setSuggestions(prev => ({ ...prev, [rowId]: sugs }));
    } catch (err) {
      console.error("Error loading suggestions:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAdvancedSearch = async (rowId: string, qodataDbId: number, query: string) => {
    if (!query.trim()) return;
    try {
      setLoading(true);
      const sugs = await api.searchItemSuggestions(qodataDbId, query);
      setSuggestions(prev => ({ ...prev, [rowId]: sugs }));
    } catch (err) {
      console.error("Error performing advanced search:", err);
    } finally {
      setLoading(false);
    }
  };

  // Perform manual link triggering
  const handleLinkItem = async (purchaseQODataId: number, salesQODataId: number, rowId: string) => {
    try {
      setLoading(true);
      await api.createQuotationRelationship(purchaseQODataId, salesQODataId, 'linked');
      await loadData();
      // Reload suggestions
      await handleSelectRow(rowId, salesQODataId);
      alert("Line items linked successfully!");
    } catch (err: any) {
      alert("Linking failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Perform manual suggestion rejection
  const handleRejectItem = async (purchaseQODataId: number, salesQODataId: number, rowId: string) => {
    try {
      setLoading(true);
      await api.createQuotationRelationship(purchaseQODataId, salesQODataId, 'rejected');
      await loadData();
      // Reload suggestions
      await handleSelectRow(rowId, salesQODataId);
      alert("Suggestion marked as rejected.");
    } catch (err: any) {
      alert("Rejection failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Unlink items
  const handleUnlink = async (relId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to unlink these items?")) return;
    try {
      setLoading(true);
      await api.deleteQuotationRelationship(relId);
      await loadData();
    } catch (err: any) {
      alert("Unlinking failed: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Tree Node Navigation Helpers
  const handleOpenQuotation = async (qoid: number) => {
    try {
      useAppStore.setState({ isLoading: true });
      const qDoc = await api.getQuotation(qoid);
      setActiveQuotation(qDoc);
    } catch (err: any) {
      alert("Failed to load quotation: " + err.message);
    } finally {
      useAppStore.setState({ isLoading: false });
    }
  };

  const handleOpenParty = async (partyId: number) => {
    try {
      useAppStore.setState({ isLoading: true });
      const profile = await api.getCustomerProfile(partyId);
      setSelectedPartyProfile(profile);
      setSelectedProductProfile(null);
    } catch (err: any) {
      alert("Failed to load party profile: " + err.message);
    } finally {
      useAppStore.setState({ isLoading: false });
    }
  };

  const handleOpenProduct = async (prodId: number) => {
    try {
      useAppStore.setState({ isLoading: true });
      const profile = await api.getProductProfile(prodId);
      setSelectedProductProfile(profile);
      setSelectedPartyProfile(null);
    } catch (err: any) {
      alert("Failed to load product profile: " + err.message);
    } finally {
      useAppStore.setState({ isLoading: false });
    }
  };

  if (!activeQuotation) return null;

  const tableBlock = activeQuotation.blocks.find(b => b.type === 'table');
  const tableItems = tableBlock?.content.items || [];

  return (
    <div className="w-96 shrink-0 border-l border-slate-800 bg-slate-900/60 flex flex-col h-full overflow-hidden text-slate-200 no-print">
      
      <div className="p-4 border-b border-slate-800 bg-slate-900/40 flex justify-between items-center shrink-0">
        <span className="font-outfit font-extrabold text-xs uppercase tracking-wider text-white">Quotation Explorer Panel</span>
        {loading && <span className="text-[10px] text-blue-400 animate-pulse">Syncing...</span>}
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-slate-800">
        
        {/* Accordion 1: Relationships Tree View */}
        <div className="flex flex-col">
          <button 
            onClick={() => setRelationsExpanded(!relationsExpanded)}
            className="w-full px-4 py-3 bg-slate-900/20 hover:bg-slate-900/45 flex items-center justify-between transition"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Network className="w-4 h-4 text-blue-400" />
              Quotation Graph Relationships
            </div>
            {relationsExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
          </button>
          
          {relationsExpanded && (
            <div className="p-4 bg-slate-950/20 space-y-4">
              {/* Root Node: Active Quotation */}
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl relative shadow-lg">
                <div className="text-xs font-bold text-blue-450 truncate">
                  {activeQuotation.quotation_number}
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                  Party: {activeQuotation.customer_name}
                </div>
                <div className="text-[9px] uppercase font-semibold text-slate-500 mt-1">
                  Active {activeQuotation.quotation_type === 'purchase' ? 'Vendor Purchase' : 'Customer Sales'} Quote
                </div>
              </div>

              {/* Children Linked Node Branches */}
              {relationships.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500 italic">
                  No active product-level linkages defined. Select a row below to link.
                </div>
              ) : (
                <div className="pl-4 border-l-2 border-slate-800 space-y-3 pt-1">
                  {relationships.map((r, idx) => {
                    const isPurchaseQuote = activeQuotation.quotation_type === 'purchase';
                    const opposingQoid = isPurchaseQuote ? r.sales_qoid : r.purchase_qoid;
                    const opposingQuoteNo = isPurchaseQuote ? r.sales_quotation_no : r.purchase_quotation_no;
                    const opposingParty = isPurchaseQuote ? r.sales_party_name : r.purchase_party_name;
                    const opposingPartyId = isPurchaseQuote ? r.sales_party_id : r.purchase_party_id;
                    const isNodeOpen = activeMenuNodeId === r.id;

                    return (
                      <div key={r.id || idx} className="relative pl-3">
                        <div className="absolute top-4 left-0 w-3 h-px bg-slate-800"></div>
                        <div 
                          onClick={() => setActiveMenuNodeId(isNodeOpen ? null : r.id)}
                          className={`p-3 rounded-xl border transition cursor-pointer select-none ${
                            isNodeOpen ? 'bg-slate-900 border-blue-500/50' : 'bg-slate-950/40 border-slate-850 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-[8px] uppercase font-bold tracking-widest text-slate-500">
                              {isPurchaseQuote ? 'Outbound Target SQ' : 'Inbound Source PQ'}
                            </span>
                            <button
                              onClick={(e) => handleUnlink(r.id, e)}
                              className="text-slate-500 hover:text-red-400 transition"
                              title="Delete Link"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          
                          <div className="text-xs font-bold text-white truncate">
                            {opposingQuoteNo}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate mb-1">
                            {opposingParty}
                          </div>
                          
                          {r.product_name && (
                            <div className="border-t border-slate-900 pt-1.5 mt-1.5 text-[9px] text-slate-300 flex flex-col gap-0.5">
                              <div className="flex justify-between font-medium">
                                <span>{r.product_name}</span>
                                <span>Qty: {r.qty}</span>
                              </div>
                              <div className="flex justify-between text-[8px] text-slate-500">
                                <span>Buy: ₹{r.purchase_rate}</span>
                                <span>Sell: ₹{r.sales_rate}</span>
                              </div>
                              <div className="flex justify-between border-t border-slate-900/60 pt-0.5 mt-0.5">
                                <span>Diff:</span>
                                <span className={r.difference >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                                  ₹{r.difference}
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Interactive click actions menu */}
                          {isNodeOpen && (
                            <div className="mt-3 pt-2 border-t border-slate-900 flex flex-wrap gap-1.5 justify-end">
                              <button
                                onClick={(e) => { e.stopPropagation(); handleOpenQuotation(opposingQoid); }}
                                className="px-2 py-1 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:text-white rounded text-[8.5px] font-bold uppercase transition"
                              >
                                Open Quote
                              </button>
                              {r.product_id && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleOpenProduct(r.product_id); }}
                                  className="px-2 py-1 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:text-white rounded text-[8.5px] font-bold uppercase transition"
                                >
                                  Open Prod
                                </button>
                              )}
                              {opposingPartyId && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleOpenParty(opposingPartyId); }}
                                  className="px-2 py-1 bg-slate-950 border border-slate-800 hover:border-slate-700 hover:text-white rounded text-[8.5px] font-bold uppercase transition"
                                >
                                  Open Party
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Accordion 2: Fuzzy Suggestions match linker */}
        <div className="flex flex-col">
          <button 
            onClick={() => setSuggestionsExpanded(!suggestionsExpanded)}
            className="w-full px-4 py-3 bg-slate-900/20 hover:bg-slate-900/45 flex items-center justify-between transition"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Sparkles className="w-4 h-4 text-purple-400 animate-pulse" />
              Fuzzy Match Row Linker
            </div>
            {suggestionsExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
          </button>

          {suggestionsExpanded && (
            <div className="p-4 bg-slate-950/20 space-y-3">
              <p className="text-[10px] text-slate-450 leading-relaxed">
                Select a line item below to view matching suggestions from the database.
              </p>

              <div className="space-y-2">
                {tableItems.map((item: any, idx: number) => {
                  const name = item.product_name || "Empty Item";
                  const qodataDbId = item.id ? item.id : null;

                  return (
                    <div key={item.id || idx} className="space-y-1.5">
                      <button
                        onClick={() => {
                          if (qodataDbId) {
                            handleSelectRow(item.id, qodataDbId);
                          } else {
                            alert("Please save the quotation first to query suggestions.");
                          }
                        }}
                        className={`w-full text-left p-2.5 rounded-lg border transition text-xs flex justify-between items-center ${
                          selectedRowId === item.id 
                            ? 'bg-blue-600/10 border-blue-500 text-blue-300' 
                            : 'bg-slate-950/40 border-slate-850 text-slate-300 hover:border-slate-800'
                        }`}
                      >
                        <div className="truncate pr-2 font-medium">
                          {idx + 1}. {name}
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                      </button>

                      {selectedRowId === item.id && (
                        <div className="pl-3 border-l-2 border-blue-600 py-1 space-y-2">
                          {/* Advanced Search Fallback */}
                          <div className="flex gap-1.5 mb-2">
                            <input 
                              type="text" 
                              placeholder="Advanced Product Search (Global)..." 
                              className="flex-1 bg-slate-950 border border-slate-800 rounded px-2 py-1.5 text-[10px] text-white focus:outline-none focus:border-blue-500 transition"
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  handleAdvancedSearch(item.id, qodataDbId, e.currentTarget.value);
                                }
                              }}
                            />
                            <button 
                              onClick={(e) => {
                                const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                handleAdvancedSearch(item.id, qodataDbId, input.value);
                              }}
                              className="px-2.5 bg-blue-600 hover:bg-blue-500 rounded text-[10px] font-bold text-white transition tracking-wide"
                            >
                              Search
                            </button>
                          </div>

                          {!suggestions[item.id] || suggestions[item.id].length === 0 ? (
                            <div className="text-[10px] text-slate-500 italic py-1">
                              No match suggestions found. Try Advanced Search above.
                            </div>
                          ) : (
                            suggestions[item.id].map((s: any, sIdx: number) => (
                              <div key={sIdx} className="p-2.5 bg-slate-950/70 border border-slate-850 rounded-lg space-y-1.5">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <div className="text-[10px] font-bold text-white truncate max-w-[160px]">
                                      {s.purchase_quotation_no}
                                    </div>
                                    <div className="text-[8px] text-slate-500 truncate max-w-[160px]">
                                      Vendor: {s.purchase_party_name}
                                    </div>
                                  </div>
                                  <span className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded font-mono ${
                                    s.match_score >= 80 ? 'bg-emerald-500/15 text-emerald-450' : 'bg-amber-500/15 text-amber-450'
                                  }`}>
                                    Score: {s.match_score}%
                                  </span>
                                </div>

                                <div className="text-[9px] text-slate-350 border-t border-slate-900 pt-1 flex justify-between">
                                  <span>{s.product_name}</span>
                                  <span className="font-mono">Rate: ₹{s.rate}</span>
                                </div>

                                <div className="flex gap-1.5 mt-1.5">
                                  <button
                                    onClick={() => handleLinkItem(s.purchase_qodata_id, qodataDbId, item.id)}
                                    className="flex-1 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[9px] font-bold uppercase tracking-wider transition active:scale-95 text-center"
                                  >
                                    Link
                                  </button>
                                  <button
                                    onClick={() => handleRejectItem(s.purchase_qodata_id, qodataDbId, item.id)}
                                    className="py-1 px-2.5 bg-slate-900 hover:bg-red-500/10 hover:text-red-400 border border-slate-800 hover:border-red-500/20 text-slate-400 rounded text-[9px] font-bold uppercase tracking-wider transition active:scale-95 text-center"
                                  >
                                    Reject
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Accordion 3: Associated Files */}
        <div className="flex flex-col">
          <button 
            onClick={() => setFilesExpanded(!filesExpanded)}
            className="w-full px-4 py-3 bg-slate-900/20 hover:bg-slate-900/45 flex items-center justify-between transition"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Folder className="w-4 h-4 text-cyan-400" />
              Related Documents & Files
            </div>
            {filesExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
          </button>

          {filesExpanded && (
            <div className="p-4 bg-slate-950/20 space-y-3">
              {activeQuotation.uploaded_files && activeQuotation.uploaded_files.length > 0 ? (
                <div className="space-y-2">
                  {activeQuotation.uploaded_files.map((file: any) => (
                    <div key={file.id} className="p-3 bg-slate-950/40 border border-slate-850 rounded-xl flex justify-between items-center">
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-semibold text-slate-200 truncate" title={file.filename}>
                          {file.filename}
                        </div>
                        <div className="text-[9px] text-slate-500 font-mono">
                          Uploaded: {new Date(file.upload_date).toLocaleDateString()}
                        </div>
                      </div>
                      
                      <button
                        onClick={() => {
                          const url = api.getUploadedFileUrl(file.id);
                          setPreviewFileUrl(url, file.filename);
                        }}
                        className="p-1.5 bg-blue-600/10 hover:bg-blue-650 text-blue-400 hover:text-white rounded-lg transition"
                        title="Preview Document Inline"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-xs text-slate-500 italic">
                  No attachments linked to this quote.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Accordion 4: Timeline activity */}
        <div className="flex flex-col">
          <button 
            onClick={() => setTimelineExpanded(!timelineExpanded)}
            className="w-full px-4 py-3 bg-slate-900/20 hover:bg-slate-900/45 flex items-center justify-between transition"
          >
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Calendar className="w-4 h-4 text-emerald-400" />
              Audit Activity Timeline
            </div>
            {timelineExpanded ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
          </button>

          {timelineExpanded && (
            <div className="p-4 bg-slate-950/20">
              {timelineEvents.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500 italic">
                  No timeline logs.
                </div>
              ) : (
                <div className="relative pl-4 border-l border-slate-800 space-y-4 py-1">
                  {timelineEvents.map((ev, idx) => (
                    <div key={ev.id || idx} className="relative">
                      <div className="absolute top-1 -left-[21px] w-2.5 h-2.5 rounded-full bg-blue-500 border border-slate-900 shadow-glow"></div>
                      
                      <div className="space-y-0.5">
                        <div className="text-[9px] font-bold text-slate-300 uppercase tracking-wide">
                          {ev.event_type.replace('_', ' ')}
                        </div>
                        <div className="text-xs text-slate-450 leading-normal">
                          {ev.description}
                        </div>
                        <div className="text-[8px] text-slate-500 font-mono">
                          {new Date(ev.created_date).toLocaleDateString()} at {new Date(ev.created_date).toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      {/* PDF/Excel preview frame overlay */}
      {previewFileUrl && (
        <div className="h-[280px] shrink-0 border-t border-slate-800 bg-slate-950 flex flex-col overflow-hidden">
          <div className="h-8 shrink-0 bg-slate-900 border-b border-slate-800 px-3 flex items-center justify-between">
            <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-400 truncate pr-2">
              Preview: {previewFilename}
            </span>
            <button
              onClick={() => setPreviewFileUrl(null, null)}
              className="text-slate-400 hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 bg-slate-900 relative">
            <iframe
              src={previewFileUrl}
              className="w-full h-full border-0"
              title="File Preview"
            />
          </div>
        </div>
      )}

    </div>
  );
};
