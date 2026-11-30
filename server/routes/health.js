import { Router } from 'express';
import { isGeminiConfigured } from '../services/voiceProcessor.js';

export function createHealthRouter(store) {
  const router = Router();

  router.get('/health', (_req, res) => {
    const applications = store.getApplications();
    const total = applications.length;
    const pending = applications.filter((a) => a.status === 'Pending').length;
    const verified = total - pending;
    const unassigned = applications.filter(
      (a) => !a.assignedExecutiveId || a.assignedExecutiveName === 'Unassigned'
    ).length;

    const geminiConfigured = isGeminiConfigured();

    res.json({
      ok: true,
      engineMode: geminiConfigured ? 'gemini' : 'local',
      geminiConfigured,
      counts: {
        total,
        pending,
        verified,
        unassigned,
      },
    });
  });

  return router;
}
