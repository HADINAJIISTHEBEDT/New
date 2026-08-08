import { useEffect, useState } from 'react';
import { api } from '../api';
import { formatCurrency, formatDate } from '../utils/format';
import Modal from '../components/Modal';

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selected, setSelected] = useState(null);

  useEffect(() => { load(); }, [page]);

  const load = async () => {
    const data = await api.getSales({ page, page_size: 15 });
    setSales(data.items);
    setTotalPages(data.pages);
  };

  return (
    <div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Receipt #</th>
                <th>Cashier</th>
                <th>Items</th>
                <th>Subtotal</th>
                <th>Tax</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sales.length === 0 ? (
                <tr><td colSpan={9} className="empty-state">No sales recorded yet</td></tr>
              ) : (
                sales.map((sale) => (
                  <tr key={sale.id}>
                    <td><strong>{sale.receipt_number}</strong></td>
                    <td>{sale.cashier_name}</td>
                    <td>{sale.items.length}</td>
                    <td>{formatCurrency(sale.subtotal)}</td>
                    <td>{formatCurrency(sale.tax_amount)}</td>
                    <td><strong>{formatCurrency(sale.total_amount)}</strong></td>
                    <td><span className="badge badge-info">{sale.payment_method}</span></td>
                    <td>{formatDate(sale.created_at)}</td>
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => setSelected(sale)}>View</button>
                    </td>
                  </tr>
                ))
              )}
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

      {selected && (
        <Modal title={`Receipt ${selected.receipt_number}`} onClose={() => setSelected(null)}>
          <div style={{ marginBottom: 16 }}>
            <p><strong>Cashier:</strong> {selected.cashier_name}</p>
            <p><strong>Date:</strong> {formatDate(selected.created_at)}</p>
            <p><strong>Payment:</strong> {selected.payment_method}</p>
          </div>
          <table>
            <thead>
              <tr><th>Product</th><th>Qty</th><th>Price</th><th>Total</th></tr>
            </thead>
            <tbody>
              {selected.items.map((item) => (
                <tr key={item.id}>
                  <td>{item.product_name}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.unit_price)}</td>
                  <td>{formatCurrency(item.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ marginTop: 16, textAlign: 'right' }}>
            <p>Subtotal: {formatCurrency(selected.subtotal)}</p>
            {selected.discount_amount > 0 && <p>Discount: -{formatCurrency(selected.discount_amount)}</p>}
            <p>Tax: {formatCurrency(selected.tax_amount)}</p>
            <p style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--primary)' }}>
              Total: {formatCurrency(selected.total_amount)}
            </p>
            <p>Paid: {formatCurrency(selected.amount_paid)} | Change: {formatCurrency(selected.change_amount)}</p>
          </div>
        </Modal>
      )}
    </div>
  );
}
