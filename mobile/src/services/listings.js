// Sending a listing form to the server (used by Sell and Edit).
// Photos can't go in JSON, so we send "multipart/form-data": text fields + files.
import api from './api';

// Android bug: a form field with EMPTY text ("") makes the whole upload fail with a
// network error ("Can't reach the server"). So empty fields are simply left out;
// the server treats a missing field as empty.
function appendIfFilled(data, name, value) {
  if (value !== undefined && value !== null && String(value) !== '') data.append(name, String(value));
}

function buildFormData(form) {
  const data = new FormData();
  appendIfFilled(data, 'title', form.title.trim());
  appendIfFilled(data, 'description', form.description.trim()); // optional, often empty
  appendIfFilled(data, 'price', form.price);
  appendIfFilled(data, 'category_id', form.categoryId);
  appendIfFilled(data, 'item_condition', form.condition);
  data.append('is_negotiable', form.negotiable ? 'true' : 'false');

  // Photos already on the server have an image_id: tell the server to keep them (in this order).
  // Empty (all photos replaced) = field left out = keep none.
  const keepIds = form.photos.filter((p) => p.image_id).map((p) => p.image_id);
  appendIfFilled(data, 'keep_image_ids', keepIds.join(','));

  // New photos are uploaded as files. React Native reads each file from its uri.
  for (const photo of form.photos.filter((p) => !p.image_id)) {
    data.append('images', { uri: photo.uri, name: photo.name, type: photo.type });
  }
  return data;
}

const UPLOAD_OPTIONS = {
  headers: { 'Content-Type': 'multipart/form-data' },
  transformRequest: (body) => body, // send the form as it is
  timeout: 60000, // photos can take a while on slow Wi-Fi
};

// FR-3.1 POST /api/products
export function createListing(form) {
  return api.post('/products', buildFormData(form), UPLOAD_OPTIONS);
}

// FR-3.2 PUT /api/products/:id
export function updateListing(productId, form) {
  return api.put(`/products/${productId}`, buildFormData(form), UPLOAD_OPTIONS);
}

// FR-3.3 PATCH /api/products/:id/status   status = 'Active' | 'Reserved' | 'Sold'
export function setListingStatus(productId, status) {
  return api.patch(`/products/${productId}/status`, { status });
}

// FR-2.2 GET /api/users/me/products -> { products, counts }
export async function getMyListings() {
  const res = await api.get('/users/me/products');
  return res.data;
}
