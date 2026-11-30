// Saves the login token safely on the phone (encrypted by the phone's OS).
// The token stays saved after the app is closed, so the user stays logged in.
import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'campus_store_token';

export function saveToken(token) {
  return SecureStore.setItemAsync(TOKEN_KEY, token);
}

export function getToken() {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export function deleteToken() {
  return SecureStore.deleteItemAsync(TOKEN_KEY);
}
