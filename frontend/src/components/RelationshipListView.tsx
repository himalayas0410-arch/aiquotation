import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

interface RelationshipListViewProps {
  onOpenRelationship: (id: number) => void;
}

const RelationshipListView: React.FC<RelationshipListViewProps> = ({ onOpenRelationship }) => {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const loadList = async () => {
    try {
      setLoading(true);
      const data = await api.getTransactions(search, statusFilter);
      setTransactions(data.transactions || []);
      setTotal(data.total || 0);
    } catch (err) {
      console.error('Failed to load relationships:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadList(); }, [search, statusFilter]);

  const handleCreate = async () => {
    try {
      const res = await api.createTransaction({ status: 'Active' });
      setShowCreateModal(false);
      onOpenRelationship(res.id);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const statusColors: Record<string, string> = {
    Active: '#10b981',
    Completed: '#6366f1',
    Archived: '#6b7280',
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: 'var(--text-primary, #f1f5f9)' }}>
            🔗 Relationships
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-secondary, #94a3b8)' }}>
            {total} relationship{total !== 1 ? 's' : ''} found
          </p>
        </div>
        <button onClick={handleCreate} style={{
          padding: '10px 22px', borderRadius: 12, border: 'none', cursor: 'pointer',
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff',
          fontSize: 13, fontWeight: 600, boxShadow: '0 4px 12px rgba(99,102,241,0.3)',
          transition: 'transform 0.15s',
        }} onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-1px)')}
           onMouseLeave={e => (e.currentTarget.style.transform = 'none')}>
          + New Relationship
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search REL-001, vendor name..."
          style={{
            flex: 1, padding: '10px 14px', borderRadius: 10,
            border: '1px solid var(--border, #334155)', background: 'var(--bg-secondary, #1e293b)',
            color: 'var(--text-primary, #f1f5f9)', fontSize: 13, outline: 'none',
          }}
        />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{
          padding: '10px 14px', borderRadius: 10,
          border: '1px solid var(--border, #334155)', background: 'var(--bg-secondary, #1e293b)',
          color: 'var(--text-primary, #f1f5f9)', fontSize: 13, cursor: 'pointer',
        }}>
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
          <option value="Archived">Archived</option>
        </select>
      </div>

      {/* List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-secondary, #94a3b8)' }}>
          <div style={{ width: 32, height: 32, border: '3px solid var(--border, #334155)', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 1s linear infinite', margin: '0 auto 12px' }} />
          Loading relationships...
        </div>
      ) : transactions.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: 64, background: 'var(--bg-secondary, #1e293b)',
          borderRadius: 16, border: '1px solid var(--border, #334155)',
        }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔗</div>
          <h3 style={{ margin: '0 0 8px', color: 'var(--text-primary, #f1f5f9)', fontSize: 18 }}>No relationships yet</h3>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary, #94a3b8)', fontSize: 13 }}>
            Create a relationship to link purchase quotes, sales quotes, and documents together.
          </p>
          <button onClick={handleCreate} style={{
            padding: '10px 24px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: '#6366f1', color: '#fff', fontSize: 13, fontWeight: 600,
          }}>+ Create First Relationship</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {transactions.map((txn: any) => (
            <div
              key={txn.id}
              onClick={() => onOpenRelationship(txn.id)}
              style={{
                background: 'var(--bg-secondary, #1e293b)',
                border: '1px solid var(--border, #334155)',
                borderRadius: 14,
                padding: '16px 20px',
                cursor: 'pointer',
                transition: 'all 0.15s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.borderColor = '#6366f1';
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.15)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.borderColor = 'var(--border, #334155)';
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: 'linear-gradient(135deg, #6366f120, #8b5cf620)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20,
                }}>🔗</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary, #f1f5f9)' }}>
                    {txn.relationship_id}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary, #94a3b8)', marginTop: 3 }}>
                    {txn.vendor_name && <span>Vendor: {txn.vendor_name}</span>}
                    {txn.vendor_name && txn.customer_name && <span style={{ margin: '0 6px' }}>•</span>}
                    {txn.customer_name && <span>Customer: {txn.customer_name}</span>}
                    {!txn.vendor_name && !txn.customer_name && <span>No parties linked</span>}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                {/* Counters */}
                <div style={{ display: 'flex', gap: 12, fontSize: 12, color: 'var(--text-secondary, #94a3b8)' }}>
                  <span title="Purchase Quotes">🛒 {txn.purchase_quotes_count}</span>
                  <span title="Sales Quotes">💼 {txn.sales_quotes_count}</span>
                  <span title="Products Matched">📦 {txn.products_matched}</span>
                  <span title="Documents">📂 {txn.documents_attached}</span>
                </div>

                {/* Status Badge */}
                <span style={{
                  padding: '4px 12px', borderRadius: 10, fontSize: 11, fontWeight: 600,
                  background: `${statusColors[txn.status] || '#6b7280'}20`,
                  color: statusColors[txn.status] || '#6b7280',
                }}>{txn.status}</span>

                {/* Date */}
                <span style={{ fontSize: 11, color: 'var(--text-secondary, #94a3b8)', minWidth: 80 }}>
                  {txn.created_at ? new Date(txn.created_at).toLocaleDateString() : ''}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export { RelationshipListView };
export default RelationshipListView;
