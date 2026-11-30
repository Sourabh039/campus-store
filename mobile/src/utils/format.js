// Small helpers for showing values on screen.
import { API_URL } from '../config';

// 3200 -> "₹3,200"   125000 -> "₹1,25,000" (Indian grouping)   99.5 -> "₹99.50"
export function formatPrice(value) {
  const [whole, paise] = Number(value || 0).toFixed(2).split('.');
  const lastThree = whole.slice(-3);
  const rest = whole.slice(0, -3);
  const grouped = rest
    ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}`
    : lastThree;
  return `₹${grouped}${paise === '00' ? '' : `.${paise}`}`;
}

// "2026-11-29T10:00:00Z" -> "just now" / "5m ago" / "2h ago" / "3d ago" / "2w ago"
export function timeAgo(dateString) {
  const seconds = Math.max(0, (Date.now() - new Date(dateString).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return `${Math.floor(days / 7)}w ago`;
}

// ---- Chat times ----
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Whole days between a date and today: 0 = today, 1 = yesterday, ...
function daysAgo(date) {
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000);
}

// "4:12 pm"
export function clockTime(dateString) {
  const d = new Date(dateString);
  const hours = d.getHours() % 12 || 12;
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes} ${d.getHours() < 12 ? 'am' : 'pm'}`;
}

// For the Chats list: "4:12 pm" (today) / "Yesterday" / "Mon" (this week) / "12 Nov"
export function chatListTime(dateString) {
  const d = new Date(dateString);
  const days = daysAgo(d);
  if (days <= 0) return clockTime(dateString);
  if (days === 1) return 'Yesterday';
  if (days < 7) return DAYS[d.getDay()];
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

// The grey label between messages of different days: "Today" / "Yesterday" / "Mon, 24 Nov"
export function chatDayLabel(dateString) {
  const d = new Date(dateString);
  const days = daysAgo(d);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

// True if two dates are on the same calendar day.
export function sameDay(a, b) {
  return new Date(a).toDateString() === new Date(b).toDateString();
}

// Photos come in two kinds (see backend/src/utils/storage.js):
//   "https://res.cloudinary.com/..."  -> already a full address (Cloudinary): use it as it is.
//   "/uploads/products/abc.jpg"        -> on our server: add the server address in front.
export function imageUrl(path) {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  return `${API_URL}${path}`;
}
