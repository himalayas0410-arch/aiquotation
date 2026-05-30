import React from 'react';
import { useAppStore } from '../store/store';
import type { DocumentBlock } from '../store/store';
import { Download, Printer, RefreshCw } from 'lucide-react';
import { api } from '../services/api';

export const LivePreview: React.FC = () => {
  const activeQuotation = useAppStore(state => state.activeQuotation);

  if (!activeQuotation) {
    return (
      <div className="h-full flex items-center justify-center text-slate-500 text-sm italic bg-slate-800">
        No active quotation to preview.
      </div>
    );
  }

  const {
    quotation_number,
    customer_name,
    customer_address,
    customer_gstin,
    date,
    subject,
    subtotal,
    cgst_total,
    sgst_total,
    igst_total,
    tcs_percentage,
    tcs_amount,
    freight_charges,
    grand_total,
    amount_in_words,
    blocks
  } = activeQuotation;

  const headerBlock = blocks.find(b => b.type === 'header');
  const showLogo = headerBlock?.content.logo ?? true;
  const companyName = headerBlock?.content.company ?? 'TRANSOFT INFOTECH';
  
  const tableBlock = blocks.find(b => b.type === 'table');
  const items = tableBlock?.content.items || [];
  
  const textBlocks = blocks.filter(b => b.type === 'text');
  const termsBlocks = blocks.filter(b => b.type === 'terms');
  
  const signatureBlock = blocks.find(b => b.type === 'signature');
  const signerName = signatureBlock?.content.signer_name || 'Authorized Signee';

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = () => {
    if (!activeQuotation.id) {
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
    <div className="h-full flex flex-col bg-slate-800">
      {/* Floating Toolbar */}
      <div className="bg-slate-900 border-b border-slate-800 px-6 py-3 flex items-center justify-between no-print">
        <div>
          <h3 className="text-xs uppercase font-bold text-slate-400 tracking-wider">A4 Print CSS Preview</h3>
          <span className="text-[10px] text-slate-500">Live preview matches exported PDF layout</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg hover:text-white transition text-xs flex items-center gap-1.5 font-medium"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Browser
          </button>
          <button
            onClick={handleDownloadPdf}
            className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition text-xs flex items-center gap-1.5 font-semibold shadow-sm"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Simulated A4 Workspace */}
      <div className="flex-1 overflow-y-auto a4-preview-container">
        
        {/* Paper Sheet */}
        <div className="a4-sheet">
          
          {/* Header */}
          <div className="a4-header-sim">
            <div className="flex items-center gap-4">
              {showLogo && (
                <img src="/logo.png" alt="TRANSOFT INFOTECH LOGO" className="w-48 h-48 object-contain" />
              )}
              <div>
                <div className="font-outfit text-xl font-extrabold text-blue-900 tracking-wide">{companyName}</div>
                <div className="text-[8px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Systems Integrators & Software Solutions</div>
              </div>
            </div>
            <div className="text-right text-[9px] text-slate-600 leading-normal font-medium">
              <strong>GSTIN: 09AANPA0445N1ZK</strong><br />
              info@tinfotech.com | www.tinfotech.com<br />
              31/472-C, Sultan Ganj Crossing, Bye Pass Road, Agra
            </div>
          </div>

          {/* Body content */}
          <div className="a4-body-sim space-y-6">
            
            {/* Title Block */}
            <div className="flex justify-between items-end border-b border-slate-200 pb-2">
              <h2 className="font-outfit text-lg font-bold text-blue-950 uppercase tracking-wider">Quotation</h2>
              <div className="text-right text-xs">
                <div>No: <span className="font-semibold text-blue-900">{quotation_number}</span></div>
                <div className="text-slate-500">Date: {date}</div>
              </div>
            </div>

            {/* Customer Details Block */}
            <div className="bg-slate-50 border border-slate-100 rounded-lg p-4 flex justify-between gap-6">
              <div className="w-1/2">
                <div className="text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1">Prepared For</div>
                <div className="font-bold text-sm text-blue-950 mb-1">{customer_name}</div>
                <div className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">{customer_address || 'Agra, Uttar Pradesh'}</div>
              </div>
              <div className="w-1/2 text-right text-xs text-slate-600">
                <div className="text-[9px] uppercase font-bold text-slate-400 tracking-wider mb-1">Tax & Reference</div>
                {customer_gstin && <div>GSTIN: <strong>{customer_gstin}</strong></div>}
                <div>Place of Supply: Uttar Pradesh (09)</div>
                <div>Currency: INR (₹)</div>
              </div>
            </div>

            {subject && (
              <div className="text-xs font-semibold text-slate-800 border-b border-dashed border-slate-200 pb-1.5">
                Subject: {subject}
              </div>
            )}

            {/* Custom Text Blocks */}
            {textBlocks.map((tb) => (
              <div key={tb.id} className="text-xs leading-relaxed space-y-1">
                {tb.content.title && <h4 className="font-outfit text-sm font-bold text-blue-900 border-b border-slate-100 pb-1 mt-3">{tb.content.title}</h4>}
                <div className="whitespace-pre-wrap text-slate-700 pt-1">{tb.content.body}</div>
              </div>
            ))}

            {/* Grid Table Block */}
            {items.length > 0 && (
              <div>
                <table className="w-full border-collapse border border-slate-200 text-xs">
                  <thead>
                    <tr className="bg-blue-900 text-white font-medium">
                      <th className="border border-slate-200 p-2 text-center w-8">SN</th>
                      <th className="border border-slate-200 p-2 text-left">Description</th>
                      <th className="border border-slate-200 p-2 text-center w-16">HSN/SAC</th>
                      <th className="border border-slate-200 p-2 text-center w-12">Qty</th>
                      <th className="border border-slate-200 p-2 text-right w-20">Rate</th>
                      <th className="border border-slate-200 p-2 text-center w-12">GST</th>
                      <th className="border border-slate-200 p-2 text-right w-16">Tax</th>
                      <th className="border border-slate-200 p-2 text-right w-24">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item: any, idx: number) => (
                      <tr key={idx} className={idx % 2 === 1 ? 'bg-slate-50' : ''}>
                        <td className="border border-slate-200 p-2 text-center">{idx + 1}</td>
                        <td className="border border-slate-200 p-2">
                          <strong className="text-slate-900">{item.product_name || 'Standard Service'}</strong>
                          {item.technical_description && (
                            <div className="text-[10px] text-slate-500 mt-0.5 whitespace-pre-wrap leading-relaxed">
                              {item.technical_description}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-200 p-2 text-center font-mono">{item.hsn_sac}</td>
                        <td className="border border-slate-200 p-2 text-center">{item.qty} {item.unit || 'Nos'}</td>
                        <td className="border border-slate-200 p-2 text-right font-medium">{item.unit_rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="border border-slate-200 p-2 text-center">{item.gst_percentage}%</td>
                        <td className="border border-slate-200 p-2 text-right font-mono">{(item.tax_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        <td className="border border-slate-200 p-2 text-right font-mono font-semibold text-slate-900">{(item.total_amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ))}
                    
                    {/* Aggregations */}
                    <tr>
                      <td colSpan={7} className="border border-slate-200 p-2 text-right font-semibold text-slate-600">Subtotal:</td>
                      <td className="border border-slate-200 p-2 text-right font-mono">₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                    
                    {activeQuotation.discount_amount > 0 && (
                      <tr>
                        <td colSpan={7} className="border border-slate-200 p-2 text-right font-semibold text-slate-600">
                          Discount {activeQuotation.discount_type === 'percentage' ? `(${activeQuotation.discount_amount}%)` : ''}:
                        </td>
                        <td className="border border-slate-200 p-2 text-right font-mono text-red-600">
                          - ₹{(activeQuotation.subtotal - (tableBlock?.content.subtotal - tableBlock?.content.discount_val || activeQuotation.subtotal)).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    )}
                    
                    {igst_total > 0 ? (
                      <tr>
                        <td colSpan={7} className="border border-slate-200 p-2 text-right font-semibold text-slate-600">IGST Total:</td>
                        <td className="border border-slate-200 p-2 text-right font-mono">₹{igst_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    ) : (
                      <>
                        <tr>
                          <td colSpan={7} className="border border-slate-200 p-2 text-right font-semibold text-slate-600">CGST Total:</td>
                          <td className="border border-slate-200 p-2 text-right font-mono">₹{cgst_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        </tr>
                        <tr>
                          <td colSpan={7} className="border border-slate-200 p-2 text-right font-semibold text-slate-600">SGST Total:</td>
                          <td className="border border-slate-200 p-2 text-right font-mono">₹{sgst_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                        </tr>
                      </>
                    )}

                    {freight_charges > 0 && (
                      <tr>
                        <td colSpan={7} className="border border-slate-200 p-2 text-right font-semibold text-slate-600">Freight/Transport Charges:</td>
                        <td className="border border-slate-200 p-2 text-right font-mono">₹{freight_charges.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    )}

                    {tcs_amount > 0 && (
                      <tr>
                        <td colSpan={7} className="border border-slate-200 p-2 text-right font-semibold text-slate-600">TCS ({tcs_percentage}%):</td>
                        <td className="border border-slate-200 p-2 text-right font-mono">₹{tcs_amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    )}

                    <tr className="bg-blue-50 font-bold">
                      <td colSpan={7} className="border border-slate-200 p-2 text-right text-blue-900 text-sm">Grand Total (Rounded):</td>
                      <td className="border border-slate-200 p-2 text-right text-blue-900 text-sm font-mono">₹{grand_total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                    </tr>
                  </tbody>
                </table>

                <div className="mt-3 border-l-4 border-blue-500 bg-slate-50 rounded px-3 py-2 text-slate-600 italic text-[10px]">
                  <strong>Amount in Words:</strong> {amount_in_words}
                </div>
              </div>
            )}

            {/* Terms Blocks */}
            {termsBlocks.map((tb) => (
              <div key={tb.id} className="text-xs leading-relaxed space-y-1">
                {tb.content.title && <h4 className="font-outfit text-sm font-bold text-blue-900 border-b border-slate-100 pb-1 mt-3">{tb.content.title}</h4>}
                <ol className="list-decimal pl-4 space-y-1 text-slate-700 pt-1">
                  {(tb.content.body || '').split('\n').filter((l: string) => l.trim()).map((line: string, lidx: number) => (
                    <li key={lidx}>{line.replace(/^\d+\.\s*/, '')}</li>
                  ))}
                </ol>
              </div>
            ))}

            {/* Signature Area */}
            <div className="pt-8 flex justify-end">
              <div className="text-center w-48 text-xs">
                <div className="text-slate-600">For <strong>TRANSOFT INFOTECH</strong></div>
                <div className="border-t border-slate-400 mt-12 pt-1 font-semibold text-blue-900">{signerName}</div>
              </div>
            </div>

          </div>

          {/* Footer */}
          <div className="a4-footer-sim">
            <div className="w-[45%] text-[8px] text-slate-600 font-medium">
              <span className="font-bold text-blue-900">YES BANK LTD REMITTANCE</span><br />
              Account No: <strong>005084600002403</strong><br />
              IFSC Code: <strong>YESB0000050</strong> | Branch: AGRA
            </div>
            <div className="w-[45%] text-right text-[8px] text-slate-500 font-medium leading-relaxed">
              Company Website: www.tinfotech.com<br />
              ISO 9001:2015 Systems Integration certified<br />
              Page 1 of 1
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
