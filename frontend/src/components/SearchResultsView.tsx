import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/store';
import { api } from '../services/api';
import { Users, FileText, FileSpreadsheet, Database, Search, X, Loader2 } from 'lucide-react';

interface SearchResultsViewProps {
  onNavigateToEditor: () => void;
}

export const SearchResultsView: React.FC<SearchResultsViewProps> = ({ onNavigateToEditor }) => {
  const globalSearchQuery = useAppStore(state => state.globalSearchQuery);
  const setGlobalSearchQuery = useAppStore(state => state.setGlobalSearchQuery);
  const globalSearchResults = useAppStore(state => state.globalSearchResults);
  const setGlobalSearchResults = useAppStore(state => state.setGlobalSearchResults);
  
  const setSelectedPartyProfile = useAppStore(state => state.setSelectedPartyProfile);
  const setSelectedProductProfile = useAppStore(state => state.setSelectedProductProfile);
  const setSelectedQuotationProfile = useAppStore(state => state.setSelectedQuotationProfile);
  const setPreviewFileUrl = useAppStore(state => state.setPreviewFileUrl);

  const [localSearch, setLocalSearch] = useState(globalSearchQuery || '');
  const [loading, setLoading] = useState(false);

  const triggerSearch = async (val: string) => {
    setGlobalSearchQuery(val);
    if (!val.trim()) {
      setGlobalSearchResults(null);
      return;
    }
    try {
      setLoading(true);
      const res = await api.globalSearch(val);
      setGlobalSearchResults(res);
    } catch (err) {
      console.error("Global search error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Sync local search state with store on mount
  useEffect(() => {
    setLocalSearch(globalSearchQuery);
  }, [globalSearchQuery]);

  const handleClear = () => {
    setLocalSearch('');
    setGlobalSearchQuery('');
    setGlobalSearchResults(null);
  };

  const handleLoadSavedDoc = async (qoid: number) => {
    try {
      useAppStore.setState({ isLoading: true });
      const qDoc = await api.getQuotation(qoid);
      setSelectedQuotationProfile(qDoc);
    } catch (err: any) {
      alert("Failed to load quotation: " + err.message);
    } finally {
      useAppStore.setState({ isLoading: false });
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-8 bg-slate-950 text-slate-100 font-sans space-y-6 h-full flex flex-col">
      {/* Title */}
      <div className="shrink-0">
        <h1 className="text-xl font-outfit font-extrabold text-white flex items-center gap-2 uppercase tracking-wide">
          <Search className="w-5 h-5 text-blue-500" />
          CRM Global Search Engine
        </h1>
        <p className="text-[10px] text-slate-500 mt-1">
          Search across customer/vendor accounts, quotation ledger records, products, and raw attachments database
        </p>
      </div>

      {/* Standalone Search Input Box */}
      <div className="relative w-full max-w-2xl shrink-0">
        <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
          <Search className="h-4.5 w-4.5 text-slate-550" />
        </span>
        <input
          type="text"
          value={localSearch}
          onChange={(e) => {
            setLocalSearch(e.target.value);
            triggerSearch(e.target.value);
          }}
          placeholder="Search e.g. 'GLA University', 'CP Plus Cam', 'SQ-001'..."
          className="block w-full pl-11 pr-10 py-3 border border-slate-800 rounded-2xl bg-slate-900/60 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 text-xs transition font-semibold"
        />
        {localSearch && (
          <button
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs text-slate-500 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Results grid */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {loading ? (
          <div className="flex items-center justify-center h-48 text-xs text-slate-500 italic">
            <Loader2 className="w-6 h-6 animate-spin text-blue-500 mr-2" />
            Querying CRM registries...
          </div>
        ) : !localSearch.trim() ? (
          <div className="flex flex-col items-center justify-center h-48 text-xs text-slate-600 italic">
            <Search className="w-8 h-8 text-slate-700 mb-2" />
            Enter search query above to browse master registries
          </div>
        ) : !globalSearchResults ? (
          <div className="text-xs text-slate-500 italic">No results fetched.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pb-12 animate-fadeIn">
            
            {/* Columns 1: Parties */}
            <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-850 pb-2 shrink-0">
                <Users className="w-4 h-4 text-blue-400" />
                <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-300">
                  Parties & Accounts ({globalSearchResults.parties?.length || 0})
                </h2>
              </div>
              <div className="space-y-2 overflow-y-auto max-h-[400px]">
                {(!globalSearchResults.parties || globalSearchResults.parties.length === 0) ? (
                  <div className="text-xs text-slate-650 italic py-2">No matching accounts.</div>
                ) : (
                  globalSearchResults.parties.map((p: any) => (
                    <div 
                      key={p.id} 
                      onClick={async () => {
                        useAppStore.setState({ isLoading: true });
                        try {
                          const profile = await api.getCustomerProfile(p.id);
                          setSelectedPartyProfile(profile);
                        } catch (err: any) {
                          alert(err.message);
                        } finally {
                          useAppStore.setState({ isLoading: false });
                        }
                      }}
                      className="p-3 bg-slate-950/80 border border-slate-855 rounded-xl hover:border-blue-500 transition cursor-pointer flex flex-col justify-between"
                    >
                      <span className="font-bold text-white text-xs truncate">{p.name}</span>
                      <span className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded font-mono uppercase w-fit mt-2 ${
                        p.is_vendor === 1 ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                      }`}>
                        {p.is_vendor === 1 ? 'Vendor' : 'Customer'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Columns 2: Purchase Quotations */}
            <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-850 pb-2 shrink-0">
                <FileText className="w-4 h-4 text-amber-400" />
                <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-300">
                  Purchase Quotes ({globalSearchResults.quotations?.filter((q: any) => q.quotation_type === 'purchase').length || 0})
                </h2>
              </div>
              <div className="space-y-2 overflow-y-auto max-h-[400px]">
                {globalSearchResults.quotations?.filter((q: any) => q.quotation_type === 'purchase').length === 0 ? (
                  <div className="text-xs text-slate-655 italic py-2">No matching purchase quotes.</div>
                ) : (
                  globalSearchResults.quotations?.filter((q: any) => q.quotation_type === 'purchase').map((q: any) => (
                    <div 
                      key={q.id}
                      onClick={() => handleLoadSavedDoc(q.id)}
                      className="p-3 bg-slate-950/80 border border-slate-855 rounded-xl hover:border-blue-500 transition cursor-pointer flex flex-col"
                    >
                      <span className="font-mono font-bold text-amber-455 text-xs">{q.quotation_number}</span>
                      <span className="text-[10px] text-slate-355 mt-1 truncate">{q.quot_name || q.subject}</span>
                      <span className="text-[9px] text-slate-500 mt-1 font-mono font-bold">Total: ₹{q.grand_total.toLocaleString('en-IN')}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Columns 3: Sales Quotations */}
            <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-850 pb-2 shrink-0">
                <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-300">
                  Sales Quotes ({globalSearchResults.quotations?.filter((q: any) => q.quotation_type !== 'purchase').length || 0})
                </h2>
              </div>
              <div className="space-y-2 overflow-y-auto max-h-[400px]">
                {globalSearchResults.quotations?.filter((q: any) => q.quotation_type !== 'purchase').length === 0 ? (
                  <div className="text-xs text-slate-655 italic py-2">No matching sales quotes.</div>
                ) : (
                  globalSearchResults.quotations?.filter((q: any) => q.quotation_type !== 'purchase').map((q: any) => (
                    <div 
                      key={q.id}
                      onClick={() => handleLoadSavedDoc(q.id)}
                      className="p-3 bg-slate-950/80 border border-slate-855 rounded-xl hover:border-blue-500 transition cursor-pointer flex flex-col"
                    >
                      <span className="font-mono font-bold text-emerald-455 text-xs">{q.quotation_number}</span>
                      <span className="text-[10px] text-slate-355 mt-1 truncate">{q.quot_name || q.subject}</span>
                      <span className="text-[9px] text-slate-500 mt-1 font-mono font-bold">Total: ₹{q.grand_total.toLocaleString('en-IN')}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Columns 4: Products */}
            <div className="bg-slate-900/40 border border-slate-850 p-5 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-850 pb-2 shrink-0">
                <Database className="w-4 h-4 text-purple-400" />
                <h2 className="text-xs font-extrabold uppercase tracking-widest text-slate-300">
                  Products ({globalSearchResults.products?.length || 0})
                </h2>
              </div>
              <div className="space-y-2 overflow-y-auto max-h-[400px]">
                {(!globalSearchResults.products || globalSearchResults.products.length === 0) ? (
                  <div className="text-xs text-slate-655 italic py-2">No matching products.</div>
                ) : (
                  globalSearchResults.products.map((p: any) => (
                    <div 
                      key={p.id}
                      onClick={async () => {
                        useAppStore.setState({ isLoading: true });
                        try {
                          const prof = await api.getProductProfile(p.id);
                          setSelectedProductProfile(prof);
                        } catch (err: any) {
                          alert(err.message);
                        } finally {
                          useAppStore.setState({ isLoading: false });
                        }
                      }}
                      className="p-3 bg-slate-950/80 border border-slate-855 rounded-xl hover:border-blue-500 transition cursor-pointer flex flex-col"
                    >
                      <span className="font-bold text-white text-xs truncate">{p.name}</span>
                      <span className="text-[9px] text-slate-500 mt-1">Brand: {p.brand || 'General'} &bull; Model: {p.model_no || '—'}</span>
                      <span className="text-[10px] text-blue-400 mt-2 font-mono font-bold">₹{p.price.toLocaleString('en-IN')}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
};
export default SearchResultsView;
