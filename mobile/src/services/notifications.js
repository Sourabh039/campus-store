// In-app notifications (M9).
import api from './api';

// Returns { notifications (newest first), unread }
export async function getNotifications() {
  const res = await api.get('/notifications');
  return res.data;
}

export async function markAllNotificationsRead() {
  await api.patch('/notifications/read');
}
