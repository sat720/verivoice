import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../data/store.js';

describe('JSON Persistence Store', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verivoice-store-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('initializes with 3 executives and 12 seeded applications', () => {
    const store = createStore(tempDir);
    store.ensureInitialized();

    const executives = store.getExecutives();
    const applications = store.getApplications();

    assert.equal(executives.length, 3);
    assert.equal(applications.length, 12);

    const verified = applications.filter((a) => a.status !== 'Pending');
    const unassigned = applications.filter((a) => a.assignedExecutiveName === 'Unassigned');
    assert.equal(verified.length, 3);
    assert.equal(unassigned.length, 3);
  });

  it('persists application updates across store reloads', () => {
    const store1 = createStore(tempDir);
    const updated = store1.updateApplication('CPV-2026-1004', {
      status: 'Positive',
      findings: 'Verified residence at Kavuri Hills.',
      rawTranscript: 'raw voice capture',
    });

    assert.ok(updated);
    assert.equal(updated.status, 'Positive');

    const store2 = createStore(tempDir);
    const reloaded = store2.getApplications().find((a) => a.id === 'CPV-2026-1004');
    assert.equal(reloaded.status, 'Positive');
    assert.equal(reloaded.findings, 'Verified residence at Kavuri Hills.');
    assert.equal(reloaded.rawTranscript, 'raw voice capture');
  });
});
