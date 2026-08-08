import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ShoppingCart, Package, Tags, Truck,
  Warehouse, Receipt, Users, BarChart3, LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['admin', 'manager', 'cashier'] },
  { to: '/pos', icon: ShoppingCart, label: 'Point of Sale', roles: ['admin', 'manager', 'cashier'] },
  { to: '/products', icon: Package, label: 'Products', roles: ['admin', 'manager'] },
  { to: '/categories', icon: Tags, label: 'Categories', roles: ['admin', 'manager'] },
  { to: '/suppliers', icon: Truck, label: 'Suppliers', roles: ['admin', 'manager'] },
  { to: '/inventory', icon: Warehouse, label: 'Inventory', roles: ['admin', 'manager'] },
  { to: '/sales', icon: Receipt, label: 'Sales History', roles: ['admin', 'manager', 'cashier'] },
  { to: '/reports', icon: BarChart3, label: 'Reports', roles: ['admin', 'manager'] },
  { to: '/employees', icon: Users, label: 'Employees', roles: ['admin'] },
];

export default function Layout() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const visibleNav = navItems.filter((item) => hasRole(...item.roles));

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h1>SuperMart Pro</h1>
          <span>Management System</span>
        </div>
        <nav className="sidebar-nav">
          {visibleNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <h2>Welcome, {user?.full_name}</h2>
          <div className="topbar-user">
            <span className="user-badge">{user?.role}</span>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
              <LogOut size={16} /> Logout
            </button>
          </div>
        </header>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
