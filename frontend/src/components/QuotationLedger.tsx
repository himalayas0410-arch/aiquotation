import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/store';
import { api } from '../services/api';
import { 
  FileText, FileSpreadsheet, Search, Calendar, Users, 
  Database, RefreshCw, Filter, BookOpen, Link, ArrowRight, Edit3, X,
  FileCode, CheckCircle, Clock 
} from 'lucide-react';

interface QuotationLedgerProps {
  onNavigateToEditor: () => void;
}

export const QuotationLedger: React.FC<QuotationLedgerProps> = ({ onNavigateToEditor }) => {
  const setSelectedQuotationProfile = useAppStore(state => state.selectedQuotationProfile);
  const setSelectedQuotationProfileStore = useAppStore(state => state.setSelectedQuotationProfile);
  const setActiveQuotation = useAppStore(state => state.setActiveQuotation);
  const setLoading = useAppStore(state => state.setLoading);
  
  // Ledger data and KPIs
  const [records, setRecords] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>({
    total_sales_value: 0,
    total_purchase_value: 0,
    linked_quotations: 0,
    unlinked_purchase_quotations: 0
  });

  // Top Tab State
  const [activeTab, setActiveTab] = useState<'all' | 'purchase' | 'sales' | 'linked' | 'unlinked'>('all');

  // Filters State
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [partyName, setPartyName] = useState('');
  const [productName, setProductName] = useState('');
  const [amountMin, setAmountMin] = useState('');
  const [amountMax, setAmountMax] = useState('');

  const loadLedger = async () => {
    try {
      setLoading(true);
      const filters: any = {};
      if (dateStart) filters.date_start = dateStart;
      if (dateEnd) filters.date_end = dateEnd;
      if (partyName) filters.party_name = partyName;
      if (productName) filters.product_name = productName;
      if (amountMin) filters.amount_min = parseFloat(amountMin);
      if (amountMax) filters.amount_max = parseFloat(amountMax);

      const res = await api.getQuotationLedger(filters);
      setRecords(res.records || []);
      setKpis(res.kpis || {
        total_sales_value: 0,
        total_purchase_value: 0,
        linked_quotations: 0,
        unlinked_purchase_quotations: 0
      });
    } catch (err: any) {
      console.error("Failed to load ledger:", err);
      alert("Error loading ledger: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLedger();
  }, [dateStart, dateEnd]); // auto load on date changes

  const handleClearFilters = () => {
    setDateStart('');
    setDateEnd('');
    setPartyName('');
    setProductName('');
    setAmountMin('');
    setAmountMax('');
    setActiveTab('all');
    setTimeout(() => loadLedger(), 50);
  };

  const handleOpenWorkspace = async (qoid: number) => {
    try {
      setLoading(true);
      const qDoc = await api.getQuotation(qoid);
      setSelectedQuotationProfileStore(qDoc);
    } catch (err: any) {
      alert("Failed to load quotation details: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditQuotation = async (e: React.MouseEvent, qoid: number) => {
    e.stopPropagation();
    try {
      setLoading(true);
      const qDoc = await api.getQuotation(qoid);
      setActiveQuotation(qDoc);
      onNavigateToEditor();
    } catch (err: any) {
      alert("Failed to open editor: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Filter records based on selected Tab
  const filteredRecords = records.filter(r => {
    if (activeTab === 'all') return true;
    if (activeTab === 'purchase') return r.quotation_type === 'purchase';
    if (activeTab === 'sales') return r.quotation_type === 'sales';
    if (activeTab === 'linked') return r.linked_quotes && r.linked_quotes.length > 0;
    if (activeTab === 'unlinked') return !r.linked_quotes || r.linked_quotes.length === 0;
    return true;
  });

  return (
    <div className="space-y-6 animate-fadeIn text-slate-100 font-sans h-full flex flex-col overflow-y-auto pb-12">
      
      {/* Title & Header */}
      <div className="flex justify-between items-center border-b border-slate-850 pb-4 shrink-0">
        <div>
          <h1 className="text-xl font-outfit font-extrabold text-white flex items-center gap-2 uppercase tracking-wide">
            <BookOpen className="w-5 h-5 text-blue-500" />
            Quotations Ledger
          </h1>
          <p className="text-[10px] text-slate-500 mt-1">
            CRM database register detailing all purchase estimates, sales quotes, and linkage status
          </p>
        </div>
        <button
          onClick={loadLedger}
          className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 transition text-slate-400 hover:text-white"
          title="Reload Ledger"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 shrink-0">
        <div className="bg-slate-900/60 border border-slate-850 p-4.5 rounded-2xl relative overflow-hidden shadow-lg">
          <div className="absolute top-0 left-0 h-1 w-full bg-blue-550" />
          <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500">Total Sales Value</span>
          <div className="text-lg font-mono font-extrabold text-blue-400 mt-1">
            ₹{kpis.total_sales_value?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-850 p-4.5 rounded-2xl relative overflow-hidden shadow-lg">
          <div className="absolute top-0 left-0 h-1 w-full bg-amber-550" />
          <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500">Total Purchase Value</span>
          <div className="text-lg font-mono font-extrabold text-amber-400 mt-1">
            ₹{kpis.total_purchase_value?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-850 p-4.5 rounded-2xl relative overflow-hidden shadow-lg">
          <div className="absolute top-0 left-0 h-1 w-full bg-emerald-555" />
          <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500">Linked Quotations</span>
          <div className="text-lg font-mono font-extrabold text-emerald-400 mt-1">
            {kpis.linked_quotations} Linked
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-850 p-4.5 rounded-2xl relative overflow-hidden shadow-lg">
          <div className="absolute top-0 left-0 h-1 w-full bg-slate-650" />
          <span className="text-[9px] uppercase font-extrabold tracking-widest text-slate-500">Unlinked Purchases</span>
          <div className="text-lg font-mono font-extrabold text-slate-350 mt-1">
            {kpis.unlinked_purchase_quotations} Queue
          </div>
        </div>
      </div>

      {/* Filter Tabs Navigation */}
      <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-850/80 w-fit shrink-0">
        {[
          { id: 'all', label: 'All Quotes' },
          { id: 'purchase', label: 'Purchase Quotes' },
          { id: 'sales', label: 'Sales Quotes' },
          { id: 'linked', label: 'Linked Quotes' },
          { id: 'unlinked', label: 'Unlinked Quotes' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-lg text-xs font-bold tracking-wide transition uppercase ${
              activeTab === tab.id ? 'bg-blue-650 text-white' : 'text-slate-500 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Ledger Content Split: Filters + Records */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 min-h-0">
        
        {/* Filters Sidebar Pane */}
        <div className="bg-slate-900/40 border border-slate-855 rounded-2xl p-5 space-y-4 shrink-0 h-fit">
          <div className="flex items-center justify-between border-b border-slate-850 pb-2">
            <h3 className="text-xs uppercase font-extrabold text-slate-300 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-blue-400" />
              Ledger Filters
            </h3>
            <button
              onClick={handleClearFilters}
              className="text-[9px] uppercase font-bold text-red-400 hover:text-red-300 transition"
            >
              Clear All
            </button>
          </div>

          {/* Party Search */}
          <div className="space-y-1.5">
            <label className="text-[9px] uppercase font-extrabold text-slate-500 tracking-wider">Party / Account Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                <Users className="w-3.5 h-3.5 text-slate-500" />
              </span>
              <input
                type="text"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="Search party..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none"
              />
            </div>
          </div>

          {/* Product Keyword */}
          <div className="space-y-1.5">
            <label className="text-[9px] uppercase font-extrabold text-slate-500 tracking-wider">Product / Item Keyword</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                <Database className="w-3.5 h-3.5 text-slate-500" />
              </span>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Item keyword..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none"
              />
            </div>
          </div>

          {/* Date range */}
          <div className="space-y-1.5">
            <label className="text-[9px] uppercase font-extrabold text-slate-500 tracking-wider">Date Window</label>
            <div className="space-y-2">
              <input
                type="date"
                value={dateStart}
                onChange={(e) => setDateStart(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
              />
              <input
                type="date"
                value={dateEnd}
                onChange={(e) => setDateEnd(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
              />
            </div>
          </div>

          {/* Amount range */}
          <div className="space-y-1.5">
            <label className="text-[9px] uppercase font-extrabold text-slate-550 tracking-wider">Amount Range (₹)</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={amountMin}
                onChange={(e) => setAmountMin(e.target.value)}
                placeholder="Min"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-1.5 text-[10px] text-slate-200 text-center"
              />
              <input
                type="number"
                value={amountMax}
                onChange={(e) => setAmountMax(e.target.value)}
                placeholder="Max"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-1.5 text-[10px] text-slate-200 text-center"
              />
            </div>
          </div>

          <button
            onClick={loadLedger}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-2 text-xs font-bold uppercase tracking-wider transition active:scale-95 flex items-center justify-center gap-1 shadow-glow"
          >
            <Search className="w-3.5 h-3.5" />
            Apply Filters
          </button>
        </div>

        {/* Ledger Grid */}
        <div className="lg:col-span-3 bg-slate-900/20 border border-slate-855 rounded-2xl overflow-hidden flex flex-col min-h-0">
          <div className="overflow-y-auto flex-1">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-855 bg-slate-900/40 text-[9px] uppercase font-extrabold text-slate-400 tracking-wider sticky top-0 z-10">
                  <th className="py-3 px-4">Quotation No.</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Party / Account</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Amount (₹)</th>
                  <th className="py-3 px-4 text-center">Products Count</th>
                  <th className="py-3 px-4">Linked Quotations</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850/60">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-500 italic">
                      No quotations match the active registry filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => handleOpenWorkspace(r.id)}
                      className="hover:bg-slate-900/35 transition cursor-pointer group"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-white group-hover:text-blue-400 transition">
                        {r.quotation_number}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded font-mono uppercase ${
                          r.quotation_type === 'purchase'
                            ? 'bg-amber-500/10 border border-amber-500/20 text-amber-450'
                            : 'bg-blue-500/10 border border-blue-500/20 text-blue-450'
                        }`}>
                          {r.quotation_type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-medium text-slate-200 max-w-[120px] truncate">
                        {r.party_name}
                      </td>
                      <td className="py-3 px-4 text-[10px] text-slate-500 font-mono">
                        {r.date ? new Date(r.date).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-white">
                        ₹{r.grand_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-350">
                        {r.product_count}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {r.linked_quotes && r.linked_quotes.length > 0 ? (
                            r.linked_quotes.map((l: any) => (
                              <button
                                key={l.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenWorkspace(l.id);
                                }}
                                className="text-[8px] font-bold px-1.5 py-0.5 bg-slate-950 border border-slate-805 hover:border-blue-500/40 rounded font-mono text-slate-400 hover:text-white flex items-center gap-1 transition"
                              >
                                <Link className="w-2 h-2 text-slate-550" />
                                {l.quotation_number}
                              </button>
                            ))
                          ) : (
                            <span className="text-[9px] text-slate-600 italic">Unlinked</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded font-mono uppercase border ${
                          r.status === 'finalized'
                            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-450'
                            : 'bg-slate-800 border-slate-700 text-slate-500'
                        }`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={(e) => handleEditQuotation(e, r.id)}
                          className="p-1 bg-slate-950 border border-slate-800 hover:border-blue-500/30 hover:bg-blue-600/5 rounded-lg text-slate-400 hover:text-white transition active:scale-95"
                          title="Open in Editor"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-blue-450" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
};
export default QuotationLedger;
