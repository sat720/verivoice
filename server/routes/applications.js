import { Router } from 'express';
import { autoAssignUnassigned } from '../services/assignmentService.js';

const VALID_STATUSES = new Set(['Pending', 'Positive', 'Negative', 'Refer to Credit']);

export function createApplicationsRouter(store) {
  const router = Router();

  router.get('/executives', (_req, res) => {
    res.json({ executives: store.getExecutives() });
  });

  router.get('/applications', (req, res) => {
    const { executiveId, bankName, status, area, q } = req.query;
    const allApps = store.getApplications();

    const filtered = allApps.filter((app) => {
      if (executiveId && app.assignedExecutiveId !== executiveId) return false;
      if (bankName && bankName !== 'All' && app.bankName !== bankName) return false;
      if (status && status !== 'All' && app.status !== status) return false;
      if (area && area !== 'All' && app.area !== area) return false;
      if (q && String(q).trim()) {
        const needle = String(q).trim().toLowerCase();
        const haystack = `${app.id} ${app.customerName} ${app.address} ${app.area} ${app.bankName}`.toLowerCase();
        if (!haystack.includes(needle)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const pending = filtered.filter((a) => a.status === 'Pending').length;
    const verified = total - pending;

    res.json({
      applications: filtered,
      stats: { total, pending, verified },
    });
  });

  router.post('/applications/auto-assign', (_req, res) => {
    const executives = store.getExecutives();
    const applications = store.getApplications();

    const result = autoAssignUnassigned(applications, executives);
    if (result.assignedCount > 0) {
      store.saveApplications(result.applications);
    }

    res.json(result);
  });

  router.patch('/applications/:id', (req, res) => {
    const { id } = req.params;
    const {
      status,
      findings,
      rawTranscript,
      assignedExecutiveId,
      assignedExecutiveName,
    } = req.body || {};

    if (status !== undefined && !VALID_STATUSES.has(status)) {
      return res.status(400).json({
        error: 'Invalid status. Must be Pending, Positive, Negative, or Refer to Credit.',
      });
    }

    const patch = {};
    if (status !== undefined) patch.status = status;
    if (typeof findings === 'string') {
      const trimmedFindings = findings.trim();
      if (status && status !== 'Pending' && !trimmedFindings) {
        return res.status(400).json({
          error: 'Formal findings text cannot be empty for verified cases.',
        });
      }
      patch.findings = trimmedFindings;
    }
    if (typeof rawTranscript === 'string') patch.rawTranscript = rawTranscript;
    if (assignedExecutiveId !== undefined) {
      patch.assignedExecutiveId = assignedExecutiveId || null;
      if (assignedExecutiveId === null || assignedExecutiveId === '') {
        patch.assignedExecutiveName = 'Unassigned';
      } else if (typeof assignedExecutiveName === 'string' && assignedExecutiveName.trim()) {
        patch.assignedExecutiveName = assignedExecutiveName.trim();
      } else {
        const exec = store.getExecutives().find((e) => e.id === assignedExecutiveId);
        if (exec) patch.assignedExecutiveName = exec.name;
      }
    }

    const updated = store.updateApplication(id, patch);

    if (!updated) {
      return res.status(404).json({ error: `Application ${id} not found.` });
    }

    return res.json({ application: updated });
  });

  return router;
}
