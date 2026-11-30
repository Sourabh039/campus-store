// The pages of the admin panel and their addresses:
//   /login       -> LoginPage
//   /dashboard   -> DashboardPage   (FR-8.2)
//   /reports     -> ReportsPage     (FR-8.4)
//   /listings    -> ListingsPage    (FR-8.3)
//   /users       -> UsersPage       (FR-8.5)
//   /categories  -> CategoriesPage  (FR-8.6)
// Everything except /login needs a logged-in admin, and is drawn inside <Layout> (the green sidebar).
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Layout from './components/Layout';
import Loading from './components/Loading';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ReportsPage from './pages/ReportsPage';
import ListingsPage from './pages/ListingsPage';
import UsersPage from './pages/UsersPage';
import CategoriesPage from './pages/CategoriesPage';

// Guard: not logged in as admin -> go to /login.
function RequireAdmin({ children }) {
  const { admin, loading } = useAuth();
  if (loading) return <Loading />;
  if (!admin) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAdmin>
            <Layout />
          </RequireAdmin>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/listings" element={<ListingsPage />} />
        <Route path="/users" element={<UsersPage />} />
        <Route path="/categories" element={<CategoriesPage />} />
      </Route>
      {/* Anything else (including "/") -> Dashboard */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
