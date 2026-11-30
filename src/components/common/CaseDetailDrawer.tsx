import { useEffect, useRef, useState } from 'react';
import { Check, Loader2, MapPin, Mic, Phone, User, X } from 'lucide-react';
import type { Application, ApplicationStatus, Executive } from '../../types/cpv';
import { updateApplicationFindings } from '../../services/apiClient';
import { StatusBadge } from './StatusBadge';

interface CaseDetailDrawerProps {
  application: Application | null;
  executives: Executive[];
  onClose: () => void;
  onUpdated: (updated: Application) => void;
}

const ALL_STATUSES: ApplicationStatus[] = ['Pending', 'Positive', 'Negative', 'Refer to Credit'];

export function CaseDetailDrawer({
  application,
  executives,
  onClose,
  onUpdated,
}: CaseDetailDrawerProps) {
  const [assignedExecId, setAssignedExecId] = useState<string>('');
  const [status, setStatus] = useState<ApplicationStatus>('Pending');
  const [findings, setFindings] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setError(null);
    if (!application) return;

    setAssignedExecId(application.assignedExecutiveId || '');
    setStatus(application.status);
    setFindings(application.findings || '');

    const timer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [application, onClose]);

  if (!application) return null;

  const handleSave = async () => {
    setError(null);
    if (status !== 'Pending' && !findings.trim()) {
      setError('Formal findings cannot be empty for verified cases.');
      return;
    }

    setSaving(true);
    try {
      const selectedExec = executives.find((e) => e.id === assignedExecId);
      const updated = await updateApplicationFindings(application.id, {
        assignedExecutiveId: assignedExecId || null,
        assignedExecutiveName: selectedExec ? selectedExec.name : 'Unassigned',
        status,
        findings: findings.trim(),
      });
      onUpdated(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-[1px] sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-case-title"
        className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-medium text-[var(--text-muted)] tabular-nums">
                {application.id}
              </span>
              <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                {application.bankName}
              </span>
              <span className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
                {application.verificationType} Verification
              </span>
              <StatusBadge status={application.status} />
            </div>
            <h2
              id="drawer-case-title"
              className="mt-2 text-xl font-semibold text-[var(--text-primary)]"
            >
              {application.customerName}
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close case inspection"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        {/* Wide Two-Column Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Applicant Packet & Recorded Capture */}
            <div className="space-y-4 lg:col-span-5">
              <section
                aria-label="Applicant metadata"
                className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4"
              >
                <h3 className="text-xs font-medium text-[var(--text-muted)]">
                  Applicant &amp; Site Details
                </h3>
                <div className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]">
                  <MapPin
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[var(--text-primary)]">{application.address}</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)] tabular-nums">
                      {application.area} · Pincode {application.pincode}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)] tabular-nums">
                  <Phone
                    className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span>{application.phone}</span>
                </div>
                <div className="space-y-1 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-muted)] tabular-nums">
                  <p>Date Received: {application.dateReceived}</p>
                  <p>Last Updated: {new Date(application.updatedAt).toLocaleString('en-IN')}</p>
                </div>
              </section>

              <section
                aria-label="Recorded voice capture"
                className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-page)] p-4"
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <Mic className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Recorded Voice Capture (Phonetic / English)</span>
                </div>
                {application.rawTranscript ? (
                  <p className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {application.rawTranscript}
                  </p>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    No voice observation recorded yet for this case.
                  </p>
                )}
              </section>
            </div>

            {/* Right Column: Manager Assignment, Status & Findings Editor */}
            <div className="space-y-5 lg:col-span-7">
              <section aria-label="Executive assignment" className="space-y-1.5">
                <label
                  htmlFor="drawer-exec-select"
                  className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]"
                >
                  <User className="h-3.5 w-3.5 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Assigned Field Executive</span>
                </label>
                <select
                  id="drawer-exec-select"
                  value={assignedExecId}
                  onChange={(e) => setAssignedExecId(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-page)] px-3 py-2 text-base text-[var(--text-primary)] sm:text-sm"
                >
                  <option value="">Unassigned</option>
                  {executives.map((exec) => (
                    <option key={exec.id} value={exec.id}>
                      {exec.name} ({exec.areas.join(', ')})
                    </option>
                  ))}
                </select>
              </section>

              <section aria-label="Verification status" className="space-y-2">
                <span className="block text-xs font-medium text-[var(--text-secondary)]">
                  Verification Status
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Select case status">
                  {ALL_STATUSES.map((s) => {
                    const active = status === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setStatus(s)}
                        className={`min-h-[42px] rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[var(--accent-solid)] bg-[var(--accent-tint)] text-[var(--accent-ink)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section aria-label="Formal verification findings" className="space-y-1.5">
                <label
                  htmlFor="drawer-findings-editor"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Formal Bank Findings
                </label>
                <textarea
                  id="drawer-findings-editor"
                  rows={7}
                  value={findings}
                  onChange={(e) => setFindings(e.target.value)}
                  placeholder="Enter or edit formal CPV observations for bank reporting…"
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-base leading-[1.6] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] sm:text-sm"
                />
              </section>

              {error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-[var(--status-negative-border)] bg-[var(--status-negative-bg)] px-3 py-2 text-xs text-[var(--status-negative-text)]"
                >
                  {error}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-[var(--border-hairline)] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-solid)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" />
                <span>Saving…</span>
              </>
            ) : (
              <>
                <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
