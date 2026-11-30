// Axios set up for the admin panel (same idea as mobile/src/services/api.js).
// Every request gets "Authorization: Bearer <token>" automatically.
import axios from 'axios';
import { API_URL } from './config';

const TOKEN_KEY = 'campus_store_admin_token';

// The token is kept in the browser's localStorage, so a page refresh keeps you logged in.
export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  save: (token) => localStorage.setItem(TOKEN_KEY, token),
  remove: () => localStorage.removeItem(TOKEN_KEY),
};

const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 15000 });

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns any error into a sentence to show on screen.
export function getErrorMessage(err) {
  if (err.response && err.response.data && err.response.data.message) return err.response.data.message;
  if (err.request) return `Can't reach the server at ${API_URL}. Is the backend running (npm run dev in backend/)?`;
  return 'Something went wrong. Please try again.';
}

// Photo address: Cloudinary links are already full ("https://..."),
// "/uploads/products/a.jpg" (local server) gets the server address in front.
export function imageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return `${API_URL}${path}`;
}

// "2026-11-03T..." -> "3 Nov 2026"
export function formatDate(value) {
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// 3200 -> "₹3,200"
export function formatPrice(value) {
  return `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export default api;
