import React, { useEffect, useState } from 'react';
import { 
  Sparkles, ShieldCheck, Database, HardDrive, CheckCircle2, 
  RefreshCw, FileText, ArrowRight, Settings, AlertTriangle
} from 'lucide-react';

interface DesktopConfig {
  model: string;
}

export const AiSettings: React.FC = () => {
  const [activeModel, setActiveModel] = useState<string>('qwen2.5:3b-instruct');
  const [downloading, setDownloading] = useState<boolean>(false);
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [progressStatus, setProgressStatus] = useState<string>('');
  const [backupMessage, setBackupMessage] = useState<string>('');
  const [backupLoading, setBackupLoading] = useState<boolean>(false);

  // Load configuration from Electron
  useEffect(() => {
    if (window.desktopAPI) {
      window.desktopAPI.getAppConfig().then((config: DesktopConfig) => {
        if (config && config.model) {
          setActiveModel(config.model);
        }
      });

      // Hook up model pull progress listener
      window.desktopAPI.onModelPullProgress((data: any) => {
        const { status, percent, details } = data;
        if (status === 'downloading') {
          setDownloading(true);
          setProgressPercent(percent || 0);
          setProgressStatus(details || 'Downloading model...');
        } else if (status === 'completed') {
          setDownloading(false);
          setProgressPercent(100);
          setProgressStatus('Completed successfully!');
          // Re-fetch config to verify model update
          window.desktopAPI.getAppConfig().then((config: DesktopConfig) => {
            if (config && config.model) {
              setActiveModel(config.model);
            }
          });
        } else if (status === 'failed') {
          setDownloading(false);
          setProgressStatus('Failed to download model. Please check internet connection.');
        } else {
          setProgressStatus(details || status);
        }
      });
    }
  }, []);

  const handleModelChange = async (model: string) => {
    if (!window.desktopAPI) return;
    
    // Save model immediately in config
    await window.desktopAPI.setAppConfig({ model });
    setActiveModel(model);

    // Prompt main process to pull model if needed (main process checks tags)
    window.desktopAPI.pullModel(model);
  };

  const handleForceBackup = async () => {
    if (!window.desktopAPI) {
      alert("Local backups only supported in Desktop App mode.");
      return;
    }
    setBackupLoading(true);
    setBackupMessage('');
    try {
      await window.desktopAPI.triggerBackup();
      setBackupMessage('✓ Local database backup created successfully in Documents/TransoftQuotationAI/backups/');
    } catch (e: any) {
      setBackupMessage(`✗ Backup failed: ${e.message}`);
    } finally {
      setBackupLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8 font-sans">
      
      {/* Header */}
      <div>
        <h2 className="font-outfit text-2xl font-extrabold text-white tracking-wide flex items-center gap-2">
          <Settings className="w-6 h-6 text-blue-500" />
          SYSTEM SETTINGS
        </h2>
        <p className="text-slate-400 text-xs mt-1">Configure your local desktop workspace, database backups, and AI engines.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Panel 1: AI Model Configuration */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-premium">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-outfit font-bold text-sm text-white">Local AI Copilot Mode</h3>
              <p className="text-slate-500 text-[10px] uppercase font-semibold mt-0.5">Configure model engines</p>
            </div>
          </div>
          
          <div className="divider h-px bg-slate-800"></div>

          <div className="space-y-3">
            
            {/* 3B Model Radio Card */}
            <div 
              onClick={() => !downloading && handleModelChange('qwen2.5:3b-instruct')}
              className={`p-4 border rounded-xl cursor-pointer transition flex items-start gap-3 select-none ${
                activeModel === 'qwen2.5:3b-instruct' 
                  ? 'border-blue-500 bg-blue-500/5' 
                  : 'border-slate-800 hover:border-slate-700 bg-slate-950/20'
              }`}
            >
              <input 
                type="radio" 
                name="model-select" 
                checked={activeModel === 'qwen2.5:3b-instruct'} 
                readOnly
                className="mt-1"
              />
              <div className="flex-1">
                <span className="font-bold text-xs text-white block">Fast Mode (qwen2.5:3b-instruct)</span>
                <span className="text-[10px] text-slate-400 block mt-1 leading-normal">
                  Requires ~2.0 GB disk space. Runs extremely fast. Recommended for all PCs (especially with 8GB RAM).
                </span>
              </div>
              {activeModel === 'qwen2.5:3b-instruct' && <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />}
            </div>

            {/* 7B Model Radio Card */}
            <div 
              onClick={() => !downloading && handleModelChange('qwen2.5:7b')}
              className={`p-4 border rounded-xl cursor-pointer transition flex items-start gap-3 select-none ${
                activeModel === 'qwen2.5:7b' 
                  ? 'border-blue-500 bg-blue-500/5' 
                  : 'border-slate-800 hover:border-slate-700 bg-slate-950/20'
              }`}
            >
              <input 
                type="radio" 
                name="model-select" 
                checked={activeModel === 'qwen2.5:7b'} 
                readOnly
                className="mt-1"
              />
              <div className="flex-1">
                <span className="font-bold text-xs text-white block">Smart Mode (qwen2.5:7b)</span>
                <span className="text-[10px] text-slate-400 block mt-1 leading-normal">
                  Requires ~4.7 GB disk space. Highly analytical, handles complex quotation logic. Recommended for systems with 16GB+ RAM.
                </span>
              </div>
              {activeModel === 'qwen2.5:7b' && <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />}
            </div>

          </div>

          {/* Model downloading status */}
          {downloading && (
            <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl space-y-2">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span className="animate-pulse">{progressStatus}</span>
                <span className="font-mono">{progressPercent}%</span>
              </div>
              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* Panel 2: Backup & Database Health */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-premium">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-outfit font-bold text-sm text-white">Local Storage & Backups</h3>
              <p className="text-slate-500 text-[10px] uppercase font-semibold mt-0.5">Database self-healing</p>
            </div>
          </div>
          
          <div className="divider h-px bg-slate-800"></div>

          <div className="space-y-4 text-xs leading-relaxed text-slate-350">
            <div className="flex items-start gap-2 bg-slate-950/30 border border-slate-850 p-3 rounded-xl">
              <HardDrive className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-white block">Active Database Location:</span>
                <span className="font-mono text-[10px] text-slate-500 block mt-0.5 break-all">
                  Documents/TransoftQuotationAI/database/database.db
                </span>
              </div>
            </div>

            <p>
              The application automatically backs up all local database tables (Quotations, Product Catalog, Customers, and audit logs) **daily at 18:00** and **every time you exit the application**.
            </p>

            <div className="pt-2">
              <button
                onClick={handleForceBackup}
                disabled={backupLoading}
                className="w-full bg-slate-950 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-white font-semibold py-2 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition active:scale-95 disabled:opacity-50"
              >
                {backupLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />}
                Trigger Manual Backup Now
              </button>
            </div>

            {backupMessage && (
              <div className={`p-3 border rounded-xl text-[10px] ${
                backupMessage.startsWith('✓') 
                  ? 'bg-emerald-950/20 border-emerald-800/20 text-emerald-400' 
                  : 'bg-red-950/20 border-red-800/20 text-red-400'
              }`}>
                {backupMessage}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Warning note */}
      <div className="flex items-start gap-3 bg-blue-950/15 border border-blue-900/30 p-4 rounded-2xl text-xs text-blue-300">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-blue-400" />
        <div>
          <span className="font-bold text-white block">Offline Execution Mode</span>
          <span className="leading-relaxed mt-0.5 block text-slate-400">
            Transoft AI Quotation Master runs entirely on your local machine. No client details, quotation totals, or scanned items are transmitted over the internet. Internet connection is only required when installing new LLM model files.
          </span>
        </div>
      </div>

    </div>
  );
};
