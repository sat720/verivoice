import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import type { ApplicationStatus } from '../../types/cpv';

interface StatusBadgeProps {
  status: ApplicationStatus;
}

const STATUS_STYLE_MAP: Record<
  ApplicationStatus,
  { bg: string; text: string; border: string; Icon: typeof CheckCircle2 }
> = {
  Positive: {
    bg: 'bg-[var(--status-positive-bg)]',
    text: 'text-[var(--status-positive-text)]',
    border: 'border-[var(--status-positive-border)]',
    Icon: CheckCircle2,
  },
  Negative: {
    bg: 'bg-[var(--status-negative-bg)]',
    text: 'text-[var(--status-negative-text)]',
    border: 'border-[var(--status-negative-border)]',
    Icon: XCircle,
  },
  'Refer to Credit': {
    bg: 'bg-[var(--status-warn-bg)]',
    text: 'text-[var(--status-warn-text)]',
    border: 'border-[var(--status-warn-border)]',
    Icon: AlertTriangle,
  },
  Pending: {
    bg: 'bg-[var(--bg-raised)]',
    text: 'text-[var(--text-secondary)]',
    border: 'border-[var(--border-strong)]',
    Icon: Clock,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLE_MAP[status];
  const Icon = style.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1 text-xs font-medium ${style.bg} ${style.text} ${style.border}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
