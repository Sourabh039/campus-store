// Reporting and blocking (M7, FR-6.4).
import api from './api';

// The reasons the server accepts (FR-7.1), with a short explanation for the Report sheet.
export const REPORT_REASONS = [
  { value: 'Spam', hint: 'Repeated or unwanted posts' },
  { value: 'Fake', hint: 'Fake item, photos or person' },
  { value: 'Prohibited item', hint: 'Not allowed on campus' },
  { value: 'Abuse', hint: 'Rude, threatening or unsafe' },
  { value: 'Other', hint: 'Something else (tell us in the note)' },
];

// target = { product_id } or { user_id } or { conversation_id }
// Returns { message, hidden }
export async function createReport(target, reason, note) {
  const res = await api.post('/reports', { ...target, reason, note });
  return res.data;
}

export async function blockUser(userId) {
  await api.post(`/users/${userId}/block`);
}

export async function unblockUser(userId) {
  await api.delete(`/users/${userId}/block`);
}
