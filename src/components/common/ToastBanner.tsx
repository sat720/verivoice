import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'info';
}

interface ToastBannerProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 left-4 z-50 flex justify-end sm:left-auto sm:max-w-md"
    >
      {toast ? (
        <div className="pointer-events-auto flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--text-primary)] shadow-lg">
          <div className="flex min-w-0 items-center gap-2.5">
            {toast.tone === 'success' ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[var(--status-positive-text)]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            ) : (
              <Info
                className="h-4 w-4 shrink-0 text-[var(--accent-ink)]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            )}
            <span className="truncate font-medium">{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
