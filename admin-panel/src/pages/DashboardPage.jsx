// DASHBOARD  ->  /dashboard
// FR-8.2 total users, active listings, sold items, open reports (+ a few extras).
// The numbers come from GET /api/admin/stats, which Layout already loads for the sidebar badge.
import { Link, useOutletContext } from 'react-router-dom';
import Loading from '../components/Loading';

export default function DashboardPage() {
  const { stats } = useOutletContext();
  if (!stats) return <Loading />;

  const tiles = [
    { label: 'Open reports', value: stats.open_reports, sub: 'Waiting for review', to: '/reports', alert: stats.open_reports > 0 },
    { label: 'Total users', value: stats.total_users, sub: `${stats.new_users_week} new this week`, to: '/users' },
    { label: 'Active listings', value: stats.active_listings, sub: `${stats.new_listings_week} posted this week`, to: '/listings' },
    { label: 'Sold items', value: stats.sold_items, sub: 'Marked sold by sellers', to: '/listings' },
    { label: 'Hidden listings', value: stats.hidden_listings, sub: 'By reports or by an admin', to: '/listings' },
    { label: 'Blocked users', value: stats.blocked_users, sub: 'Cannot log in', to: '/users' },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Campus Store at a glance</p>
        </div>
      </div>
      <div className="stats">
        {tiles.map((tile) => (
          <Link key={tile.label} to={tile.to} className={`stat ${tile.alert ? 'stat-alert' : ''}`}>
            <div className="stat-label">{tile.label}</div>
            <div className="stat-value">{tile.value}</div>
            <div className="stat-sub">{tile.sub}</div>
          </Link>
        ))}
      </div>
    </>
  );
}
