import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import POS from './pages/POS';
import Products from './pages/Products';
import Categories from './pages/Categories';
import Suppliers from './pages/Suppliers';
import Inventory from './pages/Inventory';
import Sales from './pages/Sales';
import Reports from './pages/Reports';
import Employees from './pages/Employees';

function RoleGuard({ children, roles }) {
  const { user } = useAuth();
  if (roles && !roles.includes(user?.role)) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="login-page"><div className="empty-state">Loading...</div></div>;
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={user ? <Layout /> : <Navigate to="/login" replace />}>
        <Route index element={<Dashboard />} />
        <Route path="pos" element={<POS />} />
        <Route path="products" element={<RoleGuard roles={['admin', 'manager']}><Products /></RoleGuard>} />
        <Route path="categories" element={<RoleGuard roles={['admin', 'manager']}><Categories /></RoleGuard>} />
        <Route path="suppliers" element={<RoleGuard roles={['admin', 'manager']}><Suppliers /></RoleGuard>} />
        <Route path="inventory" element={<RoleGuard roles={['admin', 'manager']}><Inventory /></RoleGuard>} />
        <Route path="sales" element={<Sales />} />
        <Route path="reports" element={<RoleGuard roles={['admin', 'manager']}><Reports /></RoleGuard>} />
        <Route path="employees" element={<RoleGuard roles={['admin']}><Employees /></RoleGuard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
