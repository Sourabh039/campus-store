// LISTINGS  ->  /listings
// FR-8.3 View, hide, restore or delete any listing. The seller is notified (FR-9.2).
// Data: GET /api/admin/products, PATCH /api/admin/products/:id/status, DELETE /api/admin/products/:id
import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import api, { formatDate, formatPrice, getErrorMessage, imageUrl } from '../api';
import Loading from '../components/Loading';
import Pager from '../components/Pager';
import ConfirmDialog from '../components/ConfirmDialog';
import useDebounced from '../components/useDebounced';

const STATUSES = ['all', 'Active', 'Reserved', 'Sold', 'Hidden', 'Expired'];
const PILL = { Active: 'pill-ok', Reserved: 'pill-open', Sold: 'pill-muted', Hidden: 'pill-danger', Expired: 'pill-muted' };

export default function ListingsPage() {
  const { refreshCounts, showToast } = useOutletContext();
  const [status, setStatus] = useState('all');
  const [searchText, setSearchText] = useState('');
  const search = useDebounced(searchText);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null); // { action: 'hide'|'restore'|'delete', product }

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/admin/products', { params: { status, search, page } });
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [status, search, page]);

  useEffect(() => {
    load();
  }, [load]);

  // A new filter or search starts again at page 1.
  useEffect(() => {
    setPage(1);
  }, [status, search]);

  async function runAction(reason) {
    const { action, product } = pending;
    try {
      let res;
      if (action === 'delete') {
        res = await api.delete(`/admin/products/${product.product_id}`, { params: { reason } });
      } else {
        res = await api.patch(`/admin/products/${product.product_id}/status`, {
          status: action === 'hide' ? 'Hidden' : 'Active',
          reason,
        });
      }
      showToast(res.data.message);
      setPending(null);
      load();
      refreshCounts();
    } catch (err) {
      showToast(getErrorMessage(err), true);
    }
  }

  const dialog = pending && {
    hide: {
      title: `Hide "${pending.product.title}"?`,
      text: 'Buyers stop seeing it. The seller is told the reason. You can restore it later.',
      askReason: true,
      reasonRequired: true,
      confirmLabel: 'Hide listing',
    },
    restore: {
      title: `Restore "${pending.product.title}"?`,
      text: 'It becomes Active and visible on Home again. The seller is told.',
      confirmLabel: 'Restore',
    },
    delete: {
      title: `Delete "${pending.product.title}" for good?`,
      text: 'Its photos, chats and wishlist entries are deleted too. This cannot be undone.',
      askReason: true,
      reasonRequired: true,
      confirmLabel: 'Delete listing',
      danger: true,
    },
  }[pending.action];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Listings</h1>
          <p>Every listing, in every status</p>
        </div>
      </div>

      <div className="toolbar">
        <input
          className="input search"
          placeholder="Search title or seller"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === 'all' ? 'All statuses' : s}
            </option>
          ))}
        </select>
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <Loading />}
      {data && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Listing</th>
                  <th>Price</th>
                  <th>Seller</th>
                  <th>Status</th>
                  <th>Open reports</th>
                  <th>Posted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.products.length === 0 && (
                  <tr>
                    <td colSpan={7} className="empty">
                      No listings found.
                    </td>
                  </tr>
                )}
                {data.products.map((p) => (
                  <tr key={p.product_id}>
                    <td>
                      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                        {p.cover_image ? <img className="thumb" src={imageUrl(p.cover_image)} alt="" /> : <div className="thumb" />}
                        <div>
                          <div className="cell-title">{p.title}</div>
                          <div className="cell-sub">
                            #{p.product_id} · {p.category} · {p.item_condition}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatPrice(p.price)}</td>
                    <td>
                      {p.seller_name}
                      {p.seller_blocked && <div className="cell-sub">blocked</div>}
                    </td>
                    <td>
                      <span className={`pill ${PILL[p.status]}`}>{p.status}</span>
                    </td>
                    <td className="cell-title">{p.open_reports || '–'}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDate(p.created_at)}</td>
                    <td>
                      <div className="actions">
                        {p.status === 'Hidden' ? (
                          <button type="button" className="btn btn-small" onClick={() => setPending({ action: 'restore', product: p })}>
                            Restore
                          </button>
                        ) : (
                          <button type="button" className="btn btn-small" onClick={() => setPending({ action: 'hide', product: p })}>
                            Hide
                          </button>
                        )}
                        <button type="button" className="btn btn-small btn-danger" onClick={() => setPending({ action: 'delete', product: p })}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={data.page} pages={data.pages} total={data.total} noun="listings" onPage={setPage} />
        </div>
      )}

      {pending && <ConfirmDialog {...dialog} onConfirm={runAction} onCancel={() => setPending(null)} />}
    </>
  );
}
