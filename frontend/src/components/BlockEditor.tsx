import React, { useState } from 'react';
import { useAppStore } from '../store/store';
import type { DocumentBlock, LineItem } from '../store/store';
import { 
  GripVertical, Plus, Trash2, ChevronDown, Sparkles, PlusCircle, AlertCircle, Trash
} from 'lucide-react';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import logoImg from '../assets/logo.png';

interface BlockItemProps {
  block: DocumentBlock;
  onDelete: (id: string) => void;
  onUpdate: (id: string, content: any) => void;
  isPreview?: boolean;
}

const BlockItem: React.FC<BlockItemProps> = ({ block, onDelete, onUpdate, isPreview = false }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const products = useAppStore(state => state.products);
  const suggestions = useAppStore(state => state.suggestions);
  
  const addLineItem = useAppStore(state => state.addLineItem);
  const updateLineItem = useAppStore(state => state.updateLineItem);
  const deleteLineItem = useAppStore(state => state.deleteLineItem);
  
  const selectedLineItemIndex = useAppStore(state => state.selectedLineItemIndex);
  const setSelectedLineItemIndex = useAppStore(state => state.setSelectedLineItemIndex);
  
  const activeQuotation = useAppStore(state => state.activeQuotation);

  const [activeRowSearch, setActiveRowSearch] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
    position: 'relative' as const,
  };

  const isLocked = ['header', 'customer', 'table', 'signature'].includes(block.type);

  // Drag over handlers for table block drop zones
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    try {
      const dataStr = e.dataTransfer.getData("application/json");
      if (dataStr) {
        const dragItem = JSON.parse(dataStr);
        if (dragItem && dragItem.product_name) {
          addLineItem(dragItem);
        }
      }
    } catch (err) {
      console.error("Drop error:", err);
    }
  };

  const renderBlockContent = () => {
    switch (block.type) {
      case 'header':
        if (isPreview) {
          return (
            <div className="flex justify-between items-center pb-4 border-b-2 border-blue-600">
              <div className="flex items-center gap-4 flex-1">
                {block.content.logo && (
                  <img src={logoImg} alt="TRANSOFT INFOTECH LOGO" className="w-48 h-48 object-contain" />
                )}
                <div>
                  <div className="font-outfit text-2xl font-extrabold text-blue-900 tracking-wide leading-none">
                    {block.content.company || 'TRANSOFT INFOTECH'}
                  </div>
                  <div className="text-[7.5px] font-bold text-slate-500 uppercase tracking-widest mt-2 leading-relaxed max-w-xl">
                    Computer Hardware & Software, Electrical & Electronic Kits, Networking, Corporate Training.<br />
                    Customized Software Solutions, Mobile App Development, E-Commerce Solutions, Plagiarism Checker
                  </div>
                </div>
              </div>
              <div className="text-right text-[8.5px] text-slate-500 leading-normal font-medium max-w-xs shrink-0">
                <strong>GSTIN: 09AANPA0445N1ZK</strong><br />
                info@tinfotech.com | www.tinfotech.com<br />
                31/472-C, Sultan Ganj Crossing, Bye Pass Road, Agra, UP - 282004<br />
                PH: 0562-4004458 | Mobile: 9837066344
              </div>
            </div>
          );
        }
        return (
          <div className="flex flex-col gap-2 pb-4 border-b-2 border-blue-600">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4 flex-1">
                {block.content.logo && (
                  <img src={logoImg} alt="TRANSOFT INFOTECH LOGO" className="w-48 h-48 object-contain" />
                )}
                <div className="flex-1">
                  <input
                    type="text"
                    value={block.content.company || 'TRANSOFT INFOTECH'}
                    onChange={(e) => onUpdate(block.id, { company: e.target.value })}
                    className="font-outfit text-2xl font-extrabold text-blue-900 tracking-wide bg-transparent hover:bg-slate-100 focus:bg-slate-100 rounded px-1.5 py-0.5 border border-transparent focus:border-blue-500 outline-none w-full"
                  />
                  <div className="text-[7.5px] font-bold text-slate-500 uppercase tracking-widest mt-2 leading-relaxed max-w-xl ml-1.5">
                    Computer Hardware & Software, Electrical & Electronic Kits, Networking, Corporate Training.<br />
                    Customized Software Solutions, Mobile App Development, E-Commerce Solutions, Plagiarism Checker
                  </div>
                </div>
              </div>
              <div className="text-right text-[8.5px] text-slate-500 leading-normal font-medium max-w-xs shrink-0">
                <strong>GSTIN: 09AANPA0445N1ZK</strong><br />
                info@tinfotech.com | www.tinfotech.com<br />
                31/472-C, Sultan Ganj Crossing, Bye Pass Road, Agra, UP - 282004<br />
                PH: 0562-4004458 | Mobile: 9837066344
              </div>
            </div>
            <div className="flex items-center gap-2 mt-1 no-print">
              <label className="flex items-center gap-1.5 text-[10px] text-slate-500 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={!!block.content.logo}
                  onChange={(e) => onUpdate(block.id, { logo: e.target.checked })}
                  className="rounded border-slate-350 text-blue-600 focus:ring-blue-500 w-3 h-3"
                />
                <span>Show Company Logo</span>
              </label>
            </div>
          </div>
        );

      case 'customer':
        if (isPreview) {
          return (
            <div className="flex justify-between items-start gap-4 text-xs font-sans mt-2">
              {/* Left Column: Customer details */}
              <div className="w-[40%] space-y-1">
                <div className="font-bold text-slate-800">To,</div>
                <div className="font-extrabold text-blue-900 text-sm uppercase">
                  {block.content.name || 'New Customer'}
                </div>
                <div className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {block.content.address || 'Client Address'}
                </div>
                {block.content.gstin && (
                  <div className="font-bold text-slate-805 font-mono text-[10px] mt-1">
                    GSTIN: {block.content.gstin}
                  </div>
                )}
              </div>
              
              {/* Center Column: Quotation title */}
              <div className="w-[20%] text-center self-center">
                <div className="font-outfit text-base font-bold text-slate-900 border-b border-black pb-0.5 inline-block uppercase tracking-wider">
                  Quotation
                </div>
              </div>
              
              {/* Right Column: Reference & Date */}
              <div className="w-[40%] text-right space-y-1">
                <div className="font-bold text-slate-900 font-mono text-[10.5px]">
                  GSTIN: 09AANPA0445N1ZK
                </div>
                <div className="text-slate-700">
                  Ref No: <span className="font-semibold text-blue-900 font-mono">{activeQuotation?.quotation_number}</span>
                </div>
                <div className="text-slate-700">
                  Date: <span className="font-semibold font-mono">{activeQuotation?.date?.split('-').reverse().join('/')}</span>
                </div>
              </div>
            </div>
          );
        }
        return (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex justify-between gap-6">
            <div className="w-1/2 space-y-2">
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">Prepared For</span>
              <input
                type="text"
                value={block.content.name || ''}
                onChange={(e) => onUpdate(block.id, { name: e.target.value })}
                placeholder="Client Name / Business Name"
                className="font-bold text-sm text-blue-950 bg-transparent hover:bg-slate-100 focus:bg-slate-100 border border-transparent focus:border-blue-500 rounded px-1 py-0.5 outline-none w-full"
              />
              <textarea
                value={block.content.address || ''}
                onChange={(e) => onUpdate(block.id, { address: e.target.value })}
                placeholder="Client Billing Address details..."
                rows={2}
                className="text-xs text-slate-600 bg-transparent hover:bg-slate-100 focus:bg-slate-100 border border-transparent focus:border-blue-500 rounded px-1 py-0.5 outline-none w-full resize-none leading-relaxed"
              />
            </div>
            <div className="w-1/2 text-right space-y-2 text-xs">
              <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider block">Tax & Reference Info</span>
              <div className="flex items-center justify-end gap-1.5">
                <span className="text-[10px] text-slate-500">GSTIN:</span>
                <input
                  type="text"
                  value={block.content.gstin || ''}
                  onChange={(e) => onUpdate(block.id, { gstin: e.target.value.toUpperCase() })}
                  placeholder="Client GSTIN (Optional)"
                  className="bg-transparent text-right font-mono font-bold text-slate-800 hover:bg-slate-100 focus:bg-slate-100 border border-transparent focus:border-blue-500 rounded px-1 py-0.5 outline-none w-32"
                />
              </div>
              <div className="text-[10px] text-slate-500 leading-normal">
                Place of Supply: Uttar Pradesh (09)<br />
                Currency: INR (₹)
              </div>
            </div>
          </div>
        );

      case 'table':
        const items = block.content.items || [];
        
        // Sum aggregations for the A4 invoice preview
        const totalQty = items.reduce((sum: number, it: any) => sum + (Number(it.qty) || 0), 0);
        const totalTax = items.reduce((sum: number, it: any) => sum + (Number(it.tax_amount) || 0), 0);
        const totalAmount = items.reduce((sum: number, it: any) => sum + (Number(it.total_amount) || 0), 0);
        
        // Group items by GST rate for the tax analysis block
        const gstGroups = items.reduce((acc: any, it: any) => {
          const rate = Number(it.gst_percentage) || 18;
          const taxable = Number(it.discounted_taxable) || Number(it.taxable_amount) || 0;
          const tax = Number(it.tax_amount) || 0;
          if (!acc[rate]) {
            acc[rate] = { taxable: 0, tax: 0 };
          }
          acc[rate].taxable += taxable;
          acc[rate].tax += tax;
          return acc;
        }, {});

        const taxAnalysisStr = Object.keys(gstGroups).map(rate => {
          const data = gstGroups[rate];
          return `Taxable Amount: ₹${data.taxable.toLocaleString('en-IN', { minimumFractionDigits: 2 })} GST@${rate}% ₹${data.tax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
        }).join(' | ');

        if (isPreview) {
          return (
            <div className="space-y-3 min-w-[700px]">
              <div className="border border-slate-350 overflow-hidden bg-white">
                <table className="w-full border-collapse text-[10.5px] text-left">
                  <thead>
                    <tr className="bg-blue-900 text-white font-bold border-b border-slate-350">
                      <th className="p-1.5 text-center w-8 border-r border-blue-800">SN</th>
                      <th className="p-1.5 text-left border-r border-blue-800">Description of Goods</th>
                      <th className="p-1.5 text-center w-16 border-r border-blue-800">HSN</th>
                      <th className="p-1.5 text-center w-16 border-r border-blue-800">Qty</th>
                      <th className="p-1.5 text-right w-24 border-r border-blue-800">Unit Rate</th>
                      <th className="p-1.5 text-center w-12 border-r border-blue-800">GST</th>
                      <th className="p-1.5 text-right w-20 border-r border-blue-800">Tax</th>
                      <th className="p-1.5 text-right w-24">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item: LineItem, idx: number) => (
                      <tr 
                        key={idx} 
                        className={`border-b border-slate-300 ${idx % 2 === 1 ? 'bg-slate-50/20' : 'bg-white'}`}
                      >
                        <td className="p-1.5 text-center text-slate-800 font-mono border-r border-slate-300">{idx + 1}</td>
                        <td className="p-1.5 border-r border-slate-300">
                          <div className="font-bold text-slate-900">{item.product_name || 'Standard Item'}</div>
                          {item.technical_description && (
                            <div className="text-[9.5px] text-slate-500 whitespace-pre-wrap leading-relaxed mt-0.5 font-sans">
                              {item.technical_description}
                            </div>
                          )}
                        </td>
                        <td className="p-1.5 text-center font-mono text-slate-700 border-r border-slate-300">{item.hsn_sac}</td>
                        <td className="p-1.5 text-center font-semibold text-slate-800 border-r border-slate-300">
                          {item.qty} {item.unit || 'NOS'}
                        </td>
                        <td className="p-1.5 text-right font-mono font-medium text-slate-800 border-r border-slate-300">
                          {item.unit_rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-1.5 text-center text-slate-700 border-r border-slate-300">{item.gst_percentage}%</td>
                        <td className="p-1.5 text-right font-mono text-slate-650 border-r border-slate-300">
                          {item.tax_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-1.5 text-right font-mono font-bold text-slate-900">
                          {item.total_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                    
                    {/* Sum Totals Row */}
                    {items.length > 0 && (
                      <tr className="bg-white font-bold border-b border-slate-350">
                        <td className="p-1.5 border-r border-slate-300"></td>
                        <td className="p-1.5 border-r border-slate-300"></td>
                        <td className="p-1.5 border-r border-slate-300"></td>
                        <td className="p-1.5 text-center border-r border-slate-300 font-mono text-slate-900">{totalQty}</td>
                        <td colSpan={2} className="p-1.5 text-center border-r border-slate-300 text-slate-700 font-bold">Total</td>
                        <td className="p-1.5 text-right font-mono border-r border-slate-300 text-slate-900">
                          {totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-1.5 text-right font-mono text-slate-950">
                          {totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )}
                    
                    {/* Grand Total Row */}
                    {items.length > 0 && activeQuotation && (
                      <tr className="bg-blue-50/20 font-bold border-b border-slate-350">
                        <td colSpan={4} className="p-2 border-r border-slate-300 text-[10px] font-medium text-slate-800 leading-normal">
                          <strong>Amount in Words:</strong> {block.content.amount_in_words || 'Zero Rupees Only'}
                        </td>
                        <td colSpan={3} className="p-2 text-center border-r border-slate-300 text-slate-800 font-bold">
                          Grand Total
                        </td>
                        <td className="p-2 text-right font-mono text-[12px] text-blue-900">
                          ₹{block.content.grand_total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )}

                    {/* Tax Analysis Row */}
                    {items.length > 0 && (
                      <tr className="bg-white">
                        <td colSpan={8} className="p-2 text-[9.5px] text-slate-700 leading-normal">
                          <strong>Tax Analysis:</strong> {taxAnalysisStr || 'N/A'}
                        </td>
                      </tr>
                    )}

                    {items.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-400 italic">
                          No product items inside document.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        }

        return (
          <div 
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className="space-y-3 min-w-[700px]"
          >
            {/* Spreadsheet Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
              <table className="w-full border-collapse text-[11px] text-left">
                <thead>
                  <tr className="bg-blue-900 text-white font-medium">
                    <th className="p-2 text-center w-8">SN</th>
                    <th className="p-2 text-left">Description & Technical Specifications</th>
                    <th className="p-2 text-center w-16">HSN</th>
                    <th className="p-2 text-center w-14">Qty</th>
                    <th className="p-2 text-center w-12">Unit</th>
                    <th className="p-2 text-right w-20">Rate (₹)</th>
                    <th className="p-2 text-center w-14">GST</th>
                    <th className="p-2 text-right w-16">Tax (₹)</th>
                    <th className="p-2 text-right w-24">Amount (₹)</th>
                    {!isPreview && <th className="p-2 w-8 text-center no-print"></th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((item: LineItem, idx: number) => (
                    <tr 
                      key={idx} 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedLineItemIndex(idx);
                      }}
                      className={`hover:bg-slate-50 transition-colors group cursor-pointer ${
                        selectedLineItemIndex === idx ? 'bg-blue-50/70 border-l-2 border-l-blue-500 font-medium' : ''
                      }`}
                    >
                      <td className="p-2 text-center text-slate-400 font-mono">{idx + 1}</td>
                      <td className="p-1 relative">
                        {/* Inline Editable Inputs */}
                        <input
                          type="text"
                          value={item.product_name}
                          onChange={(e) => {
                            updateLineItem(idx, 'product_name', e.target.value);
                            setSearchQuery(e.target.value);
                          }}
                          onFocus={() => {
                            setActiveRowSearch(idx);
                            setSearchQuery(item.product_name);
                          }}
                          onBlur={() => setTimeout(() => setActiveRowSearch(null), 250)}
                          placeholder="Search product..."
                          className="excel-cell font-bold text-slate-800"
                        />
                        
                        {/* Auto-suggest list */}
                        {activeRowSearch === idx && searchQuery && (
                          <div className="absolute top-full left-1 right-1 mt-1 max-h-48 overflow-y-auto bg-slate-900 border border-slate-800 rounded-lg shadow-premium z-50 divide-y divide-slate-800 text-xs">
                            {products
                              .filter(p => (p.name || '').toLowerCase().includes(searchQuery.toLowerCase()))
                              .slice(0, 5)
                              .map((p) => (
                                <button
                                  key={p.id}
                                  onMouseDown={() => {
                                    updateLineItem(idx, 'product_name', p.name);
                                    updateLineItem(idx, 'technical_description', p.description_template || p.name);
                                    updateLineItem(idx, 'hsn_sac', p.hsn || '');
                                    updateLineItem(idx, 'unit_rate', p.price);
                                    updateLineItem(idx, 'gst_percentage', p.gst);
                                  }}
                                  className="w-full text-left px-3 py-2 hover:bg-blue-500/20 text-white flex justify-between"
                                >
                                  <div>
                                    <div className="font-semibold">{p.name}</div>
                                    <div className="text-[10px] text-slate-400">{p.brand}</div>
                                  </div>
                                  <div className="font-mono text-blue-400 font-semibold">₹{p.price}</div>
                                </button>
                              ))
                            }
                          </div>
                        )}
                        
                        <textarea
                          value={item.technical_description}
                          onChange={(e) => updateLineItem(idx, 'technical_description', e.target.value)}
                          rows={1}
                          placeholder="Technical details..."
                          className="w-full mt-0.5 bg-transparent border-none text-[9.5px] text-slate-500 focus:bg-slate-55 px-2 py-0.5 outline-none resize-none leading-relaxed overflow-hidden"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="text"
                          value={item.hsn_sac}
                          onChange={(e) => updateLineItem(idx, 'hsn_sac', e.target.value)}
                          className="excel-cell text-center font-mono text-slate-650"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          value={item.qty}
                          onChange={(e) => updateLineItem(idx, 'qty', parseFloat(e.target.value) || 0)}
                          className="excel-cell text-center font-semibold text-slate-800"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="text"
                          value={item.unit || 'Nos'}
                          onChange={(e) => updateLineItem(idx, 'unit', e.target.value)}
                          className="excel-cell text-center text-slate-600"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          value={item.unit_rate}
                          onChange={(e) => updateLineItem(idx, 'unit_rate', parseFloat(e.target.value) || 0)}
                          className="excel-cell text-right font-mono font-bold text-slate-800"
                        />
                      </td>
                      <td className="p-1">
                        <input
                          type="number"
                          value={item.gst_percentage}
                          onChange={(e) => updateLineItem(idx, 'gst_percentage', parseFloat(e.target.value) || 0)}
                          className="excel-cell text-center text-slate-600"
                        />
                      </td>
                      <td className="p-2 text-right font-mono text-slate-500">
                        {item.tax_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-2 text-right font-mono font-bold text-slate-900">
                        {item.total_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-1 text-center no-print">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteLineItem(idx);
                            if (selectedLineItemIndex === idx) setSelectedLineItemIndex(null);
                          }}
                          className="p-1 hover:bg-red-50 hover:text-red-600 rounded text-slate-350 transition active:scale-95"
                          title="Delete row"
                        >
                          <Trash className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  
                  {/* Totals Aggregators */}
                  {items.length > 0 && activeQuotation && (
                    <>
                      <tr className="bg-slate-50/50">
                        <td colSpan={7} className="p-2 text-right font-semibold text-slate-500">Subtotal:</td>
                        <td colSpan={2} className="p-2 text-right font-mono font-bold text-slate-700">
                          ₹{block.content.subtotal?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        {!isPreview && <td className="no-print"></td>}
                      </tr>
                      
                      {activeQuotation.discount_amount > 0 && (
                        <tr className="bg-slate-50/50">
                          <td colSpan={7} className="p-2 text-right font-semibold text-slate-500">
                            Discount {activeQuotation.discount_type === 'percentage' ? `(${activeQuotation.discount_amount}%)` : ''}:
                          </td>
                          <td colSpan={2} className="p-2 text-right font-mono font-bold text-red-600">
                            - ₹{block.content.discount_val?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          {!isPreview && <td className="no-print"></td>}
                        </tr>
                      )}
                      
                      {activeQuotation.tax_type === 'IGST' ? (
                        <tr className="bg-slate-50/50">
                          <td colSpan={7} className="p-2 text-right font-semibold text-slate-500">IGST Total:</td>
                          <td colSpan={2} className="p-2 text-right font-mono font-bold text-slate-700">
                            ₹{block.content.igst_total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          {!isPreview && <td className="no-print"></td>}
                        </tr>
                      ) : (
                        <>
                          <tr className="bg-slate-50/50">
                            <td colSpan={7} className="p-2 text-right font-semibold text-slate-500">CGST Total:</td>
                            <td colSpan={2} className="p-2 text-right font-mono font-bold text-slate-700">
                              ₹{block.content.cgst_total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                            {!isPreview && <td className="no-print"></td>}
                          </tr>
                          <tr className="bg-slate-50/50">
                            <td colSpan={7} className="p-2 text-right font-semibold text-slate-500">SGST Total:</td>
                            <td colSpan={2} className="p-2 text-right font-mono font-bold text-slate-700">
                              ₹{block.content.sgst_total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                            {!isPreview && <td className="no-print"></td>}
                          </tr>
                        </>
                      )}

                      {activeQuotation.freight_charges > 0 && (
                        <tr className="bg-slate-50/50">
                          <td colSpan={7} className="p-2 text-right font-semibold text-slate-500">Freight/Transport:</td>
                          <td colSpan={2} className="p-2 text-right font-mono font-bold text-slate-700">
                            ₹{block.content.freight_charges?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          {!isPreview && <td className="no-print"></td>}
                        </tr>
                      )}

                      {activeQuotation.tcs_percentage > 0 && (
                        <tr className="bg-slate-50/50">
                          <td colSpan={7} className="p-2 text-right font-semibold text-slate-500">TCS ({block.content.tcs_percentage}%):</td>
                          <td colSpan={2} className="p-2 text-right font-mono font-bold text-slate-700">
                            ₹{block.content.tcs_amount?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          {!isPreview && <td className="no-print"></td>}
                        </tr>
                      )}

                      <tr className="bg-blue-50/80 font-bold text-slate-900 text-xs">
                        <td colSpan={7} className="p-2 text-right text-blue-900">Grand Total (Rounded):</td>
                        <td colSpan={2} className="p-2 text-right text-blue-900 font-mono text-[13px]">
                          ₹{block.content.grand_total?.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        {!isPreview && <td className="no-print"></td>}
                      </tr>
                    </>
                  )}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-400 italic">
                        No product items inside document. Double-click or drag items from library sidebar to populate rows.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            {items.length > 0 && activeQuotation && (
              <div className="border-l-4 border-blue-500 bg-slate-55 rounded-xl px-4 py-2 text-[10px] text-slate-700 italic font-medium leading-relaxed shadow-sm">
                <strong>Amount in Words:</strong> {block.content.amount_in_words || 'Zero Rupees Only'}
              </div>
            )}
          </div>
        );

      case 'text':
      case 'terms':
        return (
          <div className="space-y-2">
            {isPreview ? (
              block.content.title && (
                <div className="font-outfit text-sm font-bold text-blue-900 border-b border-slate-200 pb-1 mt-2">
                  {block.content.title}
                </div>
              )
            ) : (
              <input
                type="text"
                value={block.content.title || ''}
                onChange={(e) => onUpdate(block.id, { title: e.target.value })}
                placeholder="Section Header (e.g. Terms & Conditions)"
                className="font-outfit text-sm font-bold text-blue-900 border-b border-transparent hover:border-slate-200 focus:border-blue-500 rounded px-1.5 py-0.5 bg-transparent outline-none w-full mt-2"
              />
            )}
            
            {block.type === 'terms' ? (
              <ol className="list-decimal pl-5 space-y-1 text-slate-700 text-xs pt-1">
                {(block.content.body || '').split('\n').filter((l: string) => l.trim()).map((line: string, lidx: number) => (
                  <li key={lidx}>{line.replace(/^\d+\.\s*/, '')}</li>
                ))}
              </ol>
            ) : (
              <div className="text-slate-700 text-xs leading-relaxed whitespace-pre-wrap px-1.5 pt-1">
                {block.content.body || 'Type proposal body content here...'}
              </div>
            )}
            
            {/* Inline Editor Textarea for terms/body */}
            {!isPreview && (
              <textarea
                value={block.content.body || ''}
                onChange={(e) => onUpdate(block.id, { body: e.target.value })}
                placeholder="Edit content body..."
                rows={block.type === 'terms' ? 3 : 2}
                className="w-full mt-2 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl p-2.5 text-xs text-slate-800 outline-none resize-none no-print"
              />
            )}
          </div>
        );

      case 'signature':
        return (
          <div className="flex flex-col items-end pt-4">
            {isPreview && (
              <div className="text-right text-xs text-slate-700 mr-2 mb-4 font-sans leading-relaxed">
                <div>With thanks and best regards,</div>
                <div className="font-semibold mt-1">Yours Sincerely</div>
              </div>
            )}
            <div className="text-center w-56 text-xs space-y-1">
              <div className="text-slate-650 font-medium">For <strong>TRANSOFT INFOTECH</strong></div>
              <div className="border-t border-slate-350 mt-10 pt-1">
                {isPreview ? (
                  <div className="font-semibold text-blue-900 py-0.5">
                    {block.content.signer_name || 'Gopal Agarwal(9837066344)'}
                  </div>
                ) : (
                  <input
                    type="text"
                    value={block.content.signer_name || 'Gopal Agarwal(9837066344)'}
                    onChange={(e) => onUpdate(block.id, { signer_name: e.target.value })}
                    placeholder="Signer Title"
                    className="bg-transparent text-center font-semibold text-blue-900 hover:bg-slate-100 focus:bg-slate-100 border border-transparent focus:border-blue-500 rounded px-1 py-0.5 outline-none w-full"
                  />
                )}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="relative group transition-all"
    >
      {/* Absolute floating block controls (Notion-style, visible on hover) */}
      {!isPreview && (
        <div className="absolute -left-10 top-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity no-print z-20">
          <button
            {...attributes}
            {...listeners}
            className="p-1 bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-700 border border-slate-200 rounded cursor-grab active:cursor-grabbing shadow-sm"
            title="Drag block to reorder"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </button>
          {!isLocked && (
            <button
              onClick={() => onDelete(block.id)}
              className="p-1 bg-white hover:bg-red-50 text-slate-400 hover:text-red-500 border border-slate-200 rounded shadow-sm transition"
              title="Delete Block"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      <div className={`transition-all rounded-xl p-1 ${isPreview ? '' : 'hover:bg-slate-50/50'}`}>
        {renderBlockContent()}
      </div>
    </div>
  );
};

interface BlockEditorProps {
  isPreview?: boolean;
}

export const BlockEditor: React.FC<BlockEditorProps> = ({ isPreview = false }) => {
  const activeQuotation = useAppStore(state => state.activeQuotation);
  const reorderBlocks = useAppStore(state => state.reorderBlocks);
  const deleteBlock = useAppStore(state => state.deleteBlock);
  const updateBlockContent = useAppStore(state => state.updateBlockContent);
  const addBlock = useAppStore(state => state.addBlock);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  if (!activeQuotation) return null;

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    
    if (active.id !== over.id) {
      const oldIndex = activeQuotation.blocks.findIndex(b => b.id === active.id);
      const newIndex = activeQuotation.blocks.findIndex(b => b.id === over.id);
      
      const reordered = arrayMove(activeQuotation.blocks, oldIndex, newIndex);
      reorderBlocks(reordered);
    }
  };

  const headerBlock = activeQuotation.blocks.find(b => b.type === 'header');
  const companyName = headerBlock?.content.company ?? 'TRANSOFT INFOTECH';

  return (
    <div className="flex flex-col items-center gap-6 py-8 a4-preview-container min-h-full">
      
      {/* Simulated A4 Printable Sheet (WYSIWYG Editor) */}
      <div className="a4-sheet p-0">
        
        {/* Document Body Wrapper */}
        <div className="a4-body-sim space-y-4 flex-1 flex flex-col justify-start">
          
          {/* Document Ref & Title */}
          {!isPreview && (
            <div className="flex justify-between items-end border-b border-slate-200 pb-2 no-print">
              <h2 className="font-outfit text-lg font-bold text-blue-950 uppercase tracking-wider">Quotation Proposal</h2>
              <div className="text-right text-xs">
                <div>Ref No: <span className="font-semibold text-blue-900">{activeQuotation.quotation_number}</span></div>
                <div className="text-slate-400">Date: {activeQuotation.date}</div>
              </div>
            </div>
          )}

          {activeQuotation.subject && (
            <div className={`text-xs text-slate-800 pb-1.5 ${
              isPreview ? 'underline font-bold text-slate-900' : 'border-b border-dashed border-slate-200'
            }`}>
              Subject: {activeQuotation.subject}
            </div>
          )}

          {isPreview && (
            <div className="text-[11px] text-slate-800 leading-normal font-sans pt-1 space-y-1">
              <div>Dear Sir,</div>
              <div>
                At the outset we thank you for your interest in buying the products from Transoft Infotech. We are pleased to quote our best prices as:
              </div>
            </div>
          )}

          {/* Dnd Drag-Sortable Canvas */}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={activeQuotation.blocks.map(b => b.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-4 flex-1">
                {activeQuotation.blocks.map((block) => (
                  <BlockItem
                    key={block.id}
                    block={block}
                    onDelete={deleteBlock}
                    onUpdate={updateBlockContent}
                    isPreview={isPreview}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>

        {/* Corporate Print Footer */}
        <div className="a4-footer-sim shrink-0 flex flex-col gap-1 border-t border-slate-200 py-3 px-10 h-auto">
          <div className="text-[7.5px] text-slate-700 font-bold border-b border-slate-100 pb-1 text-center w-full">
            Bank Details: YES BANK LTD &nbsp;|&nbsp; Branch: SANJAY PLACE AGRA &nbsp;|&nbsp; IFSC Code: YESB0000050 &nbsp;|&nbsp; A/C No: 005084600002403 &nbsp;|&nbsp; A/C Type: OD A/C
          </div>
          <div className="flex justify-between items-center text-[7.5px] text-slate-500 font-medium w-full mt-1">
            <div>
              Address: 31/472-C, Sultan Ganj Crossing, Bye Pass Road, Agra, Uttar Pradesh, 282004
            </div>
            <div className="text-right">
              PH: 0562-4004458 &nbsp;|&nbsp; Mobile: 9837066344 &nbsp;|&nbsp; Email: info@tinfotech.com &nbsp;|&nbsp; Website: www.tinfotech.com
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
export default BlockEditor;
