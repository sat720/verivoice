import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { defaultStore } from './data/store.js';
import { createHealthRouter } from './routes/health.js';
import { createApplicationsRouter } from './routes/applications.js';
import { createVoiceRouter } from './routes/voice.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export function createApp(customStore = defaultStore) {
  customStore.ensureInitialized();

  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.use('/api', createHealthRouter(customStore));
  app.use('/api', createApplicationsRouter(customStore));
  app.use('/api', createVoiceRouter());

  // Serve built Vite SPA in production / Docker unified container
  const distDir = path.join(ROOT_DIR, 'dist');
  const indexFile = path.join(distDir, 'index.html');

  if (fs.existsSync(distDir) && fs.existsSync(indexFile)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(indexFile);
    });
  }

  return app;
}

const isMainEntry =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

function loadLocalEnvIfPresent() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !process.env[key]) {
      process.env[key] = val;
    }
  }
}

if (isMainEntry) {
  loadLocalEnvIfPresent();
  const port = Number(process.env.PORT || 3000);
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    console.log(`[VeriVoice] Unified server running at http://localhost:${port}`);
  });
}
