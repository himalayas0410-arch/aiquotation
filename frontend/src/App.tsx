import React, { useState, useEffect } from 'react';
import { useAppStore } from './store/store';
import { Login } from './components/Login';
import { WorkspaceDashboard } from './components/WorkspaceDashboard';
import { BlockEditor } from './components/BlockEditor';
import { LivePreview } from './components/LivePreview';
import { AiSidebar } from './components/AiSidebar';
import { ProductLibrary } from './components/ProductLibrary';
import { ExtractionReview } from './components/ExtractionReview';
import { PropertiesPanel } from './components/PropertiesPanel';
import { DocumentSettings } from './components/DocumentSettings';
import { AiSettings } from './components/AiSettings';
import { api } from './services/api';
import { 
  FileText, LayoutDashboard, Sparkles, LogOut, Sun, Moon, 
  FileSpreadsheet, UserCheck, Settings, Plus, Save, Download,
  CheckCircle, Database, Eye, Columns
} from 'lucide-react';

declare global {
  interface Window {
    desktopAPI?: any;
  }
}

export const App: React.FC = () => {
  const token = useAppStore(state => state.token);
  const username = useAppStore(state => state.username);
  const role = useAppStore(state => state.role);
  const logout = useAppStore(state => state.logout);
  const theme = useAppStore(state => state.theme);
  const setTheme = useAppStore(state => state.setTheme);
  
  const activeQuotation = useAppStore(state => state.activeQuotation);
  const setActiveQuotation = useAppStore(state => state.setActiveQuotation);
  const setHistory = useAppStore(state => state.setHistory);
  
  // Custom states
  const excelMapping = useAppStore(state => state.excelMapping);
  const extractionReview = useAppStore(state => state.extractionReview);
  const selectedIndex = useAppStore(state => state.selectedLineItemIndex);
  const setSelectedLineItemIndex = useAppStore(state => state.setSelectedLineItemIndex);
  const addBlock = useAppStore(state => state.addBlock);
  const addLineItem = useAppStore(state => state.addLineItem);

  const [leftTab, setLeftTab] = useState<'catalog' | 'copilot'>('catalog');
  const [centerTab, setCenterTab] = useState<'editor' | 'dashboard' | 'settings'>('dashboard');
  const [rightTab, setRightTab] = useState<'preview' | 'properties'>('preview');

  // Collapsible panels
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [pendingFile, setPendingFile] = useState<string | null>(null);

  // Auto switch right tab when an item is selected
  useEffect(() => {
    if (selectedIndex !== null) {
      setRightTab('properties');
    }
  }, [selectedIndex]);

  // Initialize theme class
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Process pending file payload once logged in
  useEffect(() => {
    if (token && pendingFile) {
      const fileToProcess = pendingFile;
      setPendingFile(null); // Clear immediately to avoid multiple triggers

      const processFile = async () => {
        useAppStore.setState({ isLoading: true });
        try {
          const data = await api.processLocalFile(fileToProcess);
          if (data.file_type === 'excel_csv') {
            useAppStore.setState({ excelMapping: data, extractionReview: null });
            setCenterTab('dashboard');
          } else {
            useAppStore.setState({ extractionReview: data, excelMapping: null });
            setCenterTab('dashboard');
          }
          
          const baseName = fileToProcess.split(/[/\\]/).pop() || 'File';
          setActiveQuotation({
            id: null,
            quotation_number: `TI/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`,
            customer_name: data.customer?.name || "Extracted Customer",
            customer_address: data.customer?.address || "",
            customer_gstin: data.customer?.gstin || "",
            date: new Date().toISOString().split('T')[0],
            subject: `Proposal generated from ${baseName}`,
            blocks: [
              { id: 'b-head', type: 'header', content: { company: 'TRANSOFT INFOTECH', logo: true } },
              { id: 'b-cust', type: 'customer', content: { name: data.customer?.name || 'Extracted Customer', address: data.customer?.address || '', gstin: data.customer?.gstin || '' } },
              { id: 'b-tbl', type: 'table', content: { items: [] } },
              { id: 'b-trms', type: 'terms', content: { title: 'Terms & Conditions', body: '1. Warranty: 1 year standard warranty.\n2. Payment: 50% advance, balance against delivery.' } },
              { id: 'b-sig', type: 'signature', content: { signer_name: 'Authorized Signee' } }
            ],
            status: 'draft',
            version: 1
          });
        } catch (err: any) {
          alert("Failed to process associated file: " + err.message);
        } finally {
          useAppStore.setState({ isLoading: false });
        }
      };

      // Add a slight delay to ensure uvicorn backend subprocess has fully booted
      const timer = setTimeout(processFile, 500);
      return () => clearTimeout(timer);
    }
  }, [token, pendingFile]);

  // Listen for Electron native IPC events
  useEffect(() => {
    if (window.desktopAPI) {
      // 1. Double clicked file payload
      window.desktopAPI.onFileOpen((filePath: string) => {
        if (!filePath) return;
        setPendingFile(filePath);
      });

      // 2. Tray/Menu trigger new quotation
      window.desktopAPI.onNewQuotation(() => {
        setCenterTab('editor');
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
        useAppStore.setState({ suggestions: [] });
      });
    }
  }, []);

  if (!token) {
    return <Login />;
  }

  const handleSaveWorkspace = async () => {
    if (!activeQuotation) return;
    try {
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

      if (activeQuotation.id) {
        await api.updateQuotation(activeQuotation.id, payload);
      } else {
        const res = await api.createQuotation(payload);
        setActiveQuotation({ id: res.id });
      }
      
      const qDocs = await api.getQuotations();
      setHistory(qDocs);
      alert("Workspace saved successfully to database!");
    } catch (err: any) {
      alert("Save failed: " + err.message);
    }
  };

  const handleDownloadPdf = () => {
    if (!activeQuotation?.id) {
      alert("Please save the quotation first to export the PDF.");
      return;
    }
    const url = api.getPdfUrl(activeQuotation.id);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Quotation_${activeQuotation.quotation_number}.pdf`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden font-sans">
      
      {/* Premium Top Navigation Bar */}
      <header className="h-16 shrink-0 bg-slate-900 border-b border-slate-800 px-6 flex items-center justify-between z-10 no-print">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl text-white shadow-glow">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <span className="font-outfit font-extrabold text-base tracking-wide text-white">
              TRANSOFT INFOTECH
            </span>
            <span className="ml-2 text-[9px] uppercase font-bold text-blue-500 tracking-widest bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded">
              AI Sales Workspace
            </span>
          </div>
        </div>

        {/* Global Document Context Banner */}
        {activeQuotation && (
          <div className="hidden md:flex items-center gap-3 bg-slate-950 border border-slate-850 px-4 py-1.5 rounded-xl">
            <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Ref ID:</div>
            <div className="text-xs font-mono font-bold text-white">{activeQuotation.quotation_number}</div>
            <div className="text-[10px] bg-blue-500/15 border border-blue-500/20 text-blue-400 font-bold px-2 py-0.5 rounded uppercase">
              {activeQuotation.status}
            </div>
            <div className="text-[10px] text-slate-500">v{activeQuotation.version}</div>
          </div>
        )}

        {/* Action Controls & Profile info */}
        <div className="flex items-center gap-4">
          
          {/* User Meta */}
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-850 px-3 py-1 rounded-xl text-xs text-slate-300">
            <UserCheck className="w-3.5 h-3.5 text-blue-400" />
            <span className="font-semibold">{username}</span>
            <span className="text-[9px] uppercase text-slate-500 border-l border-slate-800 pl-1.5 font-bold">{role}</span>
          </div>

          {/* Theme toggler */}
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition"
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Log Out */}
          <button
            onClick={logout}
            className="p-2 hover:bg-red-50/10 text-slate-400 hover:text-red-400 rounded-lg transition"
            title="End Session"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Quick Action Toolbar */}
      <div className="h-12 shrink-0 bg-slate-900 border-b border-slate-850 px-6 flex items-center justify-between z-10 no-print">
        <div className="flex items-center gap-2">
          {/* Left panel collapse */}
          <button
            onClick={() => setLeftSidebarOpen(!leftSidebarOpen)}
            className={`p-2 rounded-lg border transition ${
              leftSidebarOpen 
                ? 'bg-slate-950 border-slate-850 text-slate-400 hover:text-white hover:border-slate-700' 
                : 'bg-blue-600 border-blue-500 text-white shadow-glow'
            }`}
            title={leftSidebarOpen ? "Collapse Catalog & Chat" : "Expand Catalog & Chat"}
          >
            <Columns className="w-3.5 h-3.5" />
          </button>

          <div className="h-4 w-px bg-slate-800 mx-1" />

          <button
            onClick={() => addLineItem({ product_name: '', technical_description: '', hsn_sac: '8471', qty: 1, unit: 'Nos', unit_rate: 0, gst_percentage: 18 })}
            className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 text-[10px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 uppercase transition active:scale-95"
          >
            <Plus className="w-3 h-3 text-blue-400" />
            Product Row
          </button>
          <button
            onClick={() => addBlock('text')}
            className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 text-[10px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 uppercase transition active:scale-95"
          >
            <Plus className="w-3 h-3 text-blue-400" />
            Text Block
          </button>
          <button
            onClick={() => addBlock('terms')}
            className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 text-[10px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 uppercase transition active:scale-95"
          >
            <Plus className="w-3 h-3 text-blue-400" />
            Terms Block
          </button>
        </div>

        <div className="flex items-center gap-2">
          {/* Print Preview Mode Toggle */}
          <button
            onClick={() => setIsPreviewMode(!isPreviewMode)}
            className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase transition flex items-center gap-1.5 ${
              isPreviewMode 
                ? 'bg-blue-600 border-blue-500 text-white shadow-glow' 
                : 'bg-slate-950 border-slate-850 text-slate-450 hover:text-white hover:border-slate-700'
            }`}
            title={isPreviewMode ? "Switch to Edit Mode" : "Switch to Clean Print Preview"}
          >
            {isPreviewMode ? (
              <>
                <FileText className="w-3.5 h-3.5" />
                Edit Mode
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
                Print Preview
              </>
            )}
          </button>

          <div className="h-4 w-px bg-slate-800 mx-1" />

          {activeQuotation && (
            <>
              <button
                onClick={handleSaveWorkspace}
                className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-emerald-400 text-[10px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 uppercase transition active:scale-95"
              >
                <Save className="w-3 h-3 text-emerald-400" />
                Save Work
              </button>
              <button
                onClick={handleDownloadPdf}
                disabled={!activeQuotation.id}
                className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-600/30 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 uppercase transition active:scale-95 shadow-sm"
              >
                <Download className="w-3 h-3" />
                Export PDF
              </button>
            </>
          )}

          <div className="h-4 w-px bg-slate-800 mx-1" />

          {/* Right panel collapse */}
          <button
            onClick={() => setRightSidebarOpen(!rightSidebarOpen)}
            className={`p-2 rounded-lg border transition ${
              rightSidebarOpen 
                ? 'bg-slate-950 border-slate-850 text-slate-400 hover:text-white hover:border-slate-700' 
                : 'bg-blue-600 border-blue-500 text-white shadow-glow'
            }`}
            title={rightSidebarOpen ? "Collapse Settings & Inspector" : "Expand Settings & Inspector"}
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3-Column Enterprise Workspace Layout */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* Column 1: Catalog & AI Chat (width: 25%) */}
        {leftSidebarOpen && (
          <section className="w-80 shrink-0 flex flex-col border-r border-slate-800 bg-slate-950/40 no-print">
            <div className="px-4 py-2 border-b border-slate-900 bg-slate-900/50 flex gap-1 shrink-0">
              <button
                onClick={() => setLeftTab('catalog')}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider w-1/2 transition ${
                  leftTab === 'catalog' ? 'bg-blue-600 text-white shadow-glow shadow-blue-500/10' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Database className="w-3.5 h-3.5 inline mr-1.5" />
                Catalog
              </button>
              <button
                onClick={() => setLeftTab('copilot')}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider w-1/2 transition ${
                  leftTab === 'copilot' ? 'bg-blue-600 text-white shadow-glow shadow-blue-500/10' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 inline mr-1.5" />
                AI Copilot
              </button>
            </div>
            
            <div className="flex-1 overflow-hidden">
              {leftTab === 'catalog' ? (
                <ProductLibrary />
              ) : (
                <div className="h-full">
                   <AiSidebar />
                </div>
              )}
            </div>
          </section>
        )}

        {/* Column 2: Main Workspace & Review Panel (width: fluid) */}
        <section className="flex-1 flex flex-col min-w-0 bg-slate-950/20 border-r border-slate-900">
          
          {/* Main workspace navigation tabs */}
          {(!excelMapping && !extractionReview) && (
            <div className="px-6 py-2 bg-slate-900/30 border-b border-slate-900 flex justify-between items-center shrink-0 no-print">
              <div className="flex bg-slate-950 p-1 rounded-lg border border-slate-850">
                <button
                  onClick={() => setCenterTab('dashboard')}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-bold tracking-wider uppercase transition flex items-center gap-1.5 ${
                    centerTab === 'dashboard' ? 'bg-blue-600 text-white shadow-glow shadow-blue-500/10' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  Dashboard & History
                </button>
                <button
                  onClick={() => setCenterTab('editor')}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-bold tracking-wider uppercase transition flex items-center gap-1.5 ${
                    centerTab === 'editor' ? 'bg-blue-600 text-white shadow-glow shadow-blue-500/10' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Quotation Editor
                </button>
                <button
                  onClick={() => setCenterTab('settings')}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-bold tracking-wider uppercase transition flex items-center gap-1.5 ${
                    centerTab === 'settings' ? 'bg-blue-600 text-white shadow-glow shadow-blue-500/10' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Settings className="w-3.5 h-3.5" />
                  System Settings
                </button>
              </div>
              
              {activeQuotation && (
                <div className="text-[10px] text-slate-500 italic">
                  Double-click or drag items from library onto table rows to add items.
                </div>
              )}
            </div>
          )}

          {/* Central Workspace Render wrapper */}
          <div className="flex-1 overflow-y-auto p-6 bg-slate-950/10">
            {excelMapping || extractionReview ? (
              <ExtractionReview />
            ) : centerTab === 'dashboard' ? (
              <WorkspaceDashboard />
            ) : centerTab === 'settings' ? (
              <AiSettings />
            ) : (
              <BlockEditor isPreview={isPreviewMode} />
            )}
          </div>
        </section>

        {/* Column 3: Doc Settings & Properties Panel (width: 30%) */}
        {rightSidebarOpen && (
          <section className="w-96 shrink-0 flex flex-col bg-slate-900/10 border-l border-slate-900 no-print">
            <div className="px-4 py-2 border-b border-slate-900 bg-slate-900/50 flex gap-1 shrink-0">
              <button
                onClick={() => setRightTab('preview')}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider w-1/2 transition ${
                  rightTab === 'preview' ? 'bg-blue-600 text-white shadow-glow shadow-blue-500/10' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Doc Settings
              </button>
              <button
                onClick={() => setRightTab('properties')}
                disabled={selectedIndex === null}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider w-1/2 transition ${
                  selectedIndex === null ? 'opacity-40 cursor-not-allowed' : ''
                } ${
                  rightTab === 'properties' ? 'bg-blue-600 text-white shadow-glow shadow-blue-500/10' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Settings className="w-3.5 h-3.5 inline mr-1.5" />
                Properties
              </button>
            </div>

            <div className="flex-1 overflow-hidden">
              {rightTab === 'preview' ? (
                <DocumentSettings />
              ) : (
                <PropertiesPanel />
              )}
            </div>
          </section>
        )}

      </main>
    </div>
  );
};
export default App;
