import fs from 'node:fs';
import path from 'node:path';
import { SEED_APPLICATIONS, SEED_EXECUTIVES } from './seed.js';

/**
 * Resolves the directory used for JSON persistence.
 * Uses DATA_DIR env var if provided, /app/data inside Docker, or ./data locally.
 */
export function resolveDataDir(customDir) {
  if (customDir) return path.resolve(customDir);
  if (process.env.DATA_DIR) return path.resolve(process.env.DATA_DIR);
  if (process.env.VERCEL) return '/tmp/verivoice-data';
  if (fs.existsSync('/app') && process.platform !== 'win32') {
    return '/app/data';
  }
  return path.resolve(process.cwd(), 'data');
}

export function createStore(customDir) {
  const dataDir = resolveDataDir(customDir);
  const dataFile = path.join(dataDir, 'applications.json');

  function writeData(payload) {
    fs.mkdirSync(dataDir, { recursive: true });
    const tmpFile = `${dataFile}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmpFile, dataFile);
  }

  function ensureInitialized() {
    fs.mkdirSync(dataDir, { recursive: true });
    if (!fs.existsSync(dataFile)) {
      const initial = {
        executives: structuredClone(SEED_EXECUTIVES),
        applications: structuredClone(SEED_APPLICATIONS),
      };
      writeData(initial);
      return initial;
    }

    try {
      const raw = fs.readFileSync(dataFile, 'utf8');
      const parsed = JSON.parse(raw);
      if (
        !parsed ||
        !Array.isArray(parsed.executives) ||
        !Array.isArray(parsed.applications) ||
        parsed.applications.length === 0
      ) {
        const initial = {
          executives: structuredClone(SEED_EXECUTIVES),
          applications: structuredClone(SEED_APPLICATIONS),
        };
        writeData(initial);
        return initial;
      }
      return parsed;
    } catch {
      const initial = {
        executives: structuredClone(SEED_EXECUTIVES),
        applications: structuredClone(SEED_APPLICATIONS),
      };
      writeData(initial);
      return initial;
    }
  }

  function readData() {
    return ensureInitialized();
  }

  function getExecutives() {
    return readData().executives;
  }

  function getApplications() {
    return readData().applications;
  }

  function saveApplications(applications) {
    const current = readData();
    const next = {
      executives: current.executives,
      applications,
    };
    writeData(next);
    return applications;
  }

  function updateApplication(id, patch) {
    const current = readData();
    const index = current.applications.findIndex((app) => app.id === id);
    if (index === -1) return null;

    const updated = {
      ...current.applications[index],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    const nextApps = [...current.applications];
    nextApps[index] = updated;
    writeData({
      executives: current.executives,
      applications: nextApps,
    });
    return updated;
  }

  return {
    dataFile,
    ensureInitialized,
    getExecutives,
    getApplications,
    saveApplications,
    updateApplication,
  };
}

export const defaultStore = createStore();
