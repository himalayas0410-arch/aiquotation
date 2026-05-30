import React from 'react';
import { useAppStore } from '../store/store';
import { api } from '../services/api';
import { 
  FileText, Percent, Truck, Scale, Sparkles, Plus, Info, 
  Layers, CheckCircle, HelpCircle
} from 'lucide-react';

export const DocumentSettings: React.FC = () => {
  const activeQuotation = useAppStore(state => state.activeQuotation);
  const updateQuotationMetadata = useAppStore(state => state.updateQuotationMetadata);
  const addLineItem = useAppStore(state => state.addLineItem);
  const suggestions = useAppStore(state => state.suggestions);

  if (!activeQuotation) {
    return (
      <div className="h-full flex items-center justify-center p-6 text-slate-500 text-xs italic bg-slate-950 border-l border-slate-900 select-none">
        No active quotation.
      </div>
    );
  }

  const {
    tax_type,
    discount_amount,
    discount_type,
    freight_charges,
    tcs_percentage,
    subtotal,
    cgst_total,
    sgst_total,
    igst_total,
    tcs_amount,
    grand_total,
    amount_in_words,
    subject,
    date
  } = activeQuotation;

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 border-l border-slate-900 overflow-y-auto p-4 space-y-5">
      
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
        <Layers className="w-4 h-4 text-blue-400" />
        <span className="text-xs font-bold uppercase tracking-wider text-slate-350">Document Settings</span>
      </div>

      {/* Basic Settings */}
      <div className="space-y-3">
        <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Document Metadata</span>
        
        <div>
          <label className="text-[10px] text-slate-400 font-medium">Subject / Project Title</label>
          <input
            type="text"
            value={subject || ''}
            onChange={(e) => updateQuotationMetadata({ subject: e.target.value })}
            placeholder="e.g. CCTV Implementation for Office"
            className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs text-white outline-none focus:border-blue-500 mt-1"
          />
        </div>

        <div>
          <label className="text-[10px] text-slate-400 font-medium">Document Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => updateQuotationMetadata({ date: e.target.value })}
            className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs text-white outline-none focus:border-blue-500 mt-1 font-mono"
          />
        </div>
      </div>

      {/* Tax and Discounts */}
      <div className="space-y-3">
        <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Financial Modifiers</span>
        
        {/* Tax Scheme */}
        <div>
          <label className="text-[10px] text-slate-400 font-medium">Tax Scheme</label>
          <select
            value={tax_type}
            onChange={(e) => updateQuotationMetadata({ tax_type: e.target.value as any })}
            className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs text-white outline-none focus:border-blue-500 mt-1"
          >
            <option value="CGST_SGST">Intra-State (CGST + SGST)</option>
            <option value="IGST">Inter-State (IGST)</option>
          </select>
        </div>

        {/* Discounts */}
        <div>
          <label className="text-[10px] text-slate-400 font-medium">Discount Amount</label>
          <div className="flex gap-2 mt-1">
            <input
              type="number"
              value={discount_amount || ''}
              onChange={(e) => updateQuotationMetadata({ discount_amount: Number(e.target.value) || 0 })}
              placeholder="0.00"
              className="flex-1 bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs font-mono text-white outline-none focus:border-blue-500"
            />
            <select
              value={discount_type}
              onChange={(e) => updateQuotationMetadata({ discount_type: e.target.value as any })}
              className="bg-slate-900 border border-slate-850 px-2 rounded-lg text-xs text-white outline-none focus:border-blue-500"
            >
              <option value="absolute">Rupees (₹)</option>
              <option value="percentage">Percent (%)</option>
            </select>
          </div>
        </div>

        {/* Freight & TCS */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-slate-400 font-medium">Freight Charges (₹)</label>
            <input
              type="number"
              value={freight_charges || ''}
              onChange={(e) => updateQuotationMetadata({ freight_charges: Number(e.target.value) || 0 })}
              placeholder="0.00"
              className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs font-mono text-white outline-none focus:border-blue-500 mt-1 text-right"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 font-medium">TCS Percentage (%)</label>
            <input
              type="number"
              value={tcs_percentage || ''}
              onChange={(e) => updateQuotationMetadata({ tcs_percentage: Number(e.target.value) || 0 })}
              placeholder="0.0%"
              className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs font-mono text-white outline-none focus:border-blue-500 mt-1 text-center"
            />
          </div>
        </div>
      </div>

      {/* Financial Summary */}
      <div className="space-y-3">
        <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Financial Summary</span>
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-850 text-xs space-y-2 font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500">Subtotal:</span>
            <span className="text-slate-300">₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
          {tax_type === 'CGST_SGST' ? (
            <>
              <div className="flex justify-between">
                <span className="text-slate-500">CGST Total:</span>
                <span className="text-slate-300">₹{cgst_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">SGST Total:</span>
                <span className="text-slate-300">₹{sgst_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between">
              <span className="text-slate-500">IGST Total:</span>
              <span className="text-slate-300">₹{igst_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          )}
          {freight_charges > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-500">Freight:</span>
              <span className="text-slate-300">₹{freight_charges.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          )}
          {tcs_amount > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-500">TCS ({tcs_percentage}%):</span>
              <span className="text-slate-300">₹{tcs_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-900 pt-2 font-bold text-sm">
            <span className="text-slate-400">Grand Total:</span>
            <span className="text-blue-400">₹{grand_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
        </div>
      </div>

      {/* AI Recommendations from Graph Engine */}
      <div className="space-y-3 flex-1 flex flex-col">
        <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
          <span>AI Graph Recommendations</span>
        </span>
        
        {suggestions.length > 0 ? (
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {suggestions.map((sug, idx) => (
              <div 
                key={idx} 
                className="p-2.5 bg-slate-900/60 border border-slate-850 rounded-xl flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-white truncate" title={sug.name}>{sug.name}</div>
                  <div className="text-[8px] text-slate-500">Required accessory | Ratio: {sug.qty} Nos</div>
                </div>
                <button
                  onClick={() => addLineItem({
                    product_name: sug.name,
                    technical_description: sug.technical_description,
                    hsn_sac: sug.hsn,
                    qty: sug.qty,
                    unit: sug.unit,
                    unit_rate: sug.unit_rate,
                    gst_percentage: sug.gst_percentage
                  })}
                  className="bg-blue-600 hover:bg-blue-500 p-1 rounded text-white transition shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-[9.5px] text-slate-600 italic p-3 bg-slate-950/20 border border-dashed border-slate-850 rounded-xl text-center flex-1 flex items-center justify-center">
            No accessories recommended for current items list.
          </div>
        )}
      </div>

    </div>
  );
};
export default DocumentSettings;
