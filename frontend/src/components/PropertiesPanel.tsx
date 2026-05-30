import React from 'react';
import { useAppStore } from '../store/store';
import { Settings, BarChart2, ShieldAlert, FileText, Info, HelpCircle } from 'lucide-react';

export const PropertiesPanel: React.FC = () => {
  const activeQuotation = useAppStore(state => state.activeQuotation);
  const selectedIndex = useAppStore(state => state.selectedLineItemIndex);
  const setSelectedIndex = useAppStore(state => state.setSelectedLineItemIndex);
  const updateLineItem = useAppStore(state => state.updateLineItem);
  const products = useAppStore(state => state.products);

  if (!activeQuotation || selectedIndex === null) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-slate-500 border-l border-slate-900 select-none">
        <Info className="w-8 h-8 text-slate-650 mb-2" />
        <h4 className="text-xs font-semibold text-slate-400">No Item Selected</h4>
        <p className="text-[10px] text-slate-500 mt-1 max-w-[200px]">Click any cell or row in the quotation items table to inspect its advanced settings here.</p>
      </div>
    );
  }

  const tableBlock = activeQuotation.blocks.find(b => b.type === 'table');
  const items = tableBlock?.content.items || [];
  const item = items[selectedIndex];

  if (!item) {
    return (
      <div className="h-full flex items-center justify-center p-6 text-slate-500 border-l border-slate-900 select-none">
        <span className="text-[10px] italic">Invalid selection index.</span>
      </div>
    );
  }

  // Find standard price from database to compute margins
  const matchedProd = products.find(p => ((p.name || '').toLowerCase().trim()) === ((item.product_name || '').toLowerCase().trim()));
  const standardPrice = matchedProd ? matchedProd.price : 0.0;
  
  // Calculate margin markup percentage
  const docRate = item.unit_rate || 0.0;
  let markupPct = 0.0;
  if (standardPrice > 0) {
    markupPct = ((docRate - standardPrice) / standardPrice) * 100;
  }

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 border-l border-slate-900 overflow-y-auto">
      
      {/* Header */}
      <div className="p-4 border-b border-slate-900 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-blue-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Inspector Properties</span>
        </div>
        <button
          onClick={() => setSelectedIndex(null)}
          className="text-[10px] text-slate-500 hover:text-slate-300 font-bold uppercase"
        >
          Close
        </button>
      </div>

      {/* Product Details Section */}
      <div className="p-4 border-b border-slate-900 space-y-3">
        <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Item Mapping</div>
        <div>
          <label className="text-[10px] text-slate-400 font-medium">Product Name</label>
          <input
            type="text"
            value={item.product_name}
            onChange={(e) => updateLineItem(selectedIndex, 'product_name', e.target.value)}
            className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs text-white outline-none focus:border-blue-500 mt-1 font-semibold"
          />
        </div>
        
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-slate-400 font-medium">HSN / SAC Code</label>
            <input
              type="text"
              value={item.hsn_sac}
              onChange={(e) => updateLineItem(selectedIndex, 'hsn_sac', e.target.value)}
              className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs text-white font-mono outline-none focus:border-blue-500 mt-1 text-center"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 font-medium">Unit Type</label>
            <input
              type="text"
              value={item.unit || 'Nos'}
              onChange={(e) => updateLineItem(selectedIndex, 'unit', e.target.value)}
              className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs text-white outline-none focus:border-blue-500 mt-1 text-center"
            />
          </div>
        </div>
      </div>

      {/* Pricing and Margins Section */}
      <div className="p-4 border-b border-slate-900 space-y-3">
        <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-1.5">
          <BarChart2 className="w-3.5 h-3.5" />
          <span>Pricing & Margin analysis</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] text-slate-400 font-medium">Document Rate</label>
            <input
              type="number"
              value={item.unit_rate}
              onChange={(e) => updateLineItem(selectedIndex, 'unit_rate', Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs font-mono text-white outline-none focus:border-blue-500 mt-1 text-right"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 font-medium">Qty Required</label>
            <input
              type="number"
              value={item.qty}
              onChange={(e) => updateLineItem(selectedIndex, 'qty', Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs font-mono text-white outline-none focus:border-blue-500 mt-1 text-center"
            />
          </div>
        </div>

        {standardPrice > 0 ? (
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 space-y-1.5">
            <div className="flex justify-between text-[10px]">
              <span className="text-slate-500 font-medium">Base Catalog Rate:</span>
              <span className="font-mono text-slate-300">₹{standardPrice.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-[10px]">
              <span className="text-slate-500 font-medium">Margin markup:</span>
              <span className={`font-mono font-bold ${markupPct >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {markupPct >= 0 ? '+' : ''}{markupPct.toFixed(1)}%
              </span>
            </div>
          </div>
        ) : (
          <div className="text-[9px] text-slate-500 bg-slate-950 p-2 rounded-lg border border-slate-850 italic text-center">
            This item is not registered in the standard database catalog catalog.
          </div>
        )}
      </div>

      {/* Tax Breakdown Section */}
      <div className="p-4 border-b border-slate-900 space-y-3">
        <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">GST Tax Inspector</div>
        
        <div>
          <label className="text-[10px] text-slate-400 font-medium">GST Percentage (%)</label>
          <select
            value={item.gst_percentage}
            onChange={(e) => updateLineItem(selectedIndex, 'gst_percentage', Number(e.target.value))}
            className="w-full bg-slate-900 border border-slate-850 px-2.5 py-1.5 rounded-lg text-xs text-white outline-none focus:border-blue-500 mt-1"
          >
            <option value="0">0% (GST Exempt)</option>
            <option value="5">5% (Essential Goods)</option>
            <option value="12">12% (Standard rate 1)</option>
            <option value="18">18% (Standard rate 2)</option>
            <option value="28">28% (Luxury / CCTV)</option>
          </select>
        </div>

        <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 text-[10px] space-y-1.5 font-mono">
          <div className="flex justify-between">
            <span className="text-slate-500 font-medium">Taxable Amount:</span>
            <span className="text-slate-300">₹{item.taxable_amount?.toLocaleString('en-IN') || '0.00'}</span>
          </div>
          {activeQuotation.tax_type === 'CGST_SGST' ? (
            <>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">CGST:</span>
                <span className="text-slate-300">₹{item.cgst_amount?.toLocaleString('en-IN') || '0.00'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">SGST:</span>
                <span className="text-slate-300">₹{item.sgst_amount?.toLocaleString('en-IN') || '0.00'}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between">
              <span className="text-slate-500 font-medium">IGST:</span>
              <span className="text-slate-300">₹{item.igst_amount?.toLocaleString('en-IN') || '0.00'}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-900 pt-1.5 font-bold">
            <span className="text-slate-400">Line Total:</span>
            <span className="text-blue-400">₹{item.total_amount?.toLocaleString('en-IN') || '0.00'}</span>
          </div>
        </div>
      </div>

      {/* Multiline specs Description Section */}
      <div className="p-4 space-y-2 flex-1 flex flex-col min-h-40">
        <div className="text-[9px] uppercase font-bold text-slate-500 tracking-wider flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5" />
          <span>Multiline Specs & Description</span>
        </div>
        <textarea
          value={item.technical_description}
          onChange={(e) => updateLineItem(selectedIndex, 'technical_description', e.target.value)}
          placeholder="Enter item specs and technical description..."
          className="flex-1 w-full bg-slate-900 border border-slate-850 p-2.5 rounded-xl text-xs text-white outline-none focus:border-blue-500 resize-none font-mono leading-relaxed"
        />
      </div>

    </div>
  );
};
export default PropertiesPanel;
