import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createAIHandler } from './server/ai.mjs';

function sheetGPTApi(env: Record<string, string>): Plugin {
  const handler = createAIHandler(env);
  return {
    name: 'sheetgpt-api',
    configureServer(server) {
      server.middlewares.use('/api/ai', handler);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/ai', handler);
    },
  };
}

export default defineConfig(({ mode }) => ({
  server: { port: 3000, host: '127.0.0.1' },
  plugins: [react(), sheetGPTApi({ ...loadEnv(mode, '.', ''), ...process.env })],
}));
