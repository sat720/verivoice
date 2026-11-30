import { Briefcase, ChevronRight, MapPin, Mic } from 'lucide-react';
import type { Executive, RoleSession, VoiceEngineMode } from '../../types/cpv';

interface LoginScreenProps {
  executives: Executive[];
  engineMode: VoiceEngineMode;
  loading: boolean;
  onSelectRole: (session: RoleSession) => void;
}

export function LoginScreen({
  executives,
  engineMode,
  loading,
  onSelectRole,
}: LoginScreenProps) {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-solid)] text-white">
              <Mic className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                VeriVoice
              </h1>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1 text-xs text-[var(--text-secondary)]">
            <span
              className={`h-2 w-2 rounded-full ${
                engineMode === 'gemini'
                  ? 'bg-[var(--status-positive-text)]'
                  : 'bg-[var(--accent-solid)]'
              }`}
              aria-hidden="true"
            />
            <span>{engineMode === 'gemini' ? 'Gemini AI Active' : 'Local Engine Ready'}</span>
          </span>
        </div>

        <p className="mt-3 text-sm leading-[1.55] text-[var(--text-secondary)]">
          Voice-first loan field verification for Indian CPV agencies
        </p>

        <div className="mt-6 space-y-5">
          <div>
            <p className="mb-2 text-xs font-medium text-[var(--text-muted)]">
              Agency Operations Desk
            </p>
            <button
              type="button"
              onClick={() => onSelectRole({ role: 'manager' })}
              className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl bg-[var(--accent-solid)] px-4 py-3 text-left text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              <span className="flex items-center gap-3">
                <Briefcase className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>
                  <span className="block text-sm font-medium">Login as Backend Manager</span>
                  <span className="block text-xs text-indigo-100">
                    Monitor all cases, auto-assign by locality, and export CSV reports
                  </span>
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-5">
            <p className="mb-2.5 text-xs font-medium text-[var(--text-muted)]">
              Login as Field Executive
            </p>
            {loading ? (
              <div className="space-y-2">
                <div className="h-12 rounded-xl bg-[var(--bg-raised)]" />
                <div className="h-12 rounded-xl bg-[var(--bg-raised)]" />
                <div className="h-12 rounded-xl bg-[var(--bg-raised)]" />
              </div>
            ) : (
              <div className="space-y-2">
                {executives.map((exec) => (
                  <button
                    key={exec.id}
                    type="button"
                    onClick={() => onSelectRole({ role: 'executive', executive: exec })}
                    className="flex min-h-[48px] w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-2.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-raised)]"
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-[var(--text-primary)]">
                        {exec.name}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1 text-xs text-[var(--text-muted)]">
                        <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                        <span className="truncate">{exec.areas.join(', ')}</span>
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="mt-6 border-t border-[var(--border-hairline)] pt-4 text-xs leading-relaxed text-[var(--text-muted)]">
          {engineMode === 'gemini'
            ? 'Gemini 2.5 Flash audio and multilingual cleanup is active.'
            : 'Local Voice Engine Active — set GEMINI_API_KEY in .env for LLM mode.'}
        </p>
      </div>
    </main>
  );
}
