import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function attachProxyErrorHandler(proxy) {
  proxy.on('error', (_err, _req, res) => {
    if (res && !res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          error:
            'Backend API server is not running on port 4000. Run "npm run dev" from the project root and ensure "npm run seed:admin" has been executed.'
        })
      );
    }
  });
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        configure: attachProxyErrorHandler
      },
      '/uploads': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        configure: attachProxyErrorHandler
      }
    }
  },
  build: {
    outDir: 'dist',
    sourcemap: false
  }
});
