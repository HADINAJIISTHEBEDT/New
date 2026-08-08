const API_BASE = '/api';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (response.status === 401) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    throw new ApiError('Unauthorized', 401);
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.detail || 'Request failed', response.status);
  }

  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  login: (username, password) =>
    request('/auth/login/json', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  getMe: () => request('/auth/me'),

  getDashboard: () => request('/reports/dashboard'),

  getProducts: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/products?${query}`);
  },

  getProductByBarcode: (barcode) => request(`/products/barcode/${barcode}`),

  createProduct: (data) => request('/products', { method: 'POST', body: JSON.stringify(data) }),

  updateProduct: (id, data) => request(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteProduct: (id) => request(`/products/${id}`, { method: 'DELETE' }),

  getCategories: () => request('/categories'),

  createCategory: (data) => request('/categories', { method: 'POST', body: JSON.stringify(data) }),

  updateCategory: (id, data) => request(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteCategory: (id) => request(`/categories/${id}`, { method: 'DELETE' }),

  getSuppliers: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/suppliers?${query}`);
  },

  createSupplier: (data) => request('/suppliers', { method: 'POST', body: JSON.stringify(data) }),

  updateSupplier: (id, data) => request(`/suppliers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteSupplier: (id) => request(`/suppliers/${id}`, { method: 'DELETE' }),

  createSale: (data) => request('/sales', { method: 'POST', body: JSON.stringify(data) }),

  getSales: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/sales?${query}`);
  },

  getSalesReport: (days = 7) => request(`/sales/reports/summary?days=${days}`),

  getLowStock: () => request('/inventory/low-stock'),

  adjustStock: (data) => request('/inventory/adjust', { method: 'POST', body: JSON.stringify(data) }),

  getStockMovements: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/inventory/movements?${query}`);
  },

  getEmployees: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/employees?${query}`);
  },

  createEmployee: (data) => request('/employees', { method: 'POST', body: JSON.stringify(data) }),

  updateEmployee: (id, data) => request(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  deleteEmployee: (id) => request(`/employees/${id}`, { method: 'DELETE' }),
};

export { ApiError };
