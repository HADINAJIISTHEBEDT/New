import { useEffect, useState } from 'react';
import { api } from '../api';
import { formatCurrency } from '../utils/format';

export default function Reports() {
  const [report, setReport] = useState(null);
  const [days, setDays] = useState(7);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.getSalesReport(days).then(setReport).finally(() => setLoading(false));
  }, [days]);

  if (loading) return <div className="empty-state">Loading report...</div>;
  if (!report) return <div className="empty-state">Failed to load report</div>;

  return (
    <div>
      <div className="search-bar">
        <label style={{ fontWeight: 500 }}>Report Period:</label>
        <select className="form-control" style={{ maxWidth: 200 }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>

      <div className="stats-grid">
        <div className="stat-card green">
          <div className="label">Total Sales</div>
          <div className="value">{formatCurrency(report.total_sales)}</div>
          <div className="sub">{report.period}</div>
        </div>
        <div className="stat-card blue">
          <div className="label">Transactions</div>
          <div className="value">{report.total_transactions}</div>
          <div className="sub">Completed sales</div>
        </div>
        <div className="stat-card orange">
          <div className="label">Avg. Transaction</div>
          <div className="value">{formatCurrency(report.average_transaction)}</div>
          <div className="sub">Per sale</div>
        </div>
        <div className="stat-card red">
          <div className="label">Total Tax Collected</div>
          <div className="value">{formatCurrency(report.total_tax)}</div>
          <div className="sub">Discounts: {formatCurrency(report.total_discount)}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h3>Payment Method Breakdown</h3></div>
        <div className="card-body">
          <div className="stats-grid">
            {Object.entries(report.payment_breakdown).map(([method, amount]) => (
              <div key={method} className="stat-card">
                <div className="label" style={{ textTransform: 'capitalize' }}>{method}</div>
                <div className="value" style={{ fontSize: '1.4rem' }}>{formatCurrency(amount)}</div>
                <div className="sub">
                  {report.total_sales > 0
                    ? `${((amount / report.total_sales) * 100).toFixed(1)}% of total`
                    : '0%'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
