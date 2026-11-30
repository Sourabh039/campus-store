// One place for talking to the backend. Every screen uses `api` from here:
//   const res = await api.post('/auth/login', { email, password });
//   res.data  -> what the server sent back
import axios from 'axios';
import { API_URL } from '../config';
import { getToken } from './tokenStorage';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 10000, // give up after 10 seconds
});

// Before EVERY request: if we have a saved token, attach it.
// This is how protected routes (like /auth/me) know who is asking.
api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Turns any failed request into one friendly sentence for the screen.
export function getErrorMessage(err) {
  if (err.response && err.response.data && err.response.data.message) {
    return err.response.data.message; // our backend's { message }
  }
  if (err.request) {
    return `Can't reach the server at ${API_URL}. Is the backend running, and is the IP in src/config.js right?`;
  }
  return 'Something went wrong. Please try again.';
}

export default api;
