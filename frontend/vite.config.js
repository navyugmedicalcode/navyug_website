import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), tailwindcss()],
  server: { port: 5173 },
  // Server build (src/entry-server.jsx → ssr/): bundle the packages in, so the Vercel Function is self-contained.
  ssr: { noExternal: true },
  build: isSsrBuild
    ? { emptyOutDir: true, copyPublicDir: false }
    : {
        rollupOptions: {
          output: {
            // React in its own long-cached chunk. Icons are left to Vite, so each page downloads only
            // the icons it shows (the admin panel's icons stay out of the public pages).
            manualChunks(id) {
              if (id.includes('node_modules') && !id.includes('lucide-react') && id.includes('react')) return 'react';
              return undefined;
            },
          },
        },
      },
}));
