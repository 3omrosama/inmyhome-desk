import React from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  subtitle,
  actionLabel,
  onAction,
}) => (
  <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface-elevated text-ink-muted">
      <Inbox className="h-5 w-5" strokeWidth={1.6} />
    </div>
    <p className="text-sm font-medium text-ink">{title}</p>
    <p className="mt-1 max-w-sm text-xs text-ink-muted">{subtitle}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 whitespace-nowrap rounded-lg border border-line-strong bg-surface-elevated px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-hover"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
