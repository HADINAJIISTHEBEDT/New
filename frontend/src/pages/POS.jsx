import { useEffect, useRef, useState } from 'react';
import { Search, Trash2, CreditCard, Banknote, Smartphone } from 'lucide-react';
import { api, ApiError } from '../api';
import { formatCurrency } from '../utils/format';
import Modal from '../components/Modal';

const TAX_RATE = 0.08;

export default function POS() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [discount, setDiscount] = useState(0);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [processing, setProcessing] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    loadProducts();
    searchRef.current?.focus();
  }, []);

  const loadProducts = async (q = '') => {
    const data = await api.getProducts({ search: q, page_size: 100, active_only: true });
    setProducts(data.items);
  };

  const handleSearch = (value) => {
    setSearch(value);
    loadProducts(value);
  };

  const handleBarcodeSearch = async (e) => {
    if (e.key === 'Enter' && search.length >= 8) {
      try {
        const product = await api.getProductByBarcode(search);
        addToCart(product);
        setSearch('');
        loadProducts();
      } catch {
        // not a barcode, regular search
      }
    }
  };

  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock_quantity) return prev;
        return prev.map((i) =>
          i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, {
        product_id: product.id,
        name: product.name,
        unit_price: product.selling_price,
        quantity: 1,
        discount: 0,
        max_stock: product.stock_quantity,
      }];
    });
  };

  const updateQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.product_id !== productId) return i;
          const newQty = i.quantity + delta;
          if (newQty <= 0) return null;
          if (newQty > i.max_stock) return i;
          return { ...i, quantity: newQty };
        })
        .filter(Boolean)
    );
  };

  const removeItem = (productId) => {
    setCart((prev) => prev.filter((i) => i.product_id !== productId));
  };

  const subtotal = cart.reduce((sum, i) => sum + i.unit_price * i.quantity - i.discount, 0);
  const taxable = Math.max(subtotal - discount, 0);
  const tax = Math.round(taxable * TAX_RATE * 100) / 100;
  const total = Math.round((taxable + tax) * 100) / 100;
  const change = Math.max((parseFloat(amountPaid) || 0) - total, 0);

  const handleCheckout = async () => {
    setError('');
    if (cart.length === 0) return;
    if (parseFloat(amountPaid) < total) {
      setError('Amount paid is less than total');
      return;
    }

    setProcessing(true);
    try {
      const sale = await api.createSale({
        items: cart.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
          discount: i.discount,
        })),
        discount_amount: discount,
        payment_method: paymentMethod,
        amount_paid: parseFloat(amountPaid),
      });
      setReceipt(sale);
      setCart([]);
      setAmountPaid('');
      setDiscount(0);
      loadProducts();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Checkout failed');
    } finally {
      setProcessing(false);
    }
  };

  const printReceipt = () => {
    const text = formatReceipt(receipt);
    const win = window.open('', '_blank');
    win.document.write(`<pre style="font-family:monospace;padding:20px">${text}</pre>`);
    win.print();
  };

  return (
    <div>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="pos-layout">
        <div className="pos-products card">
          <div className="card-header">
            <div className="search-bar" style={{ margin: 0, flex: 1 }}>
              <Search size={18} color="#64748b" />
              <input
                ref={searchRef}
                className="form-control"
                placeholder="Search products or scan barcode..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                onKeyDown={handleBarcodeSearch}
              />
            </div>
          </div>
          <div className="card-body pos-product-grid">
            {products.map((p) => (
              <div
                key={p.id}
                className="pos-product-card"
                onClick={() => p.stock_quantity > 0 && addToCart(p)}
                style={{ opacity: p.stock_quantity === 0 ? 0.5 : 1 }}
              >
                <div className="name">{p.name}</div>
                <div className="price">{formatCurrency(p.selling_price)}</div>
                <div className="stock">Stock: {p.stock_quantity} {p.unit}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="pos-cart">
          <div className="card-header">
            <h3>Current Sale ({cart.length} items)</h3>
            {cart.length > 0 && (
              <button className="btn btn-danger btn-sm" onClick={() => setCart([])}>
                Clear
              </button>
            )}
          </div>

          <div className="pos-cart-items">
            {cart.length === 0 ? (
              <div className="empty-state">Add products to start a sale</div>
            ) : (
              cart.map((item) => (
                <div key={item.product_id} className="cart-item">
                  <div className="info">
                    <div className="name">{item.name}</div>
                    <div className="price">{formatCurrency(item.unit_price)} each</div>
                  </div>
                  <div className="qty-control">
                    <button onClick={() => updateQty(item.product_id, -1)}>-</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQty(item.product_id, 1)}>+</button>
                  </div>
                  <strong>{formatCurrency(item.unit_price * item.quantity)}</strong>
                  <button className="btn btn-icon btn-danger" onClick={() => removeItem(item.product_id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="pos-totals">
            <div className="total-row"><span>Subtotal</span><span>{formatCurrency(subtotal)}</span></div>
            <div className="total-row">
              <span>Discount</span>
              <input
                type="number"
                className="form-control"
                style={{ width: 80, padding: '4px 8px' }}
                value={discount}
                onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                min={0}
              />
            </div>
            <div className="total-row"><span>Tax (8%)</span><span>{formatCurrency(tax)}</span></div>
            <div className="total-row grand"><span>Total</span><span>{formatCurrency(total)}</span></div>

            <div className="form-group" style={{ marginTop: 12 }}>
              <label>Payment Method</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {[
                  { val: 'cash', icon: Banknote, label: 'Cash' },
                  { val: 'card', icon: CreditCard, label: 'Card' },
                  { val: 'mobile', icon: Smartphone, label: 'Mobile' },
                ].map(({ val, icon: Icon, label }) => (
                  <button
                    key={val}
                    className={`btn ${paymentMethod === val ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setPaymentMethod(val)}
                    style={{ flex: 1 }}
                  >
                    <Icon size={16} /> {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label>Amount Paid</label>
              <input
                className="form-control"
                type="number"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                placeholder="0.00"
                step="0.01"
              />
            </div>

            {parseFloat(amountPaid) >= total && (
              <div className="total-row" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                <span>Change</span><span>{formatCurrency(change)}</span>
              </div>
            )}

            <button
              className="btn btn-primary"
              style={{ width: '100%', marginTop: 12, padding: '14px' }}
              onClick={handleCheckout}
              disabled={cart.length === 0 || processing}
            >
              {processing ? 'Processing...' : `Complete Sale — ${formatCurrency(total)}`}
            </button>
          </div>
        </div>
      </div>

      {receipt && (
        <Modal
          title="Sale Complete"
          onClose={() => setReceipt(null)}
          footer={
            <>
              <button className="btn btn-secondary" onClick={printReceipt}>Print Receipt</button>
              <button className="btn btn-primary" onClick={() => setReceipt(null)}>New Sale</button>
            </>
          }
        >
          <div className="receipt">{formatReceipt(receipt)}</div>
        </Modal>
      )}
    </div>
  );
}

function formatReceipt(sale) {
  const lines = [
    '══════════════════════════',
    '       SUPERMART PRO',
    '    Thank you for shopping!',
    '══════════════════════════',
    `Receipt: ${sale.receipt_number}`,
    `Cashier: ${sale.cashier_name}`,
    `Date: ${new Date(sale.created_at).toLocaleString()}`,
    '──────────────────────────',
  ];
  sale.items.forEach((item) => {
    lines.push(`${item.product_name}`);
    lines.push(`  ${item.quantity} x $${item.unit_price.toFixed(2)} = $${item.line_total.toFixed(2)}`);
  });
  lines.push('──────────────────────────');
  lines.push(`Subtotal:     $${sale.subtotal.toFixed(2)}`);
  if (sale.discount_amount > 0) lines.push(`Discount:    -$${sale.discount_amount.toFixed(2)}`);
  lines.push(`Tax:          $${sale.tax_amount.toFixed(2)}`);
  lines.push(`TOTAL:        $${sale.total_amount.toFixed(2)}`);
  lines.push(`Paid (${sale.payment_method}): $${sale.amount_paid.toFixed(2)}`);
  lines.push(`Change:       $${sale.change_amount.toFixed(2)}`);
  lines.push('══════════════════════════');
  return lines.join('\n');
}
