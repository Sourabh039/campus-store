// USERS  ->  /users
// FR-8.5 Block / unblock users with a reason.
// Data: GET /api/admin/users, PATCH /api/admin/users/:id/block
import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import api, { formatDate, getErrorMessage } from '../api';
import Loading from '../components/Loading';
import Pager from '../components/Pager';
import ConfirmDialog from '../components/ConfirmDialog';
import useDebounced from '../components/useDebounced';

export default function UsersPage() {
  const { refreshCounts, showToast } = useOutletContext();
  const [filter, setFilter] = useState('all');
  const [searchText, setSearchText] = useState('');
  const search = useDebounced(searchText);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null); // { block: true|false, user }

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/admin/users', { params: { filter, search, page } });
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [filter, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [filter, search]);

  async function runAction(reason) {
    const { block, user } = pending;
    try {
      const res = await api.patch(`/admin/users/${user.user_id}/block`, { blocked: block, reason });
      showToast(res.data.message);
      setPending(null);
      load();
      refreshCounts();
    } catch (err) {
      showToast(getErrorMessage(err), true);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Users</h1>
          <p>Students who signed up to Campus Store</p>
        </div>
        <div className="tabs" role="tablist">
          {['all', 'blocked'].map((f) => (
            <button key={f} type="button" className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : 'Blocked'}
            </button>
          ))}
        </div>
      </div>

      <div className="toolbar">
        <input
          className="input search"
          placeholder="Search name or email"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <Loading />}
      {data && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Listings</th>
                  <th>Open reports</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.users.length === 0 && (
                  <tr>
                    <td colSpan={7} className="empty">
                      No users found.
                    </td>
                  </tr>
                )}
                {data.users.map((u) => (
                  <tr key={u.user_id}>
                    <td>
                      <div className="cell-title">{u.name}</div>
                      <div className="cell-sub">{[u.department, u.year ? `Year ${u.year}` : null].filter(Boolean).join(' · ') || '–'}</div>
                    </td>
                    <td>{u.email}</td>
                    <td>{u.listings}</td>
                    <td className="cell-title">{u.open_reports || '–'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(u.created_at)}</td>
                    <td style={{ maxWidth: 220 }}>
                      {u.role === 'admin' && <span className="pill pill-ok">Admin</span>}
                      {u.role !== 'admin' && u.is_blocked && (
                        <>
                          <span className="pill pill-danger">Blocked</span>
                          <div className="note">{u.block_reason}</div>
                        </>
                      )}
                      {u.role !== 'admin' && !u.is_blocked && (
                        <span className={`pill ${u.is_verified ? 'pill-ok' : 'pill-muted'}`}>{u.is_verified ? 'Active' : 'Not verified'}</span>
                      )}
                    </td>
                    <td>
                      {u.role !== 'admin' &&
                        (u.is_blocked ? (
                          <button type="button" className="btn btn-small" onClick={() => setPending({ block: false, user: u })}>
                            Unblock
                          </button>
                        ) : (
                          <button type="button" className="btn btn-small btn-danger" onClick={() => setPending({ block: true, user: u })}>
                            Block
                          </button>
                        ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} pages={data.pages} total={data.total} noun="users" onPage={setPage} />
        </div>
      )}

      {pending && (
        <ConfirmDialog
          {...(pending.block
            ? {
                title: `Block ${pending.user.name}?`,
                text: 'They can no longer log in or chat, and their listings disappear from Home.',
                askReason: true,
                reasonRequired: true,
                reasonPlaceholder: 'Reason (shown when they try to log in)',
                confirmLabel: 'Block user',
                danger: true,
              }
            : {
                title: `Unblock ${pending.user.name}?`,
                text: 'They can log in again, and get a notification.',
                confirmLabel: 'Unblock',
              })}
          onConfirm={runAction}
          onCancel={() => setPending(null)}
        />
      )}
    </>
  );
}
