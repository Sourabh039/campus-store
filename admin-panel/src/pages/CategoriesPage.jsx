// CATEGORIES  ->  /categories
// FR-8.6 Add, edit or disable categories. A disabled category is no longer offered
// in the app's Sell form; listings that already use it keep it.
// Data: GET / POST /api/admin/categories, PUT /api/admin/categories/:id
import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import Loading from '../components/Loading';

export default function CategoriesPage() {
  const { showToast } = useOutletContext();
  const [categories, setCategories] = useState(null);
  const [error, setError] = useState('');
  const [newName, setNewName] = useState('');
  const [newIcon, setNewIcon] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null); // { category_id, name, icon } of the row being edited

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/admin/categories');
      setCategories(res.data.categories);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e) {
    e.preventDefault();
    setAdding(true);
    try {
      const res = await api.post('/admin/categories', { name: newName, icon: newIcon });
      showToast(res.data.message);
      setNewName('');
      setNewIcon('');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), true);
    } finally {
      setAdding(false);
    }
  }

  // Save a row: used by Save (after editing) and by Enable / Disable.
  async function save(category, changes) {
    const next = { ...category, ...changes };
    try {
      await api.put(`/admin/categories/${category.category_id}`, {
        name: next.name,
        icon: next.icon || '',
        is_active: next.is_active,
      });
      showToast('Category saved');
      setEditing(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), true);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Categories</h1>
          <p>What sellers can choose when they post a listing</p>
        </div>
      </div>

      <form className="toolbar" onSubmit={add}>
        <input className="input" placeholder="New category name" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={60} required />
        <input className="input" placeholder="Icon name (optional)" value={newIcon} onChange={(e) => setNewIcon(e.target.value)} maxLength={60} />
        <button type="submit" className="btn btn-primary" disabled={adding || !newName.trim()}>
          {adding ? 'Adding…' : 'Add category'}
        </button>
      </form>

      {error && <p className="error">{error}</p>}
      {!categories && !error && <Loading />}
      {categories && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Icon</th>
                <th>Listings</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => {
                const isEditing = editing && editing.category_id === c.category_id;
                return (
                  <tr key={c.category_id}>
                    <td>
                      {isEditing ? (
                        <input className="input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength={60} autoFocus />
                      ) : (
                        <span className="cell-title">{c.name}</span>
                      )}
                    </td>
                    <td>
                      {isEditing ? (
                        <input className="input" value={editing.icon || ''} onChange={(e) => setEditing({ ...editing, icon: e.target.value })} maxLength={60} />
                      ) : (
                        c.icon || '–'
                      )}
                    </td>
                    <td>{c.listings}</td>
                    <td>
                      <span className={`pill ${c.is_active ? 'pill-ok' : 'pill-muted'}`}>{c.is_active ? 'Active' : 'Disabled'}</span>
                    </td>
                    <td>
                      <div className="actions">
                        {isEditing ? (
                          <>
                            <button type="button" className="btn btn-small btn-primary" onClick={() => save(c, { name: editing.name, icon: editing.icon })}>
                              Save
                            </button>
                            <button type="button" className="btn btn-small" onClick={() => setEditing(null)}>
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="btn btn-small" onClick={() => setEditing({ category_id: c.category_id, name: c.name, icon: c.icon })}>
                              Edit
                            </button>
                            <button
                              type="button"
                              className={`btn btn-small ${c.is_active ? 'btn-danger' : ''}`}
                              onClick={() => save(c, { is_active: !c.is_active })}
                            >
                              {c.is_active ? 'Disable' : 'Enable'}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
