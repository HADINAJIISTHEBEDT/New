import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { api, ApiError } from '../api';
import { formatCurrency } from '../utils/format';
import Modal from '../components/Modal';

const emptyProduct = {
  sku: '', barcode: '', name: '', description: '', category_id: '',
  supplier_id: '', cost_price: 0, selling_price: 0, stock_quantity: 0,
  reorder_level: 10, unit: 'pcs', is_active: true,
};

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyProduct);
  const [error, setError] = useState('');

  useEffect(() => { loadData(); }, [page, search]);

  const loadData = async () => {
    const [prodData, cats, sups] = await Promise.all([
      api.getProducts({ page, search, page_size: 15 }),
      api.getCategories(),
      api.getSuppliers({ page_size: 100 }),
    ]);
    setProducts(prodData.items);
    setTotalPages(prodData.pages);
    setCategories(cats);
    setSuppliers(sups.items);
  };

  const openCreate = () => { setForm(emptyProduct); setError(''); setModal('create'); };
  const openEdit = (p) => {
    setForm({ ...p, category_id: p.category_id || '', supplier_id: p.supplier_id || '' });
    setError('');
    setModal('edit');
  };

  const handleSave = async () => {
    setError('');
    const data = {
      ...form,
      category_id: form.category_id ? Number(form.category_id) : null,
      supplier_id: form.supplier_id ? Number(form.supplier_id) : null,
      cost_price: Number(form.cost_price),
      selling_price: Number(form.selling_price),
      stock_quantity: Number(form.stock_quantity),
      reorder_level: Number(form.reorder_level),
    };
    try {
      if (modal === 'create') await api.createProduct(data);
      else await api.updateProduct(form.id, data);
      setModal(null);
      loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Deactivate this product?')) return;
    await api.deleteProduct(id);
    loadData();
  };

  return (
    <div>
      <div className="search-bar">
        <Search size={18} color="#64748b" />
        <input
          className="form-control"
          placeholder="Search by name, SKU, or barcode..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={18} /> Add Product
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Product</th>
                <th>Category</th>
                <th>Cost</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td><code>{p.sku}</code></td>
                  <td>
                    <strong>{p.name}</strong>
                    {p.barcode && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{p.barcode}</div>}
                  </td>
                  <td>{p.category_name || '—'}</td>
                  <td>{formatCurrency(p.cost_price)}</td>
                  <td>{formatCurrency(p.selling_price)}</td>
                  <td>
                    <span className={`badge ${p.stock_quantity <= p.reorder_level ? 'badge-warning' : 'badge-success'}`}>
                      {p.stock_quantity} {p.unit}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${p.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {p.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-icon btn-secondary" onClick={() => openEdit(p)}>
                      <Pencil size={14} />
                    </button>
                    <button className="btn btn-icon btn-danger" onClick={() => handleDelete(p.id)} style={{ marginLeft: 4 }}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>

      {modal && (
        <Modal
          title={modal === 'create' ? 'Add Product' : 'Edit Product'}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save Product</button>
            </>
          }
        >
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-row">
            <div className="form-group">
              <label>SKU *</label>
              <input className="form-control" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Barcode</label>
              <input className="form-control" value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label>Product Name *</label>
            <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <select className="form-control" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
                <option value="">Select category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Supplier</label>
              <select className="form-control" value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}>
                <option value="">Select supplier</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Cost Price</label>
              <input className="form-control" type="number" step="0.01" value={form.cost_price} onChange={(e) => setForm({ ...form, cost_price: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Selling Price</label>
              <input className="form-control" type="number" step="0.01" value={form.selling_price} onChange={(e) => setForm({ ...form, selling_price: e.target.value })} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Stock Quantity</label>
              <input className="form-control" type="number" value={form.stock_quantity} onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Reorder Level</label>
              <input className="form-control" type="number" value={form.reorder_level} onChange={(e) => setForm({ ...form, reorder_level: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label>Unit</label>
            <input className="form-control" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="pcs, kg, bottle..." />
          </div>
        </Modal>
      )}
    </div>
  );
}
