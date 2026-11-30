// REPORTS  ->  /reports   Mockup: docs/ui-design/AdminReports.dc.html
// FR-8.4 Reports about the same listing / user are one row. One action closes them all:
//   Dismiss | Remove listing (listings) | Warn user (users) | Block user
// Data: GET /api/admin/reports?status=open|resolved|all, POST /api/admin/reports/resolve
import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import api, { formatDate, getErrorMessage } from '../api';
import Loading from '../components/Loading';
import ConfirmDialog from '../components/ConfirmDialog';

const TABS = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'all', label: 'All' },
];

// What each button asks before doing it.
function dialogFor(action, row) {
  const name = row.user ? row.user.name : 'this user';
  const what = row.kind === 'listing' ? `"${row.product.title}"` : name;
  const reasons = row.reasons.join(', ');
  return {
    dismiss: {
      title: `Dismiss ${row.count === 1 ? 'this report' : `${row.count} reports`}?`,
      text:
        row.kind === 'listing' && row.product.status === 'Hidden'
          ? `Nothing wrong with ${what}. It becomes visible again, and the reporters are told.`
          : 'Nothing wrong here. The reporters are told no action was needed.',
      confirmLabel: 'Dismiss',
    },
    remove_listing: {
      title: `Remove ${what}?`,
      text: 'The listing stays hidden from buyers. The seller is told why.',
      askReason: true,
      reasonPlaceholder: `Reason for the seller (empty = "${reasons}")`,
      confirmLabel: 'Remove listing',
    },
    warn_user: {
      title: `Warn ${name}?`,
      text: 'They get a warning notification in the app.',
      askReason: true,
      reasonPlaceholder: `Reason (empty = "${reasons}")`,
      confirmLabel: 'Warn user',
    },
    block_user: {
      title: `Block ${name}?`,
      text: 'They can no longer log in, and their listings disappear from Home. You can unblock them on the Users page.',
      askReason: true,
      reasonRequired: true,
      reasonPlaceholder: 'Reason (shown when they try to log in)',
      confirmLabel: 'Block user',
      danger: true,
    },
  }[action];
}

function StatusPill({ row }) {
  if (row.status === 'Open') {
    return row.auto_hidden ? <span className="pill pill-danger">Auto-hidden</span> : <span className="pill pill-open">Open</span>;
  }
  if (row.status === 'Dismissed') return <span className="pill pill-muted">Dismissed</span>;
  return <span className="pill pill-ok">{row.action_taken || 'Resolved'}</span>;
}

export default function ReportsPage() {
  const { refreshCounts, showToast } = useOutletContext();
  const [tab, setTab] = useState('open');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null); // { action, row } while a dialog is open

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/admin/reports', { params: { status: tab } });
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [tab]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  async function resolve(reason) {
    const { action, row } = pending;
    const target = row.kind === 'listing' ? { product_id: row.product.product_id } : { user_id: row.user.user_id };
    try {
      const res = await api.post('/admin/reports/resolve', { ...target, action, reason });
      showToast(res.data.message);
      setPending(null);
      load();
      refreshCounts(); // the sidebar badge
    } catch (err) {
      showToast(getErrorMessage(err), true);
    }
  }

  const summary = data
    ? `${data.open_count} open report${data.open_count === 1 ? '' : 's'}` +
      (data.auto_hidden_count ? ` · ${data.auto_hidden_count} listing${data.auto_hidden_count === 1 ? '' : 's'} hidden automatically after 3 reports` : '')
    : ' ';

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Reports</h1>
          <p>{tab === 'open' ? summary : 'Reports already handled'}</p>
        </div>
        <div className="tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.value} type="button" className={tab === t.value ? 'active' : ''} onClick={() => setTab(t.value)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <Loading />}
      {data && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Reported</th>
                <th>Reason</th>
                <th>Reports</th>
                <th>Reported by</th>
                <th>Date</th>
                <th>Status</th>
                {tab !== 'resolved' && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data.reports.length === 0 && (
                <tr>
                  <td colSpan={7} className="empty">
                    {tab === 'open' ? 'No open reports. All clear! 🎉' : 'Nothing here yet.'}
                  </td>
                </tr>
              )}
              {data.reports.map((row) => (
                <tr key={row.key}>
                  <td style={{ maxWidth: 240 }}>
                    {row.kind === 'listing' && (
                      <>
                        <div className="cell-title">{row.product.title}</div>
                        <div className="cell-sub">Listing · seller {row.user.name}</div>
                      </>
                    )}
                    {row.kind === 'user' && (
                      <>
                        <div className="cell-title">{row.user.name}</div>
                        <div className="cell-sub">User{row.user.is_blocked ? ' · blocked' : ''}</div>
                      </>
                    )}
                    {row.kind === 'deleted' && <div className="cell-sub">Listing deleted</div>}
                  </td>
                  <td style={{ maxWidth: 260 }}>
                    {row.reasons.join(', ')}
                    {row.notes.slice(0, 2).map((n, i) => (
                      <div key={i} className="note">
                        "{n.note}" – {n.by}
                      </div>
                    ))}
                  </td>
                  <td className="cell-title">{row.count}</td>
                  <td>
                    {row.reporters[0]}
                    {row.reporters.length > 1 && <> +{row.reporters.length - 1}</>}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDate(row.latest_at)}</td>
                  <td>
                    <StatusPill row={row} />
                  </td>
                  {tab !== 'resolved' && (
                    <td>
                      {row.status === 'Open' && row.kind !== 'deleted' && (
                        <div className="actions">
                          <button type="button" className="btn" onClick={() => setPending({ action: 'dismiss', row })}>
                            Dismiss
                          </button>
                          {row.kind === 'listing' ? (
                            <button type="button" className="btn btn-primary" onClick={() => setPending({ action: 'remove_listing', row })}>
                              Remove listing
                            </button>
                          ) : (
                            <button type="button" className="btn btn-primary" onClick={() => setPending({ action: 'warn_user', row })}>
                              Warn user
                            </button>
                          )}
                          {!row.user.is_blocked && (
                            <button type="button" className="btn btn-danger" onClick={() => setPending({ action: 'block_user', row })}>
                              Block user
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pending && <ConfirmDialog {...dialogFor(pending.action, pending.row)} onConfirm={resolve} onCancel={() => setPending(null)} />}
    </>
  );
}
