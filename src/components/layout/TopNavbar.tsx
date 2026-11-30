import { ArrowLeftRight, Mic } from 'lucide-react';
import type { RoleSession, VoiceEngineMode } from '../../types/cpv';

interface TopNavbarProps {
  session: RoleSession;
  engineMode: VoiceEngineMode;
  geminiConfigured: boolean;
  onChangeEngineMode: (mode: VoiceEngineMode) => void;
  onSwitchRole: () => void;
}

export function TopNavbar({
  session,
  engineMode,
  geminiConfigured,
  onChangeEngineMode,
  onSwitchRole,
}: TopNavbarProps) {
  const roleLabel =
    session.role === 'manager'
      ? 'Backend Manager'
      : `Field Executive · ${session.executive.name}`;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex min-h-[60px] max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-solid)] text-white">
              <Mic className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
              VeriVoice
            </span>
          </div>
          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-[var(--border-strong)] sm:inline-block"
          />
          <span className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
            {roleLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="group"
            aria-label="Voice processing engine"
            className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-1"
          >
            <button
              type="button"
              aria-pressed={engineMode === 'local'}
              onClick={() => onChangeEngineMode('local')}
              className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                engineMode === 'local'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  engineMode === 'local' ? 'bg-[var(--accent-solid)]' : 'bg-[var(--border-strong)]'
                }`}
                aria-hidden="true"
              />
              <span>Local Engine</span>
            </button>

            <button
              type="button"
              aria-pressed={engineMode === 'gemini'}
              aria-disabled={!geminiConfigured}
              onClick={() => onChangeEngineMode('gemini')}
              title={
                geminiConfigured
                  ? 'Use live Gemini LLM for audio and multilingual cleanup'
                  : 'Gemini AI unavailable — GEMINI_API_KEY not set in .env'
              }
              className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                engineMode === 'gemini'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : geminiConfigured
                  ? 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] opacity-60 hover:opacity-90'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  engineMode === 'gemini'
                    ? 'bg-[var(--status-positive-text)]'
                    : geminiConfigured
                    ? 'bg-[var(--border-strong)]'
                    : 'bg-[var(--status-negative-text)]'
                }`}
                aria-hidden="true"
              />
              <span>{geminiConfigured ? 'Gemini AI' : 'Gemini AI (Key Not Set)'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onSwitchRole}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-raised)]"
          >
            <ArrowLeftRight className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
            <span>Switch Role</span>
          </button>
        </div>
      </div>
    </header>
  );
}
