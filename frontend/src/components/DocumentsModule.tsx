import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/store';
import { api } from '../services/api';
import { 
  FileText, Calendar, Users, Search, Download, Filter, 
  Eye, EyeOff, Loader2, ArrowLeft, RefreshCw, X, ChevronRight 
} from 'lucide-react';

export const DocumentsModule: React.FC = () => {
  const [files, setFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const setSelectedQuotationProfile = useAppStore(state => state.setSelectedQuotationProfile);

  // Filters State
  const [search, setSearch] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');
  const [fileType, setFileType] = useState('all'); // all, pdf, excel
  const [selectedParty, setSelectedParty] = useState('');

  // Preview State
  const [selectedFile, setSelectedFile] = useState<any | null>(null);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const data = await api.getUploadedFiles();
      setFiles(data || []);
    } catch (err: any) {
      console.error(err);
      alert("Failed to load documents: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const handleClearFilters = () => {
    setSearch('');
    setDateStart('');
    setDateEnd('');
    setFileType('all');
    setSelectedParty('');
  };

  // Filtered files
  const filteredFiles = files.filter(f => {
    const filename = (f.filename || '').toLowerCase();
    const matchesSearch = filename.includes(search.toLowerCase());
    
    // File type match
    let matchesType = true;
    if (fileType === 'pdf') {
      matchesType = filename.endsWith('.pdf');
    } else if (fileType === 'excel') {
      matchesType = filename.endsWith('.xlsx') || filename.endsWith('.xls') || filename.endsWith('.csv');
    }

    // Date range match
    let matchesDate = true;
    if (f.upload_date) {
      const uploadTime = new Date(f.upload_date).getTime();
      if (dateStart) {
        const startTime = new Date(dateStart).getTime();
        if (uploadTime < startTime) matchesDate = false;
      }
      if (dateEnd) {
        const endTime = new Date(dateEnd).getTime() + 86400000; // end of day
        if (uploadTime > endTime) matchesDate = false;
      }
    }

    // Party match (if party_name exists or client_id/customer info)
    const matchesParty = !selectedParty || 
      (f.party_name && f.party_name.toLowerCase().includes(selectedParty.toLowerCase())) ||
      (f.customer_name && f.customer_name.toLowerCase().includes(selectedParty.toLowerCase()));

    return matchesSearch && matchesType && matchesDate && matchesParty;
  });

  const getPreviewUrl = (file: any) => {
    return `http://localhost:8000/api/v1/ocr/files/${file.id}?token=${localStorage.getItem("token") || ""}`;
  };

  const handleOpenLinkedQuote = async (qoid: number) => {
    try {
      useAppStore.setState({ isLoading: true });
      const qDoc = await api.getQuotation(qoid);
      setSelectedQuotationProfile(qDoc);
    } catch (err: any) {
      alert("Failed to load quote details: " + err.message);
    } finally {
      useAppStore.setState({ isLoading: false });
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn text-slate-100 font-sans h-full flex flex-col">
      {/* Page Header */}
      <div className="flex justify-between items-center border-b border-slate-850 pb-4 shrink-0">
        <div>
          <h1 className="text-xl font-outfit font-extrabold text-white flex items-center gap-2 uppercase tracking-wide">
            <FileText className="w-5 h-5 text-blue-500" />
            Document Archive Center
          </h1>
          <p className="text-[10px] text-slate-500 mt-1">
            Browse, filter, and inspect PDFs, Excel sheets, and AI raw extractions
          </p>
        </div>
        <button
          onClick={fetchFiles}
          className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:bg-slate-800 transition text-slate-400 hover:text-white"
          title="Reload Archive"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex gap-6 overflow-hidden min-h-0">
        
        {/* Left Side: Table & Filters */}
        <div className={`flex flex-col h-full overflow-hidden transition-all duration-300 ${selectedFile ? 'w-3/5' : 'w-full'}`}>
          {/* Filters Bar */}
          <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-4 mb-4 grid grid-cols-1 md:grid-cols-5 gap-3 shrink-0">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search file name..."
                className="w-full bg-slate-950 border border-slate-800 pl-8 pr-3 py-1.5 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* File Type */}
            <select
              value={fileType}
              onChange={(e) => setFileType(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value="all">All File Types</option>
              <option value="pdf">PDF Documents</option>
              <option value="excel">Excel / CSV Lists</option>
            </select>

            {/* Date Window */}
            <input
              type="date"
              value={dateStart}
              onChange={(e) => setDateStart(e.target.value)}
              title="Start Date"
              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
            />

            <input
              type="date"
              value={dateEnd}
              onChange={(e) => setDateEnd(e.target.value)}
              title="End Date"
              className="bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-300 focus:outline-none focus:border-blue-500"
            />

            {/* Clear Filters */}
            <button
              onClick={handleClearFilters}
              className="border border-slate-800 hover:border-slate-700 bg-slate-950 text-slate-400 hover:text-white rounded-lg text-xs font-bold uppercase transition"
            >
              Reset Filters
            </button>
          </div>

          {/* Table Container */}
          <div className="flex-1 bg-slate-900/20 border border-slate-855 rounded-2xl overflow-hidden flex flex-col min-h-0">
            <div className="overflow-y-auto flex-1">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-850 bg-slate-900/40 text-[9px] uppercase font-extrabold text-slate-400 tracking-wider sticky top-0 z-10">
                    <th className="py-3 px-4">Document Title</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Upload Date</th>
                    <th className="py-3 px-4">Associated Quote</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/60 font-medium">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-500 italic">
                        <Loader2 className="w-6 h-6 animate-spin text-blue-500 mx-auto mb-2" />
                        Scanning archive files database...
                      </td>
                    </tr>
                  ) : filteredFiles.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-500 italic">
                        No files in archive matching search filters.
                      </td>
                    </tr>
                  ) : (
                    filteredFiles.map((file) => {
                      const isPdf = file.filename?.toLowerCase().endsWith('.pdf');
                      const isExcel = file.filename?.toLowerCase().match(/\.(xlsx|xls|csv)$/);
                      
                      return (
                        <tr 
                          key={file.id}
                          onClick={() => setSelectedFile(file)}
                          className={`hover:bg-slate-900/35 transition cursor-pointer group ${selectedFile?.id === file.id ? 'bg-blue-950/20 border-l-2 border-l-blue-500' : ''}`}
                        >
                          <td className="py-3 px-4">
                            <span className="font-bold text-white group-hover:text-blue-400 transition block truncate max-w-[200px]" title={file.filename}>
                              {file.filename}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded font-mono uppercase ${
                              isPdf 
                                ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
                                : isExcel 
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700'
                            }`}>
                              {isPdf ? 'PDF' : isExcel ? 'Excel' : 'File'}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-[10px] text-slate-450">
                            {file.upload_date ? new Date(file.upload_date).toLocaleString() : 'N/A'}
                          </td>
                          <td className="py-3 px-4">
                            {file.qoid ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenLinkedQuote(file.qoid);
                                }}
                                className="text-[9px] font-bold font-mono text-blue-400 hover:underline flex items-center gap-1"
                              >
                                View revision ID: #{file.qoid}
                              </button>
                            ) : (
                              <span className="text-[9px] text-slate-500 italic">Unassigned</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <div className="flex justify-center gap-1">
                              <a
                                href={getPreviewUrl(file)}
                                download={file.filename}
                                onClick={(e) => e.stopPropagation()}
                                className="p-1 hover:bg-slate-850 rounded text-slate-400 hover:text-white transition"
                                title="Download File"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Side: Inline Document Preview Panel */}
        {selectedFile && (
          <div className="w-2/5 h-full bg-slate-900/60 border border-slate-850 rounded-2xl flex flex-col overflow-hidden shadow-2xl animate-slideLeft">
            {/* Preview Panel Header */}
            <div className="bg-slate-950 border-b border-slate-800 px-4 py-3 flex justify-between items-center shrink-0">
              <div className="min-w-0">
                <h3 className="font-bold text-xs text-white truncate" title={selectedFile.filename}>
                  {selectedFile.filename}
                </h3>
                <span className="text-[9px] text-slate-500 block font-mono mt-0.5">
                  ID: #{selectedFile.id} &bull; Uploaded: {new Date(selectedFile.upload_date).toLocaleDateString()}
                </span>
              </div>
              <button
                onClick={() => setSelectedFile(null)}
                className="p-1 hover:bg-slate-800 text-slate-450 hover:text-white rounded-lg transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Preview Frame */}
            <div className="flex-1 bg-slate-950 p-2 overflow-hidden flex items-center justify-center relative">
              {selectedFile.filename.toLowerCase().endsWith('.pdf') ? (
                <iframe 
                  src={getPreviewUrl(selectedFile) + "#toolbar=0"} 
                  className="w-full h-full rounded-xl border border-slate-850 bg-white" 
                  title="PDF Preview"
                />
              ) : (
                <div className="text-center p-6 space-y-4">
                  <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-white">Excel Document Preview</p>
                    <p className="text-[10px] text-slate-500 max-w-[200px] mx-auto leading-normal">
                      Sheet file data extraction is fully mapped. Click below to download standard XLSX catalog structure.
                    </p>
                  </div>
                  <a
                    href={getPreviewUrl(selectedFile)}
                    download={selectedFile.filename}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase transition active:scale-95 shadow-lg shadow-blue-500/15"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download File
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
export default DocumentsModule;
