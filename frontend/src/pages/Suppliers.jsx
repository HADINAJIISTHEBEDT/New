import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { api, ApiError } from '../api';
import Modal from '../components/Modal';

const empty = { name: '', contact_person: '', phone: '', email: '', address: '' };

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  useEffect(() => { load(); }, []);

  const load = () => api.getSuppliers({ page_size: 100 }).then((d) => setSuppliers(d.items));

  const openCreate = () => { setForm(empty); setError(''); setModal('create'); };
  const openEdit = (s) => { setForm({ ...s }); setError(''); setModal('edit'); };

  const handleSave = async () => {
    setError('');
    try {
      if (modal === 'create') await api.createSupplier(form);
      else await api.updateSupplier(form.id, form);
      setModal(null);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this supplier?')) return;
    await api.deleteSupplier(id);
    load();
  };

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={18} /> Add Supplier
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Contact</th><th>Phone</th><th>Email</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.contact_person || '—'}</td>
                  <td>{s.phone || '—'}</td>
                  <td>{s.email || '—'}</td>
                  <td>
                    <button className="btn btn-icon btn-secondary" onClick={() => openEdit(s)}><Pencil size={14} /></button>
                    <button className="btn btn-icon btn-danger" onClick={() => handleDelete(s.id)} style={{ marginLeft: 4 }}><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <Modal
          title={modal === 'create' ? 'Add Supplier' : 'Edit Supplier'}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save</button>
            </>
          }
        >
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-group">
            <label>Company Name *</label>
            <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Contact Person</label>
              <input className="form-control" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label>Email</label>
            <input className="form-control" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Address</label>
            <textarea className="form-control" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
        </Modal>
      )}
    </div>
  );
}
