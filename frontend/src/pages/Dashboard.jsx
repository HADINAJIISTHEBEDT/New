import { useEffect, useState } from 'react';
import { api } from '../api';
import { formatCurrency, formatDate } from '../utils/format';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getDashboard()
      .then(setStats)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="empty-state">Loading dashboard...</div>;
  if (!stats) return <div className="empty-state">Failed to load dashboard</div>;

  const maxSale = Math.max(...stats.weekly_sales.map((d) => d.amount), 1);

  return (
    <div>
      <div className="stats-grid">
        <div className="stat-card green">
          <div className="label">Today's Sales</div>
          <div className="value">{formatCurrency(stats.today_sales)}</div>
          <div className="sub">{stats.today_transactions} transactions</div>
        </div>
        <div className="stat-card blue">
          <div className="label">Total Products</div>
          <div className="value">{stats.total_products}</div>
          <div className="sub">Active in catalog</div>
        </div>
        <div className="stat-card orange">
          <div className="label">Low Stock Items</div>
          <div className="value">{stats.low_stock_count}</div>
          <div className="sub">Need reordering</div>
        </div>
        <div className="stat-card red">
          <div className="label">Inventory Value</div>
          <div className="value">{formatCurrency(stats.inventory_value)}</div>
          <div className="sub">At cost price</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3>Weekly Sales</h3>
          </div>
          <div className="card-body">
            <div className="chart-bars">
              {stats.weekly_sales.map((day) => (
                <div key={day.date} className="chart-bar-group">
                  <div
                    className="chart-bar"
                    style={{ height: `${(day.amount / maxSale) * 140}px` }}
                    title={formatCurrency(day.amount)}
                  />
                  <span className="chart-label">{day.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Top Products (30 days)</h3>
          </div>
          <div className="card-body">
            {stats.top_products.length === 0 ? (
              <div className="empty-state">No sales data yet</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Qty Sold</th>
                    <th>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.top_products.map((p) => (
                    <tr key={p.name}>
                      <td>{p.name}</td>
                      <td>{p.quantity}</td>
                      <td>{formatCurrency(p.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 24 }}>
        <div className="card-header">
          <h3>Recent Sales</h3>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Receipt</th>
                <th>Cashier</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_sales.length === 0 ? (
                <tr><td colSpan={6} className="empty-state">No sales yet</td></tr>
              ) : (
                stats.recent_sales.map((sale) => (
                  <tr key={sale.id}>
                    <td><strong>{sale.receipt_number}</strong></td>
                    <td>{sale.cashier_name}</td>
                    <td>{sale.items.length}</td>
                    <td>{formatCurrency(sale.total_amount)}</td>
                    <td><span className="badge badge-info">{sale.payment_method}</span></td>
                    <td>{formatDate(sale.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
