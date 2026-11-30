// WishlistContext: remembers WHICH listings the user has saved, for the whole app.
// Every ♥ button reads from here, so saving on one screen shows on every screen.
//   const { isSaved, toggle, count, refresh } = useWishlist();
//
// It loads the saved list when someone logs in, and empties it on log out.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [savedIds, setSavedIds] = useState(() => new Set());

  // FR-5.2 Get the saved listings from the server (GET /api/wishlist).
  // Returns the full list too, for the Wishlist screen.
  const refresh = useCallback(async () => {
    const res = await api.get('/wishlist');
    setSavedIds(new Set(res.data.products.map((p) => p.product_id)));
    return res.data.products;
  }, []);

  // Load when a user logs in; clear when they log out.
  const userId = user ? user.user_id : null;
  useEffect(() => {
    if (!userId) {
      setSavedIds(new Set());
      return;
    }
    refresh().catch(() => {}); // hearts just show as empty if this fails
  }, [userId, refresh]);

  // FR-5.1 Save or un-save one listing.
  // The heart changes straight away; if the server says no, it changes back.
  async function toggle(productId) {
    const wasSaved = savedIds.has(productId);
    const flip = (save) =>
      setSavedIds((old) => {
        const next = new Set(old);
        if (save) next.add(productId);
        else next.delete(productId);
        return next;
      });

    flip(!wasSaved);
    try {
      if (wasSaved) await api.delete(`/wishlist/${productId}`);
      else await api.post(`/wishlist/${productId}`);
    } catch (err) {
      flip(wasSaved); // undo
      throw err; // the button shows the message
    }
  }

  const value = {
    isSaved: (productId) => savedIds.has(productId),
    count: savedIds.size,
    toggle,
    refresh,
  };
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  return useContext(WishlistContext);
}
