import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/store';
import { api } from '../services/api';
import { 
  X, Tag, DollarSign, Database, Calendar, 
  ArrowUpRight, ArrowDownRight, Archive, Users, FileText, FileSpreadsheet,
  Search, RefreshCw, Plus, Upload, Loader2, Info, Settings, Link, Edit2
} from 'lucide-react';

interface ProductProfileProps {
  onNavigateToEditor?: () => void;
}

export const ProductProfile: React.FC<ProductProfileProps> = ({ onNavigateToEditor }) => {
  const profile = useAppStore(state => state.selectedProductProfile);
  const setSelectedProductProfile = useAppStore(state => state.setSelectedProductProfile);
  const setSelectedPartyProfile = useAppStore(state => state.setSelectedPartyProfile);
  const setSelectedQuotationProfile = useAppStore(state => state.setSelectedQuotationProfile);

  // Listing state
  const [productsList, setProductsList] = useState<any[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [search, setSearch] = useState('');

  // Profile tabs state
  const [activeTab, setActiveTab] = useState<'overview' | 'purchase' | 'sales' | 'vendors' | 'customers' | 'files'>('overview');

  // Add Product Form State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdBrand, setNewProdBrand] = useState('');
  const [newProdModel, setNewProdModel] = useState('');
  const [newProdHsn, setNewProdHsn] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdGst, setNewProdGst] = useState('18');
  const [newProdCategory, setNewProdCategory] = useState('General');
  const [newProdSpecs, setNewProdSpecs] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Import excel state
  const [importMessage, setImportMessage] = useState('');
  const [isImporting, setIsImporting] = useState(false);

  const fetchProducts = async () => {
    try {
      setLoadingList(true);
      const data = await api.getProducts(search);
      setProductsList(data || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (!profile) {
      fetchProducts();
    }
  }, [profile, search]);

  const handleOpenProductProfile = async (id: number) => {
    try {
      useAppStore.setState({ isLoading: true });
      const p = await api.getProductProfile(id);
      setSelectedProductProfile(p);
      setActiveTab('overview');
    } catch (err: any) {
      alert("Failed to load product profile: " + err.message);
    } finally {
      useAppStore.setState({ isLoading: false });
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;

    try {
      setIsSubmitting(true);
      const payload = {
        name: newProdName,
        brand: newProdBrand,
        hsn: newProdHsn,
        price: parseFloat(newProdPrice) || 0.0,
        gst: parseFloat(newProdGst) || 18.0,
        category: newProdCategory,
        description_template: newProdSpecs,
        model_no: newProdModel,
        stock: 0
      };

      await api.createProduct(payload);
      alert("Product cataloged successfully!");
      setShowAddModal(false);

      // Reset
      setNewProdName('');
      setNewProdBrand('');
      setNewProdModel('');
      setNewProdHsn('');
      setNewProdPrice('');
      setNewProdGst('18');
      setNewProdCategory('General');
      setNewProdSpecs('');

      fetchProducts();
    } catch (err: any) {
      alert("Failed to save product: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    setIsImporting(true);
    setImportMessage("Processing catalog sheet...");
    
    try {
      const res = await api.importProductsExcel(file);
      setImportMessage(res.message);
      fetchProducts();
    } catch (err: any) {
      setImportMessage(`Error: ${err.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleOpenQuotation = async (qoid: number) => {
    try {
      useAppStore.setState({ isLoading: true });
      const qDoc = await api.getQuotation(qoid);
      setSelectedQuotationProfile(qDoc);
      setSelectedProductProfile(null);
    } catch (err: any) {
      alert("Failed to load quote: " + err.message);
    } finally {
      useAppStore.setState({ isLoading: false });
    }
  };

  const handleOpenPartyProfileByName = async (name: string) => {
    try {
      useAppStore.setState({ isLoading: true });
      const searchRes = await api.globalSearch(name);
      const match = searchRes.parties.find((p: any) => p.name.toLowerCase() === name.toLowerCase());
      if (match) {
        const fullProfile = await api.getCustomerProfile(match.id);
        setSelectedPartyProfile(fullProfile);
        setSelectedProductProfile(null);
      } else {
        alert(`Could not find profile for "${name}".`);
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      useAppStore.setState({ isLoading: false });
    }
  };

  // --- RENDER CODE ───

  if (profile) {
    const distinctVendors = Array.from(new Set(profile.recent_purchases?.map((p: any) => p.vendor_name) || []));
    const distinctCustomers = Array.from(new Set(profile.recent_sales?.map((s: any) => s.customer_name) || []));

    return (
      <div className="flex flex-col h-full bg-slate-955 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-slate-200">
        {/* Header */}
        <div className="bg-slate-900 border-b border-slate-800 p-6 flex justify-between items-start shrink-0">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-tr from-blue-600 to-indigo-650 text-white rounded-2xl shadow-glow">
              <Archive className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-outfit font-extrabold text-white">{profile.name}</h1>
              <div className="text-xs text-slate-450 mt-1 flex flex-wrap gap-x-4">
                {profile.brand && <span>Brand: <span className="text-slate-300 font-semibold">{profile.brand}</span></span>}
                {profile.model_no && <span>Model: <span className="text-slate-300 font-semibold">{profile.model_no}</span></span>}
                {profile.hsn && <span>HSN Code: <span className="text-slate-300 font-semibold">{profile.hsn}</span></span>}
                <span>GST: <span className="text-slate-300 font-semibold">{profile.gst}%</span></span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setSelectedProductProfile(null)}
            className="p-2 hover:bg-slate-800 text-slate-450 hover:text-white rounded-xl transition"
            title="Back to Catalog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats Summary cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6 shrink-0 bg-slate-950/20">
          <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-2xl">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Standard Catalog Price</span>
            <div className="text-xl font-extrabold text-blue-400 mt-1">₹{profile.price?.toLocaleString('en-IN') || 0}</div>
            <span className="text-[9px] text-slate-450 mt-1">Unit selling price template</span>
          </div>

          <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-2xl">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Opening Stock</span>
            <div className="text-xl font-extrabold text-white mt-1">{profile.stock || 0} Units</div>
            <span className="text-[9px] text-slate-455 mt-1">Warehouse balance count</span>
          </div>

          <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-2xl">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Sales Usage</span>
            <div className="text-xl font-extrabold text-emerald-400 mt-1">{profile.recent_sales?.length || 0} Times</div>
            <span className="text-[9px] text-slate-455 mt-1">Invoiced in client proposals</span>
          </div>
        </div>

        {/* Tabs navigation */}
        <div className="px-6 border-b border-slate-850 bg-slate-900/20 flex shrink-0 gap-6 text-xs uppercase font-extrabold tracking-wider">
          {['overview', 'purchase', 'sales', 'vendors', 'customers'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`py-3.5 border-b-2 transition ${
                activeTab === tab ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab === 'purchase' ? 'Purchase Quotes' : tab === 'sales' ? 'Sales Quotes' : tab}
            </button>
          ))}
        </div>

        {/* Tab content panel */}
        <div className="flex-1 overflow-y-auto p-6 min-h-0">
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Technical Datasheet Specifications</span>
              <p className="text-xs text-slate-350 bg-slate-950 p-4 rounded-xl border border-slate-850 font-mono whitespace-pre-line leading-relaxed">
                {profile.specs || 'No specification notes defined for this product.'}
              </p>
            </div>
          )}

          {activeTab === 'purchase' && (
            <div className="space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Purchase quotation history</span>
              {(!profile.recent_purchases || profile.recent_purchases.length === 0) ? (
                <div className="text-center py-6 text-xs text-slate-500 italic">No vendor quotation records.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profile.recent_purchases.map((p: any, idx: number) => (
                    <div key={idx} onClick={() => handleOpenQuotation(p.qoid)} className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl hover:border-blue-500 cursor-pointer transition">
                      <span className="font-mono font-bold text-amber-400 text-xs">{p.quotation_no}</span>
                      <div className="text-[10px] text-slate-400 mt-1 truncate">Supplier: {p.vendor_name}</div>
                      <div className="flex justify-between font-mono text-[10px] mt-2 pt-2 border-t border-slate-950 text-slate-500">
                        <span>Qty: {p.qty}</span>
                        <span className="text-white font-bold">Rate: ₹{p.rate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'sales' && (
            <div className="space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Sales quotation history</span>
              {(!profile.recent_sales || profile.recent_sales.length === 0) ? (
                <div className="text-center py-6 text-xs text-slate-500 italic">No client sales quotation records.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profile.recent_sales.map((s: any, idx: number) => (
                    <div key={idx} onClick={() => handleOpenQuotation(s.qoid)} className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl hover:border-blue-500 cursor-pointer transition">
                      <span className="font-mono font-bold text-emerald-450 text-xs">{s.quotation_no}</span>
                      <div className="text-[10px] text-slate-400 mt-1 truncate">Client: {s.customer_name}</div>
                      <div className="flex justify-between font-mono text-[10px] mt-2 pt-2 border-t border-slate-950 text-slate-500">
                        <span>Qty: {s.qty}</span>
                        <span className="text-white font-bold">Rate: ₹{s.rate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'vendors' && (
            <div className="space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">OEM suppliers directory</span>
              {distinctVendors.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500 italic">No supplier relationships logged.</div>
              ) : (
                <div className="space-y-2">
                  {distinctVendors.map((v: any, idx: number) => (
                    <div key={idx} onClick={() => handleOpenPartyProfileByName(v)} className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl hover:border-blue-500 cursor-pointer transition flex justify-between items-center">
                      <span className="font-bold text-slate-200 text-xs">{v}</span>
                      <span className="text-[9px] text-slate-500">View supplier profile &rarr;</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Client buyer accounts</span>
              {distinctCustomers.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500 italic">No client sales relationships logged.</div>
              ) : (
                <div className="space-y-2">
                  {distinctCustomers.map((c: any, idx: number) => (
                    <div key={idx} onClick={() => handleOpenPartyProfileByName(c)} className="p-3 bg-slate-900/40 border border-slate-850 rounded-xl hover:border-blue-500 cursor-pointer transition flex justify-between items-center">
                      <span className="font-bold text-slate-200 text-xs">{c}</span>
                      <span className="text-[9px] text-slate-500">View customer profile &rarr;</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn text-slate-100 font-sans h-full flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-850 pb-4 shrink-0">
        <div>
          <h1 className="text-xl font-outfit font-extrabold text-white flex items-center gap-2 uppercase tracking-wide">
            <Archive className="w-5 h-5 text-blue-500" />
            Products Registry
          </h1>
          <p className="text-[10px] text-slate-500 mt-1">
            Browse, manage, and batch-import products catalog specs and standard costs
          </p>
        </div>

        <div className="flex gap-2">
          {/* File input for import */}
          <label className="border border-slate-800 hover:border-slate-700 bg-slate-900 text-slate-300 font-bold text-xs px-4 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-4 h-4 text-blue-400" />
            {isImporting ? "Importing..." : "Import Products"}
            <input type="file" className="hidden" accept=".xlsx,.xls,.csv" onChange={handleExcelImport} disabled={isImporting} />
          </label>

          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition flex items-center gap-1.5 shadow-glow"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {importMessage && (
        <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-300 text-[10px] font-medium shrink-0 flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0 text-blue-400" />
          {importMessage}
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-4 flex justify-between items-center gap-4 shrink-0">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by brand, name..."
            className="w-full bg-slate-950 border border-slate-800 pl-8 pr-3 py-1.5 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        <button
          onClick={fetchProducts}
          className="p-1.5 bg-slate-950 border border-slate-800 rounded-lg hover:bg-slate-800 transition text-slate-400 hover:text-white"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Grid Table */}
      <div className="flex-1 bg-slate-900/20 border border-slate-855 rounded-2xl overflow-hidden flex flex-col min-h-0">
        <div className="overflow-y-auto flex-1">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-850 bg-slate-900/40 text-[9px] uppercase font-extrabold text-slate-400 tracking-wider sticky top-0 z-10">
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Brand</th>
                <th className="py-3 px-4">Model No</th>
                <th className="py-3 px-4">HSN</th>
                <th className="py-3 px-4 text-center">GST Rate</th>
                <th className="py-3 px-4 text-right">Standard Rate</th>
                <th className="py-3 px-4 text-center">Usage Count</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850/60 font-medium">
              {loadingList ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 italic">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-500 mx-auto mb-2" />
                    Scanning product database catalog...
                  </td>
                </tr>
              ) : productsList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 italic">
                    No products cataloged in registry database.
                  </td>
                </tr>
              ) : (
                productsList.map((p) => (
                  <tr 
                    key={p.id}
                    onClick={() => handleOpenProductProfile(p.id)}
                    className="hover:bg-slate-900/35 transition cursor-pointer group"
                  >
                    <td className="py-3 px-4">
                      <span className="font-bold text-white group-hover:text-blue-400 transition block truncate max-w-xs">
                        {p.name}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-350">{p.brand || 'General'}</td>
                    <td className="py-3 px-4 font-mono text-[10.5px] text-slate-400">{p.model_no || '—'}</td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-550">{p.hsn || '—'}</td>
                    <td className="py-3 px-4 text-center font-mono text-slate-400">{p.gst}%</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-white">
                      ₹{p.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-slate-300">
                      {p.usage_count || 0}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenProductProfile(p.id);
                        }}
                        className="px-2.5 py-1 bg-blue-600/10 hover:bg-blue-600 border border-blue-500/20 text-blue-450 hover:text-white rounded-lg text-[9.5px] font-bold uppercase transition"
                      >
                        Open Profile &rarr;
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-955/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-805 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex justify-between items-center">
              <h3 className="font-bold text-sm text-white font-outfit uppercase tracking-wider">Catalog New Product</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddProduct} className="p-6 space-y-4 text-xs font-semibold text-slate-300">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500">Product Name *</label>
                  <input type="text" required value={newProdName} onChange={(e) => setNewProdName(e.target.value)} placeholder="CP PLUS CAMERA 4MP etc." className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500 font-bold" />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500">Brand / Make</label>
                  <input type="text" value={newProdBrand} onChange={(e) => setNewProdBrand(e.target.value)} placeholder="e.g. CP Plus" className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500" />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500">Model Number</label>
                  <input type="text" value={newProdModel} onChange={(e) => setNewProdModel(e.target.value)} placeholder="e.g. CP-UNC-DA41L1" className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500 font-mono" />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-550">HSN Code</label>
                  <input type="text" value={newProdHsn} onChange={(e) => setNewProdHsn(e.target.value)} placeholder="8471" className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500 font-mono" />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-550">Category</label>
                  <input type="text" value={newProdCategory} onChange={(e) => setNewProdCategory(e.target.value)} placeholder="General" className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500" />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500">Standard Price (₹) *</label>
                  <input type="number" required value={newProdPrice} onChange={(e) => setNewProdPrice(e.target.value)} placeholder="0.00" className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500 font-mono" />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500">GST Rate (%)</label>
                  <select value={newProdGst} onChange={(e) => setNewProdGst(e.target.value)} className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500">
                    <option value="18">18% Standard</option>
                    <option value="12">12%</option>
                    <option value="5">5%</option>
                    <option value="28">28% Luxury</option>
                    <option value="0">0% Exempt</option>
                  </select>
                </div>

                <div className="col-span-2 space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500">Technical Specifications Template</label>
                  <textarea value={newProdSpecs} onChange={(e) => setNewProdSpecs(e.target.value)} placeholder="Enter details..." rows={3} className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500 font-normal" />
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 flex justify-end gap-3 shrink-0">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white transition">Cancel</button>
                <button type="submit" disabled={isSubmitting || !newProdName} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition disabled:bg-slate-800">
                  {isSubmitting ? 'Cataloging...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default ProductProfile;
