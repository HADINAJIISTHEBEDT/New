import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { api, ApiError } from '../api';
import Modal from '../components/Modal';

const empty = { username: '', email: '', full_name: '', role: 'cashier', password: '', is_active: true };

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');

  useEffect(() => { load(); }, []);

  const load = () => api.getEmployees({ page_size: 50 }).then((d) => setEmployees(d.items));

  const openCreate = () => { setForm(empty); setError(''); setModal('create'); };
  const openEdit = (e) => { setForm({ ...e, password: '' }); setError(''); setModal('edit'); };

  const handleSave = async () => {
    setError('');
    try {
      if (modal === 'create') {
        await api.createEmployee(form);
      } else {
        const data = { ...form };
        if (!data.password) delete data.password;
        await api.updateEmployee(form.id, data);
      }
      setModal(null);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this employee?')) return;
    try {
      await api.deleteEmployee(id);
      load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Delete failed');
    }
  };

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={18} /> Add Employee
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Username</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id}>
                  <td><strong>{e.full_name}</strong></td>
                  <td>{e.username}</td>
                  <td>{e.email}</td>
                  <td><span className="badge badge-info">{e.role}</span></td>
                  <td>
                    <span className={`badge ${e.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {e.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-icon btn-secondary" onClick={() => openEdit(e)}><Pencil size={14} /></button>
                    <button className="btn btn-icon btn-danger" onClick={() => handleDelete(e.id)} style={{ marginLeft: 4 }}><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modal && (
        <Modal
          title={modal === 'create' ? 'Add Employee' : 'Edit Employee'}
          onClose={() => setModal(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleSave}>Save</button>
            </>
          }
        >
          {error && <div className="alert alert-error">{error}</div>}
          <div className="form-row">
            <div className="form-group">
              <label>Full Name *</label>
              <input className="form-control" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Username *</label>
              <input className="form-control" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} disabled={modal === 'edit'} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Email *</label>
              <input className="form-control" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Role</label>
              <select className="form-control" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="cashier">Cashier</option>
                <option value="manager">Manager</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label>{modal === 'create' ? 'Password *' : 'New Password (leave blank to keep)'}</label>
            <input className="form-control" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
        </Modal>
      )}
    </div>
  );
}
