import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../data/store.js';
import { createApp } from '../index.js';

describe('VeriVoice REST API & Zero-Key Voice Engine', () => {
  let tempDir;
  let server;
  let baseUrl;
  let originalGeminiKey;

  beforeEach(async () => {
    originalGeminiKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'verivoice-api-'));
    const store = createStore(tempDir);
    const app = createApp(store);

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  afterEach(async () => {
    if (originalGeminiKey !== undefined) {
      process.env.GEMINI_API_KEY = originalGeminiKey;
    }
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('GET /api/health reports local mode and seeded counts without API key', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.engineMode, 'local');
    assert.equal(data.geminiConfigured, false);
    assert.deepEqual(data.counts, {
      total: 12,
      pending: 9,
      verified: 3,
      unassigned: 3,
    });
  });

  it('GET /api/applications supports executive RBAC filtering & POST auto-assign assigns 3 cases', async () => {
    const raviBefore = await fetch(`${baseUrl}/api/applications?executiveId=exec-ravi`).then((r) =>
      r.json()
    );
    assert.equal(raviBefore.applications.length, 3);

    const assignRes = await fetch(`${baseUrl}/api/applications/auto-assign`, {
      method: 'POST',
    });
    assert.equal(assignRes.status, 200);
    const assignData = await assignRes.json();
    assert.equal(assignData.assignedCount, 3);
    assert.deepEqual(assignData.assignedIds.sort(), [
      'CPV-2026-1010',
      'CPV-2026-1011',
      'CPV-2026-1012',
    ]);

    const raviAfter = await fetch(`${baseUrl}/api/applications?executiveId=exec-ravi`).then((r) =>
      r.json()
    );
    assert.equal(raviAfter.applications.length, 4);
  });

  it('POST /api/voice/process cleans English self-corrections accurately (Sample 1)', async () => {
    const transcript =
      'Uh visited flat 302 Sai Residency, met wife, sorry met husband Rajesh Kumar, he confirmed applicant stays here, rented house no wait own house staying for 6 years, neighbor Ramesh also confirmed, everything looks good positive.';

    const res = await fetch(`${baseUrl}/api/voice/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        verificationType: 'Residence',
        area: 'Madhapur',
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();

    assert.equal(data.mode, 'local');
    assert.equal(data.recommendedStatus, 'Positive');
    assert.match(data.cleanFindings, /Rajesh Kumar/i);
    assert.doesNotMatch(data.cleanFindings, /\bwife\b/i);
    assert.match(data.cleanFindings, /self-owned/i);
    assert.doesNotMatch(data.cleanFindings, /\brented\b/i);
    assert.match(data.cleanFindings, /6 years/i);
    assert.match(data.cleanFindings, /Ramesh/i);
  });

  it('POST /api/voice/process translates Telugu/Tenglish & resolves self-corrections (Sample 2)', async () => {
    const transcript =
      'Intiki vellanu, applicant ledu, mother ni kalisanu, sorry father Venkat Rao ni kalisanu, own house 8 years nunchi ikkade untunnaru, pakkinti vallu kuda confirm chesaru, antha correct ga undi.';

    const res = await fetch(`${baseUrl}/api/voice/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        verificationType: 'Residence',
        area: 'Kondapur',
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();

    assert.equal(data.mode, 'local');
    assert.match(data.detectedLanguage, /Tenglish|Telugu/i);
    assert.equal(data.recommendedStatus, 'Positive');
    assert.match(data.cleanFindings, /father.*Venkat Rao/i);
    assert.doesNotMatch(data.cleanFindings, /\bmother\b/i);
    assert.match(data.cleanFindings, /self-owned/i);
    assert.match(data.cleanFindings, /8 years/i);
    assert.match(data.cleanFindings, /neighbor/i);
  });

  it('POST /api/voice/process handles Negative vacated/locked office cases (Sample 3)', async () => {
    const transcript =
      'Visited office address in Kukatpally, um shop was locked, actually watchman told they vacated 3 months back, phone also not reachable, address mismatch negative.';

    const res = await fetch(`${baseUrl}/api/voice/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        verificationType: 'Office',
        area: 'Kukatpally',
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();

    assert.equal(data.recommendedStatus, 'Negative');
    assert.match(data.cleanFindings, /locked/i);
    assert.match(data.cleanFindings, /vacated.*3 months/i);
    assert.match(data.cleanFindings, /unreachable/i);
    assert.match(data.cleanFindings, /mismatch/i);
  });

  it('POST /api/voice/process detects Hindi/Hinglish and resolves negation + saal duration', async () => {
    const transcript =
      'Ghar gaye the Begumpet mein, um kiraye ka ghar nahi apna ghar hai, 5 saal se reh rahe hain, padosi ne confirm kiya, sab theek hai.';

    const res = await fetch(`${baseUrl}/api/voice/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript,
        verificationType: 'Residence',
        area: 'Begumpet',
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();

    assert.equal(data.detectedLanguage, 'Hindi / Hinglish');
    assert.equal(data.recommendedStatus, 'Positive');
    assert.match(data.cleanFindings, /self-owned/i);
    assert.doesNotMatch(data.cleanFindings, /rented/i);
    assert.match(data.cleanFindings, /5 years/i);
    assert.match(data.cleanFindings, /neighbor/i);
  });

  it('PATCH /api/applications/:id updates status, findings, and persists across queries', async () => {
    const patchRes = await fetch(`${baseUrl}/api/applications/CPV-2026-1004`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'Refer to Credit',
        findings: 'Applicant unavailable; further verification recommended.',
        rawTranscript: 'raw audio note',
      }),
    });
    assert.equal(patchRes.status, 200);
    const patched = await patchRes.json();
    assert.equal(patched.application.status, 'Refer to Credit');

    const checkRes = await fetch(`${baseUrl}/api/applications?q=CPV-2026-1004`).then((r) =>
      r.json()
    );
    assert.equal(checkRes.applications[0].status, 'Refer to Credit');
    assert.equal(
      checkRes.applications[0].findings,
      'Applicant unavailable; further verification recommended.'
    );
  });

  it('POST /api/voice/process handles comma-free lowercase Chrome speech and transliterates Telugu/Hindi raw capture to Romanized script', async () => {
    const commaFreeEnglish =
      'visited flat 302 sai residency met wife sorry met husband rajesh kumar he confirmed applicant stays here rented house no wait own house staying for 6 years neighbor ramesh also confirmed everything looks good';

    const enRes = await fetch(`${baseUrl}/api/voice/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: commaFreeEnglish, verificationType: 'Residence', area: 'Madhapur' }),
    }).then((r) => r.json());

    assert.equal(enRes.recommendedStatus, 'Positive');
    assert.match(enRes.cleanFindings, /Rajesh Kumar/i);
    assert.doesNotMatch(enRes.cleanFindings, /\bwife\b/i);
    assert.match(enRes.cleanFindings, /self-owned/i);
    assert.match(enRes.cleanFindings, /Ramesh/i);

    const teluguUnicode = 'ఇంటికి వెళ్ళాను తల్లిని కలిశాను sorry తండ్రిని కలిశాను సొంత ఇల్లు 7 సంవత్సరాలు పక్కింటి వాళ్ళు నిర్ధారించారు';
    const teRes = await fetch(`${baseUrl}/api/voice/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: teluguUnicode, verificationType: 'Residence', area: 'Madhapur' }),
    }).then((r) => r.json());

    assert.doesNotMatch(teRes.rawTranscript, /[\u0C00-\u0C7F]/);
    assert.match(teRes.cleanFindings, /father/i);
    assert.match(teRes.cleanFindings, /self-owned/i);
    assert.match(teRes.cleanFindings, /7 years/i);
    assert.match(teRes.cleanFindings, /neighbor/i);
    assert.doesNotMatch(teRes.cleanFindings, /\(Vallu\)|\(Ne\)/i);

    const commaTriggerSpeech =
      'visited flat number 204 gautami enclave kondapur, met mother, sorry, met father suresh chaturvedi, rented house, no, wait, own house staying for 5 years, neighbor anita confirmed';
    const commaRes = await fetch(`${baseUrl}/api/voice/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: commaTriggerSpeech, verificationType: 'Residence', area: 'Kondapur' }),
    }).then((r) => r.json());

    assert.match(commaRes.cleanFindings, /Flat Number 204|Flat 204/i);
    assert.match(commaRes.cleanFindings, /father, Suresh Chaturvedi/i);
    assert.doesNotMatch(commaRes.cleanFindings, /mother/i);
    assert.match(commaRes.cleanFindings, /self-owned/i);

    const localOverrideRes = await fetch(`${baseUrl}/api/voice/process`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        transcript: 'Visited house in Madhapur, own house 3 years, everything looks good',
        preferredMode: 'local',
      }),
    }).then((r) => r.json());
    assert.equal(localOverrideRes.mode, 'local');
  });
});
