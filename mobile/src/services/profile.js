// Profiles (M2): edit my profile (FR-2.1) and see someone's public profile (FR-2.3).
import api from './api';

// PUT /api/users/me -> my updated profile
export async function updateProfile({ name, phone, department, year, hostel }) {
  const res = await api.put('/users/me', { name, phone, department, year, hostel });
  return res.data.user;
}

// POST /api/users/me/photo (one photo, field "photo") -> my updated profile
// photo = { uri, name, type } (from PhotoPicker's toPhoto)
export async function uploadProfilePhoto(photo) {
  const data = new FormData();
  data.append('photo', { uri: photo.uri, name: photo.name, type: photo.type });
  const res = await api.post('/users/me/photo', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
    transformRequest: (body) => body, // send the form as it is
    timeout: 60000,
  });
  return res.data.user;
}

// DELETE /api/users/me/photo -> my updated profile (back to initials)
export async function removeProfilePhoto() {
  const res = await api.delete('/users/me/photo');
  return res.data.user;
}

// GET /api/users/:id -> { user, is_me, stats, products }  (no email / phone, NFR-7)
export async function getPublicProfile(userId) {
  const res = await api.get(`/users/${userId}`);
  return res.data;
}
