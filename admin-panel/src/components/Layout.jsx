// Layout: the green sidebar on the left, the current page on the right (<Outlet />).
// It also keeps the open-reports number for the sidebar badge, and shows short
// "toast" messages at the bottom ("Listing hidden").
// Pages get these helpers with:  const { refreshCounts, showToast } = useOutletContext();
import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import api from '../api';

const LINKS = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/reports', label: 'Reports', countKey: 'open_reports' },
  { to: '/listings', label: 'Listings' },
  { to: '/users', label: 'Users' },
  { to: '/categories', label: 'Categories' },
];

export default function Layout() {
  const { admin, logout } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState(null);
  const [toast, setToast] = useState(null);

  const refreshCounts = useCallback(async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data.stats);
    } catch {
      // The page itself shows the error.
    }
  }, []);

  // Refresh the badge whenever the admin moves to another page.
  useEffect(() => {
    refreshCounts();
  }, [location.pathname, refreshCounts]);

  const showToast = useCallback((message, isError = false) => {
    setToast({ message, isError });
  }, []);

  // Hide the toast after 3 seconds.
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <img src="/campus-store-logo-on-dark.png" alt="Campus Store" />
          <span>Admin panel</span>
        </div>
        <nav>
          {LINKS.map((link) => {
            const count = link.countKey && stats ? stats[link.countKey] : 0;
            return (
              <NavLink key={link.to} to={link.to} className="nav-link">
                {link.label}
                {count > 0 && <span className="nav-count">{count}</span>}
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <strong>{admin.name}</strong>
          Admin
          <br />
          <button type="button" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>

      <main className="page">
        {/* The current page is drawn here */}
        <Outlet context={{ stats, refreshCounts, showToast }} />
      </main>

      {toast && <div className={`toast ${toast.isError ? 'toast-error' : ''}`}>{toast.message}</div>}
    </div>
  );
}
