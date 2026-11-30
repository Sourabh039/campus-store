// Vite settings for the admin panel.
// `npm run dev` starts it on http://localhost:5173
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()], // lets Vite understand React's JSX (<div>...</div> inside .jsx files)
  server: { port: 5173 },
});
