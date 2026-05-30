import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/store';
import { api } from '../services/api';
import { 
  X, Briefcase, FileText, Download, Calendar, Database, 
  TrendingUp, FileSpreadsheet, Plus, Upload, CheckCircle, Search, Eye, ArrowRight,
  BriefcaseIcon, Users, RefreshCw, Mail, Phone, MapPin, Activity, Link, Loader2
} from 'lucide-react';

interface PartyWorkspaceProps {
  onNavigateToEditor: () => void;
}

export const PartyWorkspace: React.FC<PartyWorkspaceProps> = ({ onNavigateToEditor }) => {
  const profile = useAppStore(state => state.selectedPartyProfile);
  const setSelectedPartyProfile = useAppStore(state => state.setSelectedPartyProfile);
  const setSelectedQuotationProfile = useAppStore(state => state.setSelectedQuotationProfile);
  const setActiveQuotation = useAppStore(state => state.setActiveQuotation);
  const setPreviewFileUrl = useAppStore(state => state.setPreviewFileUrl);

  // Listing State
  const [parties, setParties] = useState<any[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [search, setSearch] = useState('');
  
  // Profile State
  const [activeTab, setActiveTab] = useState<'overview' | 'quotes' | 'products' | 'files' | 'relationships' | 'timeline'>('overview');
  const [subTab, setSubTab] = useState<'sales' | 'purchase'>('sales');
  const [uploading, setUploading] = useState(false);

  // Add Party Form State (triggered inline or via App modal)
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyType, setNewPartyType] = useState<'customer' | 'vendor' | 'both'>('customer');
  const [newPartyGstin, setNewPartyGstin] = useState('');
  const [newPartyPhone, setNewPartyPhone] = useState('');
  const [newPartyEmail, setNewPartyEmail] = useState('');
  const [newPartyAddress, setNewPartyAddress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchParties = async () => {
    try {
      setLoadingList(true);
      const data = await api.getCustomers(search);
      setParties(data || []);
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    if (!profile) {
      fetchParties();
    }
  }, [profile, search]);

  const handleOpenPartyProfile = async (id: number) => {
    try {
      useAppStore.setState({ isLoading: true });
      const p = await api.getCustomerProfile(id);
      setSelectedPartyProfile(p);
      setActiveTab('overview');
    } catch (err: any) {
      alert("Failed to load party profile: " + err.message);
    } finally {
      useAppStore.setState({ isLoading: false });
    }
  };

  const handleAddParty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartyName.trim()) return;

    try {
      setIsSubmitting(true);
      const isVendor = newPartyType === 'vendor' ? 1 : 0;
      // Wait, if Type is Both, we can set is_vendor to 0 or 1, let's set is_vendor to 1 or 0 (both is just a logical badge when counts exist, but default is_vendor to 0/1)
      const payload = {
        name: newPartyName,
        address: newPartyAddress,
        gstin: newPartyGstin,
        phone: newPartyPhone,
        email: newPartyEmail,
        is_vendor: newPartyType === 'vendor' ? 1 : 0
      };

      await api.createCustomer(payload);
      alert("Party added successfully!");
      setShowAddModal(false);
      
      // Reset form
      setNewPartyName('');
      setNewPartyType('customer');
      setNewPartyGstin('');
      setNewPartyPhone('');
      setNewPartyEmail('');
      setNewPartyAddress('');

      fetchParties();
    } catch (err: any) {
      alert("Failed to add party: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Profile-specific calculations
  const totalSales = profile?.sales_quotes?.reduce((sum: number, q: any) => sum + q.grand_total, 0) || 0;
  const totalPurchase = profile?.purchase_quotes?.reduce((sum: number, q: any) => sum + q.grand_total, 0) || 0;
  const diff = totalSales - totalPurchase;

  const handleOpenQuotation = async (qoid: number) => {
    try {
      useAppStore.setState({ isLoading: true });
      const qDoc = await api.getQuotation(qoid);
      setSelectedQuotationProfile(qDoc);
      setSelectedPartyProfile(null);
    } catch (err: any) {
      alert("Failed to load quotation: " + err.message);
    } finally {
      useAppStore.setState({ isLoading: false });
    }
  };

  const handleCreateQuotation = (qType: 'sales' | 'purchase') => {
    if (!profile) return;
    setActiveQuotation({
      id: null,
      quotation_number: '',
      customer_name: profile.name,
      print_name: profile.name,
      customer_id: profile.id,
      customer_address: profile.address || '',
      customer_gstin: profile.gstin || '',
      date: new Date().toISOString().split('T')[0],
      subject: `New Proposal for ${profile.name}`,
      discount_amount: 0,
      discount_type: 'absolute',
      tax_type: 'CGST_SGST',
      tcs_percentage: 0,
      freight_charges: 0,
      round_off_amount: 0,
      blocks: [
        { id: 'b-head', type: 'header', content: { company: 'TRANSOFT INFOTECH', logo: true } },
        { id: 'b-cust', type: 'customer', content: { name: profile.name, print_name: profile.name, address: profile.address || '', gstin: profile.gstin || '', phone: profile.phone || '', email: profile.email || '' } },
        { id: 'b-tbl', type: 'table', content: { items: [] } },
        { id: 'b-trms', type: 'terms', content: { title: 'Terms & Conditions', body: '1. Warranty: 1 year standard warranty.\n2. Payment: 50% advance, balance against delivery.' } },
        { id: 'b-sig', type: 'signature', content: { signer_name: 'Authorized Signee' } }
      ],
      status: 'draft',
      version: 1,
      quotation_type: qType
    });
    setSelectedPartyProfile(null);
    onNavigateToEditor();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0 || !profile) return;
    const file = e.target.files[0];
    
    const formData = new FormData();
    formData.append("file", file);
    
    try {
      setUploading(true);
      const res = await api.uploadFile(formData);
      if (res.file_id) {
        await api.linkFileToQuotation(0, res.file_id);
        const updatedProfile = await api.getCustomerProfile(profile.id);
        setSelectedPartyProfile(updatedProfile);
        alert("File uploaded and linked successfully!");
      }
    } catch (err: any) {
      alert("Upload failed: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const getPartyBadgeColor = (p: any) => {
    const isBoth = p.sales_count > 0 && p.purchase_count > 0;
    if (isBoth) return 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/25';
    if (p.is_vendor === 1 || p.purchase_count > 0) return 'bg-amber-500/10 text-amber-400 border border-amber-500/25';
    return 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/25';
  };

  const getPartyTypeLabel = (p: any) => {
    const isBoth = p.sales_count > 0 && p.purchase_count > 0;
    if (isBoth) return 'Both';
    if (p.is_vendor === 1 || p.purchase_count > 0) return 'Vendor';
    return 'Customer';
  };

  // --- RENDER COMPONENT ───
  
  // Profile View Mode
  if (profile) {
    return (
      <div className="flex flex-col h-full bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-slate-200">
        {/* Profile Header */}
        <div className="bg-slate-900 border-b border-slate-800 p-6 flex justify-between items-start shrink-0">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-2xl">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-outfit font-extrabold text-white">{profile.name}</h1>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${getPartyBadgeColor(profile)}`}>
                  {getPartyTypeLabel(profile)}
                </span>
              </div>
              <div className="text-xs text-slate-450 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {profile.gstin && <span>GSTIN: <span className="font-mono text-slate-350">{profile.gstin}</span></span>}
                {profile.phone && <span>Phone: <span className="text-slate-350">{profile.phone}</span></span>}
                {profile.email && <span>Email: <span className="text-slate-355">{profile.email}</span></span>}
                <span>Registered: <span className="text-slate-355">{new Date(profile.created_at).toLocaleDateString()}</span></span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setSelectedPartyProfile(null)}
            className="p-2 hover:bg-slate-800 text-slate-450 hover:text-white rounded-xl transition animate-pulse"
            title="Back to Directory"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-6 shrink-0 bg-slate-950/20">
          <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-2xl flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Sales Value</span>
            <div className="text-xl font-extrabold text-white mt-1">₹{totalSales.toLocaleString('en-IN')}</div>
            <span className="text-[9px] text-slate-400 mt-1">{profile.sales_quotes?.length || 0} Sales Quotes</span>
          </div>

          <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-2xl flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Purchase Value</span>
            <div className="text-xl font-extrabold text-white mt-1">₹{totalPurchase.toLocaleString('en-IN')}</div>
            <span className="text-[9px] text-slate-400 mt-1">{profile.purchase_quotes?.length || 0} Purchase Quotes</span>
          </div>

          <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-2xl flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Workspace Margin</span>
            <div className={`text-xl font-extrabold mt-1 ${diff >= 0 ? 'text-emerald-450' : 'text-red-455'}`}>
              {diff >= 0 ? '+' : ''}₹{diff.toLocaleString('en-IN')}
            </div>
            <span className="text-[9px] text-slate-400 mt-1">Sales minus purchase rate</span>
          </div>

          <div className="bg-slate-900/40 border border-slate-850 p-4 rounded-2xl flex flex-col justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Linked Files</span>
            <div className="text-xl font-extrabold text-white mt-1">{profile.uploaded_files?.length || 0} Documents</div>
            <span className="text-[9px] text-slate-400 mt-1">PDF specifications & estimates</span>
          </div>
        </div>

        {/* Profile Tabs Navigation */}
        <div className="px-6 border-b border-slate-850 bg-slate-900/20 flex justify-between items-center shrink-0">
          <div className="flex gap-6 text-xs uppercase font-extrabold tracking-wider">
            {['overview', 'quotes', 'products', 'files', 'relationships', 'timeline'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`py-3.5 border-b-2 transition ${
                  activeTab === tab ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            {activeTab === 'quotes' && (
              <>
                <button
                  onClick={() => handleCreateQuotation('sales')}
                  className="bg-blue-650 hover:bg-blue-600 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 uppercase transition active:scale-95 shadow-glow"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Sales Proposal
                </button>
                <button
                  onClick={() => handleCreateQuotation('purchase')}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 text-[10px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 uppercase transition active:scale-95"
                >
                  <Plus className="w-3.5 h-3.5 text-blue-400" />
                  New Purchase Estimate
                </button>
              </>
            )}

            {activeTab === 'files' && (
              <label className="bg-blue-650 hover:bg-blue-600 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 uppercase cursor-pointer transition active:scale-95 shadow-glow">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload File'}
                <input
                  type="file"
                  className="hidden"
                  accept=".pdf,.xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  disabled={uploading}
                />
              </label>
            )}
          </div>
        </div>

        {/* Profile Tab Contents */}
        <div className="flex-1 overflow-y-auto p-6 min-h-0">
          {/* Overview Profile Info */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-slate-850 pb-6">
                <div className="space-y-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Contact details</span>
                  <div className="space-y-2 text-xs font-semibold">
                    <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">Email Address:</span> <span className="text-slate-200">{profile.email || '—'}</span></div>
                    <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">Phone Number:</span> <span className="text-slate-200">{profile.phone || '—'}</span></div>
                  </div>
                </div>

                <div className="space-y-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Billing details</span>
                  <div className="space-y-2 text-xs font-semibold">
                    <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">GSTIN:</span> <span className="text-slate-200 font-mono">{profile.gstin || '—'}</span></div>
                    <div className="flex justify-between py-1 border-b border-slate-900"><span className="text-slate-500">Address:</span> <span className="text-slate-200 text-right truncate max-w-xs">{profile.address || '—'}</span></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quotes tab */}
          {activeTab === 'quotes' && (
            <div className="space-y-4">
              <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-850 w-fit">
                <button
                  onClick={() => setSubTab('sales')}
                  className={`px-4 py-1.5 rounded-md text-[10px] font-bold tracking-wider uppercase transition ${
                    subTab === 'sales' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-350'
                  }`}
                >
                  Customer Sales Quotes ({profile.sales_quotes?.length || 0})
                </button>
                <button
                  onClick={() => setSubTab('purchase')}
                  className={`px-4 py-1.5 rounded-md text-[10px] font-bold tracking-wider uppercase transition ${
                    subTab === 'purchase' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-350'
                  }`}
                >
                  Vendor Purchase Quotes ({profile.purchase_quotes?.length || 0})
                </button>
              </div>

              <div className="border border-slate-850 rounded-2xl overflow-hidden bg-slate-900/10">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-950 text-slate-500 font-bold uppercase tracking-wider text-[9px] border-b border-slate-850">
                    <tr>
                      <th className="p-3">Quote Number</th>
                      <th className="p-3">Subject</th>
                      <th className="p-3">Grand Total</th>
                      <th className="p-3">Date</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850">
                    {subTab === 'sales' ? (
                      !profile.sales_quotes || profile.sales_quotes.length === 0 ? (
                        <tr><td colSpan={6} className="p-8 text-center text-slate-500 italic">No sales quotes cataloged.</td></tr>
                      ) : (
                        profile.sales_quotes.map((q: any) => (
                          <tr key={q.id} className="hover:bg-slate-900/35 transition cursor-pointer" onClick={() => handleOpenQuotation(q.id)}>
                            <td className="p-3 font-mono font-bold text-blue-400">{q.quotation_number}</td>
                            <td className="p-3 text-slate-300 truncate max-w-xs">{q.quot_name || q.subject || 'N/A'}</td>
                            <td className="p-3 font-bold text-white font-mono">₹{q.grand_total.toLocaleString('en-IN')}</td>
                            <td className="p-3 text-slate-450">{new Date(q.date).toLocaleDateString()}</td>
                            <td className="p-3">
                              <span className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded font-mono uppercase ${
                                q.status === 'finalized' ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                              }`}>
                                {q.status}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              <span className="text-[10px] text-blue-450 font-bold uppercase tracking-wider hover:underline">Open Workspace</span>
                            </td>
                          </tr>
                        ))
                      )
                    ) : (
                      !profile.purchase_quotes || profile.purchase_quotes.length === 0 ? (
                        <tr><td colSpan={6} className="p-8 text-center text-slate-500 italic">No purchase quotes cataloged.</td></tr>
                      ) : (
                        profile.purchase_quotes.map((q: any) => (
                          <tr key={q.id} className="hover:bg-slate-900/35 transition cursor-pointer" onClick={() => handleOpenQuotation(q.id)}>
                            <td className="p-3 font-mono font-bold text-amber-400">{q.quotation_number}</td>
                            <td className="p-3 text-slate-300 truncate max-w-xs">{q.quot_name || q.subject || 'N/A'}</td>
                            <td className="p-3 font-bold text-white font-mono">₹{q.grand_total.toLocaleString('en-IN')}</td>
                            <td className="p-3 text-slate-455">{new Date(q.date).toLocaleDateString()}</td>
                            <td className="p-3">
                              <span className="text-[8.5px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400 font-mono uppercase">Unlinked</span>
                            </td>
                            <td className="p-3 text-right">
                              <span className="text-[10px] text-blue-450 font-bold uppercase tracking-wider hover:underline">Open Workspace</span>
                            </td>
                          </tr>
                        ))
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Associated Products tab */}
          {activeTab === 'products' && (
            <div className="space-y-4">
              {profile.associated_products?.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 italic">No products added.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profile.associated_products?.map((p: any) => (
                    <div key={p.id} className="bg-slate-900/40 border border-slate-850 p-4 rounded-xl flex justify-between items-center">
                      <div>
                        <div className="text-xs font-bold text-white">{p.name}</div>
                        <div className="text-[9px] text-slate-500 mt-1">Brand: {p.brand || 'N/A'}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold font-mono text-blue-400">₹{p.price.toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Files / Attachments Tab */}
          {activeTab === 'files' && (
            <div className="space-y-4">
              {profile.uploaded_files?.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 italic">No uploaded documents.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profile.uploaded_files?.map((file: any) => (
                    <div key={file.id} className="bg-slate-900/40 border border-slate-855 p-4 rounded-xl flex justify-between items-center">
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-semibold text-slate-200 truncate">{file.filename}</div>
                        <span className="text-[9px] text-slate-500 font-mono mt-1 block">Uploaded: {new Date(file.upload_date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setPreviewFileUrl(`http://localhost:8000/api/v1/ocr/files/${file.id}`, file.filename)}
                          className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Quotation Relationships tab */}
          {activeTab === 'relationships' && (
            <div className="space-y-4">
              {!profile.relationships || profile.relationships.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 italic">No quotation linkage relationships found.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profile.relationships.map((r: any, idx: number) => (
                    <div key={r.id || idx} className="p-4 bg-slate-900/40 border border-slate-850 rounded-xl space-y-2.5">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-950 font-mono text-[10px] font-bold">
                        <span className="text-amber-500">{r.purchase_quotation_no}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-650" />
                        <span className="text-emerald-500">{r.sales_quotation_no}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-white truncate max-w-[150px]">{r.product_name}</span>
                        <span className="text-slate-500">Qty: {r.qty}</span>
                      </div>
                      <div className="flex justify-between text-[10px] font-mono text-slate-400">
                        <span>Buy: ₹{r.purchase_rate}</span>
                        <span>Sell: ₹{r.sales_rate}</span>
                        <span className="text-emerald-450 font-bold">Margin: +₹{r.difference}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Activity Timeline tab */}
          {activeTab === 'timeline' && (
            <div className="space-y-4">
              {profile.timeline?.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 italic">No activity timeline logs.</div>
              ) : (
                <div className="relative pl-6 border-l border-slate-850 space-y-4">
                  {profile.timeline.map((ev: any, idx: number) => (
                    <div key={ev.id || idx} className="relative">
                      <div className="absolute top-1.5 -left-[31px] w-2.5 h-2.5 rounded-full bg-blue-500 border border-slate-950" />
                      <div className="text-xs">
                        <span className="text-[9px] uppercase font-bold text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded">{ev.event_type}</span>
                        <div className="text-slate-200 mt-1 font-semibold">{ev.description}</div>
                        <div className="text-[9px] text-slate-500 font-mono mt-0.5">{new Date(ev.created_date).toLocaleString()}</div>
                      </div>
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

  // Directory List View Mode
  return (
    <div className="space-y-6 animate-fadeIn text-slate-100 font-sans h-full flex flex-col">
      {/* Directory Header */}
      <div className="flex justify-between items-center border-b border-slate-850 pb-4 shrink-0">
        <div>
          <h1 className="text-xl font-outfit font-extrabold text-white flex items-center gap-2 uppercase tracking-wide">
            <Users className="w-5 h-5 text-blue-500" />
            CRM Parties Directory
          </h1>
          <p className="text-[10px] text-slate-500 mt-1">
            Manage your customer accounts, OEM suppliers, and unified trade transactions history
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition flex items-center gap-1.5 shadow-glow"
          >
            <Plus className="w-4 h-4" />
            Add Party
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-4 flex justify-between items-center gap-4 shrink-0">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search party by name, email, GSTIN..."
            className="w-full bg-slate-950 border border-slate-800 pl-8 pr-3 py-1.5 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        <button
          onClick={fetchParties}
          className="p-1.5 bg-slate-950 border border-slate-800 rounded-lg hover:bg-slate-800 transition text-slate-400 hover:text-white"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Parties Table */}
      <div className="flex-1 bg-slate-900/20 border border-slate-855 rounded-2xl overflow-hidden flex flex-col min-h-0">
        <div className="overflow-y-auto flex-1">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-850 bg-slate-900/40 text-[9px] uppercase font-extrabold text-slate-400 tracking-wider sticky top-0 z-10">
                <th className="py-3 px-4">Party Name</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">GSTIN</th>
                <th className="py-3 px-4">Phone / Mobile</th>
                <th className="py-3 px-4">Email Address</th>
                <th className="py-3 px-4 text-center">Total Quotes</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850/60 font-medium">
              {loadingList ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 italic">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-500 mx-auto mb-2" />
                    Scanning parties directory...
                  </td>
                </tr>
              ) : parties.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 italic">
                    No parties registered in CRM. Click 'Add Party' to create one.
                  </td>
                </tr>
              ) : (
                parties.map((p) => {
                  const totalQuotes = (p.sales_count || 0) + (p.purchase_count || 0);
                  
                  return (
                    <tr 
                      key={p.id}
                      onClick={() => handleOpenPartyProfile(p.id)}
                      className="hover:bg-slate-900/35 transition cursor-pointer group"
                    >
                      <td className="py-3 px-4">
                        <span className="font-bold text-white group-hover:text-blue-400 transition block truncate max-w-xs">
                          {p.name}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded font-mono uppercase ${getPartyBadgeColor(p)}`}>
                          {getPartyTypeLabel(p)}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[10px] text-slate-350">
                        {p.gstin || '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-400 font-mono">
                        {p.phone || '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-400">
                        {p.email || '—'}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-white">
                        {totalQuotes}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenPartyProfile(p.id);
                          }}
                          className="px-2.5 py-1 bg-blue-600/10 hover:bg-blue-600 border border-blue-500/20 text-blue-450 hover:text-white rounded-lg text-[9.5px] font-bold uppercase transition"
                        >
                          Open profile &rarr;
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Party Modal Dialog */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex justify-between items-center shrink-0">
              <h3 className="font-bold text-sm text-white font-outfit uppercase tracking-wider">Add New CRM Party Account</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleAddParty} className="p-6 space-y-4 text-xs font-semibold text-slate-300">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-450">Party / Business Name *</label>
                  <input
                    type="text"
                    required
                    value={newPartyName}
                    onChange={(e) => setNewPartyName(e.target.value)}
                    placeholder="Enter business entity name..."
                    className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500 font-bold"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-450">Account Type</label>
                  <select
                    value={newPartyType}
                    onChange={(e) => setNewPartyType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500"
                  >
                    <option value="customer">Customer Only</option>
                    <option value="vendor">OEM Supplier / Vendor</option>
                    <option value="both">Both Trades</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-455">GSTIN Code</label>
                  <input
                    type="text"
                    value={newPartyGstin}
                    onChange={(e) => setNewPartyGstin(e.target.value)}
                    placeholder="27AAAAA0000A1Z5"
                    className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500 font-mono uppercase"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-455">Phone Number</label>
                  <input
                    type="text"
                    value={newPartyPhone}
                    onChange={(e) => setNewPartyPhone(e.target.value)}
                    placeholder="e.g. +91 98370XXXXX"
                    className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-455">Email Address</label>
                  <input
                    type="email"
                    value={newPartyEmail}
                    onChange={(e) => setNewPartyEmail(e.target.value)}
                    placeholder="name@business.com"
                    className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500 font-mono"
                  />
                </div>

                <div className="col-span-2 space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-450">Billing / Remittance Address</label>
                  <textarea
                    value={newPartyAddress}
                    onChange={(e) => setNewPartyAddress(e.target.value)}
                    placeholder="Enter corporate head office billing address..."
                    rows={2}
                    className="w-full bg-slate-950 border border-slate-800 px-3 py-2 rounded-xl text-white outline-none focus:border-blue-500 font-normal"
                  />
                </div>
              </div>

              {/* Footer buttons */}
              <div className="border-t border-slate-800 pt-4 flex justify-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-800 hover:border-slate-700 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !newPartyName}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition disabled:bg-slate-800 disabled:text-slate-500"
                >
                  {isSubmitting ? 'Saving...' : 'Save Party'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
export default PartyWorkspace;
