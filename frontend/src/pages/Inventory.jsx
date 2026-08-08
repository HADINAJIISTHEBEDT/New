import { useEffect, useState } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import { api, ApiError } from '../api';
import { formatDate } from '../utils/format';
import Modal from '../components/Modal';

export default function Inventory() {
  const [lowStock, setLowStock] = useState([]);
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ product_id: '', quantity: 0, movement_type: 'purchase', notes: '' });
  const [error, setError] = useState('');

  useEffect(() => { load(); }, []);

  const load = async () => {
    const [low, mov, prods] = await Promise.all([
      api.getLowStock(),
      api.getStockMovements({ page_size: 20 }),
      api.getProducts({ page_size: 100 }),
    ]);
    setLowStock(low);
    setMovements(mov.items);
    setProducts(prods.items);
  };

  const handleAdjust = async () => {
    setError('');
    try {
      await api.adjustStock({
        ...form,
        product_id: Number(form.product_id),
        quantity: Number(form.quantity),
      });
      setModal(false);
      setForm({ product_id: '', quantity: 0, movement_type: 'purchase', notes: '' });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Adjustment failed');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={() => { setError(''); setModal(true); }}>
          <Plus size={18} /> Stock Adjustment
        </button>
      </div>

      {lowStock.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div className="card-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} color="#d97706" /> Low Stock Alerts ({lowStock.length})
            </h3>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Product</th><th>SKU</th><th>Category</th><th>Current Stock</th><th>Reorder Level</th></tr>
              </thead>
              <tbody>
                {lowStock.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td><code>{p.sku}</code></td>
                    <td>{p.category || '—'}</td>
                    <td><span className="badge badge-danger">{p.stock_quantity}</span></td>
                    <td>{p.reorder_level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header"><h3>Stock Movement History</h3></div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Product</th><th>Type</th><th>Qty</th><th>Before</th><th>After</th><th>Reference</th></tr>
            </thead>
            <tbody>
              {movements.length === 0 ? (
                <tr><td colSpan={7} className="empty-state">No movements yet</td></tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id}>
                    <td>{formatDate(m.created_at)}</td>
                    <td>{m.product_name}</td>
                    <td><span className="badge badge-info">{m.movement_type}</span></td>
                    <td style={{ color: m.quantity < 0 ? 'var(--danger)' : 'var(--primary)', fontWeight: 600 }}>
                      {m.quantity > 0 ? '+' : ''}{m.quantity}
                    </td>
                    <td>{m.previous_stock}</td>
                    <td>{m.new_stock}</td>
                    <td>{m.reference || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <Modal
          title="Stock Adjustment"
          onClose={() => setModal(false)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdjust}>Apply</button>
            </>
          }
        >
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-group">
            <label>Product *</label>
            <select className="form-control" value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
              <option value="">Select product</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name} (Stock: {p.stock_quantity})</option>)}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Movement Type</label>
              <select className="form-control" value={form.movement_type} onChange={(e) => setForm({ ...form, movement_type: e.target.value })}>
                <option value="purchase">Purchase (Add Stock)</option>
                <option value="return">Return (Add Stock)</option>
                <option value="adjustment">Adjustment (Add Stock)</option>
                <option value="damage">Damage (Remove Stock)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Quantity</label>
              <input className="form-control" type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label>Notes</label>
            <textarea className="form-control" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
        </Modal>
      )}
    </div>
  );
}
