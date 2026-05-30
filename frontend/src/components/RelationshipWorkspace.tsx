import React, { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';

interface RelationshipWorkspaceProps {
  transactionId: number;
  onBack: () => void;
  onOpenQuotation?: (qoid: number) => void;
}

const RelationshipWorkspace: React.FC<RelationshipWorkspaceProps> = ({ transactionId, onBack, onOpenQuotation }) => {
  const [detail, setDetail] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [quotationSearch, setQuotationSearch] = useState('');
  const [quotationResults, setQuotationResults] = useState<any[]>([]);
  const [showQuotePicker, setShowQuotePicker] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadDetail = useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.getTransactionDetail(transactionId);
      setDetail(data);
    } catch (err) {
      console.error('Failed to load relationship:', err);
    } finally {
      setLoading(false);
    }
  }, [transactionId]);

  useEffect(() => { loadDetail(); }, [loadDetail]);

  // Quote picker search
  useEffect(() => {
    if (!quotationSearch.trim()) { setQuotationResults([]); return; }
    const timer = setTimeout(async () => {
      try {
        const res = await api.getQuotations(quotationSearch);
        setQuotationResults(res || []);
      } catch { setQuotationResults([]); }
    }, 300);
    return () => clearTimeout(timer);
  }, [quotationSearch]);

  const handleAttachQuote = async (qoid: number) => {
    try {
      await api.attachQuotationToTransaction(transactionId, qoid);
      setShowQuotePicker(false);
      setQuotationSearch('');
      loadDetail();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDetachQuote = async (qoid: number) => {
    if (!confirm('Remove this quotation from the relationship?')) return;
    try {
      await api.detachQuotationFromTransaction(transactionId, qoid);
      loadDetail();
    } catch (err: any) { alert(err.message); }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (let i = 0; i < files.length; i++) {
      const fd = new FormData();
      fd.append('file', files[i]);
      try {
        await api.attachFileToTransaction(transactionId, fd);
      } catch (err: any) { alert(err.message); }
    }
    loadDetail();
  };

  const handleRemoveFile = async (fileId: number) => {
    if (!confirm('Remove this document?')) return;
    try {
      await api.removeFileFromTransaction(transactionId, fileId);
      loadDetail();
    } catch (err: any) { alert(err.message); }
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      await api.updateTransaction(transactionId, { status: newStatus });
      loadDetail();
    } catch (err: any) { alert(err.message); }
  };

  const handleRemoveMatch = async (matchId: number) => {
    if (!confirm('Remove this product match?')) return;
    try {
      await api.removeProductMatch(transactionId, matchId);
      loadDetail();
    } catch (err: any) { alert(err.message); }
  };

  // Drag & Drop
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragOver(true); };
  const handleDragLeave = () => setDragOver(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileUpload(e.dataTransfer.files);
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 40, height: 40, border: '3px solid var(--border)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
          Loading Relationship...
        </div>
      </div>
    );
  }

  if (!detail) return <div style={{ padding: 24, color: 'var(--text-secondary)' }}>Relationship not found.</div>;

  const ov = detail.overview;

  const tabs = [
    { key: 'overview', label: '📋 Overview' },
    { key: 'purchase', label: `🛒 Purchase (${ov.purchase_quotes_count})` },
    { key: 'sales', label: `💼 Sales (${ov.sales_quotes_count})` },
    { key: 'products', label: `📦 Products (${ov.products_matched})` },
    { key: 'documents', label: `📂 Documents (${ov.documents_attached})` },
    { key: 'timeline', label: '🕐 Timeline' },
  ];

  const statusColors: Record<string, string> = {
    Active: '#10b981',
    Completed: '#6366f1',
    Archived: '#6b7280',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-primary)' }}>
      {/* Header */}
      <div style={{
        padding: '16px 24px',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        background: 'var(--bg-secondary)',
      }}>
        <button onClick={onBack} style={{
          background: 'none', border: '1px solid var(--border)', borderRadius: 8,
          color: 'var(--text-primary)', padding: '6px 12px', cursor: 'pointer', fontSize: 13,
        }}>← Back</button>

        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>{ov.relationship_id}</span>
            <span style={{
              display: 'inline-block', padding: '3px 10px', borderRadius: 12,
              fontSize: 11, fontWeight: 600, color: '#fff',
              background: statusColors[ov.status] || '#6b7280',
            }}>{ov.status}</span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
            {ov.vendor_name && <span>Vendor: <strong>{ov.vendor_name}</strong></span>}
            {ov.vendor_name && ov.customer_name && <span style={{ margin: '0 8px' }}>•</span>}
            {ov.customer_name && <span>Customer: <strong>{ov.customer_name}</strong></span>}
          </div>
        </div>

        <select value={ov.status} onChange={(e) => handleStatusChange(e.target.value)} style={{
          background: 'var(--bg-primary)', border: '1px solid var(--border)', borderRadius: 8,
          color: 'var(--text-primary)', padding: '6px 12px', fontSize: 12, cursor: 'pointer',
        }}>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
          <option value="Archived">Archived</option>
        </select>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 24px',
        background: 'var(--bg-secondary)', gap: 4, overflowX: 'auto',
      }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setActiveTab(t.key)} style={{
            padding: '10px 16px', border: 'none', background: 'none', cursor: 'pointer',
            fontSize: 13, fontWeight: activeTab === t.key ? 600 : 400,
            color: activeTab === t.key ? 'var(--accent)' : 'var(--text-secondary)',
            borderBottom: activeTab === t.key ? '2px solid var(--accent)' : '2px solid transparent',
            transition: 'all 0.2s',
          }}>{t.label}</button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        {activeTab === 'overview' && renderOverview(ov, setActiveTab, setShowQuotePicker)}
        {activeTab === 'purchase' && renderQuotesList(detail.purchase_quotes, 'purchase', handleDetachQuote, onOpenQuotation, setShowQuotePicker)}
        {activeTab === 'sales' && renderQuotesList(detail.sales_quotes, 'sales', handleDetachQuote, onOpenQuotation, setShowQuotePicker)}
        {activeTab === 'products' && renderProducts(detail.product_matches, handleRemoveMatch)}
        {activeTab === 'documents' && renderDocuments(detail.files, handleRemoveFile, handleFileUpload, fileInputRef, dragOver, handleDragOver, handleDragLeave, handleDrop)}
        {activeTab === 'timeline' && renderTimeline(detail.timeline)}
      </div>

      {/* Quote Picker Modal */}
      {showQuotePicker && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex',
          justifyContent: 'center', alignItems: 'center', zIndex: 9999,
        }} onClick={() => setShowQuotePicker(false)}>
          <div onClick={e => e.stopPropagation()} style={{
            background: 'var(--bg-primary)', borderRadius: 16, width: 520, maxHeight: '70vh',
            display: 'flex', flexDirection: 'column', border: '1px solid var(--border)',
            boxShadow: '0 24px 48px rgba(0,0,0,0.3)',
          }}>
            <div style={{ padding: 20, borderBottom: '1px solid var(--border)' }}>
              <h3 style={{ margin: 0, fontSize: 16, color: 'var(--text-primary)' }}>Attach Quotation</h3>
              <input
                value={quotationSearch}
                onChange={e => setQuotationSearch(e.target.value)}
                placeholder="Search by quotation number, party name..."
                autoFocus
                style={{
                  width: '100%', marginTop: 12, padding: '10px 14px', borderRadius: 10,
                  border: '1px solid var(--border)', background: 'var(--bg-secondary)',
                  color: 'var(--text-primary)', fontSize: 13, outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
            <div style={{ flex: 1, overflow: 'auto', padding: '8px 12px' }}>
              {quotationResults.length === 0 && quotationSearch && (
                <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: 24, fontSize: 13 }}>
                  No quotations found.
                </p>
              )}
              {quotationResults.map((q: any) => (
                <div key={q.id} onClick={() => handleAttachQuote(q.id)} style={{
                  padding: '10px 14px', borderRadius: 10, cursor: 'pointer',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  transition: 'background 0.15s', marginBottom: 4,
                }} onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-secondary)')}
                   onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)' }}>{q.quotation_number}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{q.customer_name} • {q.quotation_type} • {q.date}</div>
                  </div>
                  <span style={{
                    padding: '3px 8px', borderRadius: 8, fontSize: 10, fontWeight: 600,
                    background: q.quotation_type === 'purchase' ? 'rgba(245,158,11,0.15)' : 'rgba(16,185,129,0.15)',
                    color: q.quotation_type === 'purchase' ? '#f59e0b' : '#10b981',
                  }}>{q.quotation_type?.toUpperCase()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


/* ============ Sub-Renderers ============ */

function renderOverview(ov: any, setActiveTab: (t: string) => void, setShowQuotePicker: (v: boolean) => void) {
  const kpis = [
    { label: 'Purchase Quotes', value: ov.purchase_quotes_count, color: '#f59e0b', icon: '🛒', tab: 'purchase' },
    { label: 'Sales Quotes', value: ov.sales_quotes_count, color: '#10b981', icon: '💼', tab: 'sales' },
    { label: 'Products Matched', value: ov.products_matched, color: '#6366f1', icon: '📦', tab: 'products' },
    { label: 'Documents', value: ov.documents_attached, color: '#ec4899', icon: '📂', tab: 'documents' },
  ];

  return (
    <div>
      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 28 }}>
        {kpis.map(k => (
          <div key={k.label} onClick={() => setActiveTab(k.tab)} style={{
            background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 14,
            padding: '18px 20px', cursor: 'pointer', transition: 'transform 0.15s, box-shadow 0.15s',
          }} onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(0,0,0,0.1)'; }}
             onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}>
            <div style={{ fontSize: 28, marginBottom: 6 }}>{k.icon}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: k.color }}>{k.value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>{k.label}</div>
          </div>
        ))}
      </div>

      {/* Details */}
      <div style={{
        background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 14, padding: 24, marginBottom: 24,
      }}>
        <h3 style={{ margin: '0 0 16px', fontSize: 15, color: 'var(--text-primary)' }}>Relationship Details</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 32px' }}>
          <Detail label="Relationship ID" value={ov.relationship_id} />
          <Detail label="Status" value={ov.status} />
          <Detail label="Vendor" value={ov.vendor_name || '—'} />
          <Detail label="Customer" value={ov.customer_name || '—'} />
          <Detail label="Created" value={ov.created_at ? new Date(ov.created_at).toLocaleDateString() : '—'} />
          <Detail label="Updated" value={ov.updated_at ? new Date(ov.updated_at).toLocaleDateString() : '—'} />
        </div>
      </div>

      {/* Quick Actions */}
      <div style={{
        background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 14, padding: 24,
      }}>
        <h3 style={{ margin: '0 0 16px', fontSize: 15, color: 'var(--text-primary)' }}>Quick Actions</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {[
            { label: '+ Add Quotation', action: () => setShowQuotePicker(true), color: '#6366f1' },
            { label: '📂 Add Document', action: () => setActiveTab('documents'), color: '#ec4899' },
            { label: '📦 Match Products', action: () => setActiveTab('products'), color: '#f59e0b' },
            { label: '🕐 View Timeline', action: () => setActiveTab('timeline'), color: '#10b981' },
          ].map(a => (
            <button key={a.label} onClick={a.action} style={{
              padding: '8px 18px', borderRadius: 10, border: `1px solid ${a.color}33`,
              background: `${a.color}15`, color: a.color, cursor: 'pointer',
              fontSize: 13, fontWeight: 500, transition: 'all 0.2s',
            }} onMouseEnter={e => { e.currentTarget.style.background = `${a.color}25`; }}
               onMouseLeave={e => { e.currentTarget.style.background = `${a.color}15`; }}>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{value}</div>
    </div>
  );
}

function renderQuotesList(
  quotes: any[],
  type: string,
  onDetach: (qoid: number) => void,
  onOpen?: (qoid: number) => void,
  setShowQuotePicker?: (v: boolean) => void,
) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: 16, color: 'var(--text-primary)' }}>
          {type === 'purchase' ? '🛒 Purchase Quotations' : '💼 Sales Quotations'}
        </h3>
        {setShowQuotePicker && (
          <button onClick={() => setShowQuotePicker(true)} style={{
            padding: '7px 16px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: 'var(--accent)', color: '#fff', fontSize: 12, fontWeight: 600,
          }}>+ Attach {type === 'purchase' ? 'Purchase' : 'Sales'} Quote</button>
        )}
      </div>

      {quotes.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: 48, color: 'var(--text-secondary)',
          background: 'var(--bg-secondary)', borderRadius: 14, border: '1px solid var(--border)',
        }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>{type === 'purchase' ? '🛒' : '💼'}</div>
          <p style={{ fontSize: 14 }}>No {type} quotations attached yet.</p>
          {setShowQuotePicker && (
            <button onClick={() => setShowQuotePicker(true)} style={{
              padding: '8px 20px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: 'var(--accent)', color: '#fff', fontSize: 12, fontWeight: 600, marginTop: 8,
            }}>+ Attach Quotation</button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {quotes.map((q: any) => (
            <div key={q.qoid} style={{
              background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 12,
              padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>{q.quotation_number}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {q.party_name} • ₹{q.grand_total?.toLocaleString()} • {q.date}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {onOpen && (
                  <button onClick={() => onOpen(q.qoid)} style={{
                    padding: '5px 12px', borderRadius: 8, border: '1px solid var(--border)',
                    background: 'var(--bg-primary)', color: 'var(--text-primary)', cursor: 'pointer', fontSize: 12,
                  }}>Open</button>
                )}
                <button onClick={() => onDetach(q.qoid)} style={{
                  padding: '5px 12px', borderRadius: 8, border: '1px solid #ef444433',
                  background: '#ef444415', color: '#ef4444', cursor: 'pointer', fontSize: 12,
                }}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function renderProducts(matches: any[], onRemove: (id: number) => void) {
  const matched = matches.length;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: 16, color: 'var(--text-primary)' }}>📦 Product Matches</h3>
        <span style={{
          padding: '4px 12px', borderRadius: 10, fontSize: 12, fontWeight: 600,
          background: matched > 0 ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)',
          color: matched > 0 ? '#10b981' : '#6b7280',
        }}>{matched} matched</span>
      </div>

      {matches.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: 48, color: 'var(--text-secondary)',
          background: 'var(--bg-secondary)', borderRadius: 14, border: '1px solid var(--border)',
        }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>📦</div>
          <p style={{ fontSize: 14 }}>No product matches yet.</p>
          <p style={{ fontSize: 12 }}>Attach purchase and sales quotations first, then match their products.</p>
        </div>
      ) : (
        <div style={{
          background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 14, overflow: 'hidden',
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={thStyle}>Purchase Product</th>
                <th style={thStyle}>Qty</th>
                <th style={thStyle}>Cost</th>
                <th style={thStyle}>Sales Product</th>
                <th style={thStyle}>Qty</th>
                <th style={thStyle}>Cost</th>
                <th style={thStyle}>Action</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((m: any) => (
                <tr key={m.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={tdStyle}>{m.purchase_product || '—'}</td>
                  <td style={tdStyle}>{m.purchase_qty ?? '—'}</td>
                  <td style={tdStyle}>{m.purchase_cost != null ? `₹${m.purchase_cost.toLocaleString()}` : '—'}</td>
                  <td style={tdStyle}>{m.sales_product || '—'}</td>
                  <td style={tdStyle}>{m.sales_qty ?? '—'}</td>
                  <td style={tdStyle}>{m.sales_cost != null ? `₹${m.sales_cost.toLocaleString()}` : '—'}</td>
                  <td style={tdStyle}>
                    <button onClick={() => onRemove(m.id)} style={{
                      padding: '3px 10px', borderRadius: 6, border: '1px solid #ef444433',
                      background: '#ef444415', color: '#ef4444', cursor: 'pointer', fontSize: 11,
                    }}>Unmatch</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function renderDocuments(
  files: any[],
  onRemove: (id: number) => void,
  onUpload: (files: FileList | null) => void,
  fileInputRef: React.RefObject<HTMLInputElement | null>,
  dragOver: boolean,
  onDragOver: (e: React.DragEvent) => void,
  onDragLeave: () => void,
  onDrop: (e: React.DragEvent) => void,
) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h3 style={{ margin: 0, fontSize: 16, color: 'var(--text-primary)' }}>📂 Documents</h3>
        <button onClick={() => fileInputRef.current?.click()} style={{
          padding: '7px 16px', borderRadius: 10, border: 'none', cursor: 'pointer',
          background: 'var(--accent)', color: '#fff', fontSize: 12, fontWeight: 600,
        }}>+ Attach Document</button>
        <input ref={fileInputRef} type="file" multiple hidden onChange={e => onUpload(e.target.files)} />
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        style={{
          border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--border)'}`,
          borderRadius: 14, padding: 32, textAlign: 'center', marginBottom: 20,
          background: dragOver ? 'rgba(99,102,241,0.08)' : 'var(--bg-secondary)',
          transition: 'all 0.2s', cursor: 'pointer',
        }}
        onClick={() => fileInputRef.current?.click()}
      >
        <div style={{ fontSize: 32, marginBottom: 8 }}>📎</div>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, margin: 0 }}>
          Drop files here or click to browse
        </p>
        <p style={{ color: 'var(--text-secondary)', fontSize: 11, margin: '4px 0 0' }}>
          PDF, DOCX, XLSX, CSV, Images, BOQ, Tender, Invoice
        </p>
      </div>

      {files.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', fontSize: 13 }}>No documents attached.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {files.map((f: any) => {
            const ext = f.filename.split('.').pop()?.toLowerCase() || '';
            const icon = ({ pdf: '📄', docx: '📝', xlsx: '📊', csv: '📊', jpg: '🖼️', jpeg: '🖼️', png: '🖼️' } as Record<string, string>)[ext] || '📎';
            return (
              <div key={f.id} style={{
                background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 12,
                padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 22 }}>{icon}</span>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: 13, color: 'var(--text-primary)' }}>{f.filename}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {f.upload_date ? new Date(f.upload_date).toLocaleDateString() : ''}
                    </div>
                  </div>
                </div>
                <button onClick={() => onRemove(f.id)} style={{
                  padding: '5px 12px', borderRadius: 8, border: '1px solid #ef444433',
                  background: '#ef444415', color: '#ef4444', cursor: 'pointer', fontSize: 12,
                }}>Remove</button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function renderTimeline(timeline: any[]) {
  const eventIcons: Record<string, string> = {
    created: '🆕',
    quotation_attached: '📌',
    quotation_removed: '🔓',
    document_attached: '📎',
    document_removed: '🗑️',
    product_matched: '🔗',
    product_unmatched: '✂️',
    status_changed: '🔄',
  };

  return (
    <div>
      <h3 style={{ margin: '0 0 16px', fontSize: 16, color: 'var(--text-primary)' }}>🕐 Timeline</h3>
      {timeline.length === 0 ? (
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', fontSize: 13, padding: 24 }}>No events yet.</p>
      ) : (
        <div style={{ position: 'relative', paddingLeft: 28 }}>
          <div style={{
            position: 'absolute', left: 11, top: 0, bottom: 0, width: 2,
            background: 'var(--border)',
          }} />
          {timeline.map((evt: any) => (
            <div key={evt.id} style={{ position: 'relative', marginBottom: 20, paddingLeft: 20 }}>
              <div style={{
                position: 'absolute', left: -17, top: 2, width: 24, height: 24,
                background: 'var(--bg-primary)', border: '2px solid var(--border)', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, zIndex: 1,
              }}>
                {eventIcons[evt.event_type] || '•'}
              </div>
              <div style={{
                background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 12,
                padding: '12px 16px',
              }}>
                <div style={{ fontWeight: 500, fontSize: 13, color: 'var(--text-primary)' }}>{evt.description}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
                  {evt.created_date ? new Date(evt.created_date).toLocaleString() : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600,
  color: 'var(--text-secondary)', textTransform: 'uppercase',
};

const tdStyle: React.CSSProperties = {
  padding: '10px 14px', fontSize: 13, color: 'var(--text-primary)',
};

export default RelationshipWorkspace;
