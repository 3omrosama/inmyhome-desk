import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrencyEgp } from '../../i18n/translations';
import { Card, CardHeader } from '../ui/Card';
import { StatusText } from '../ui/StatusText';
import { EmptyState } from '../ui/EmptyState';

interface RequestedItemsProps {
  ignoreDashboardFilters?: boolean;
}

export const RequestedItems: React.FC<RequestedItemsProps> = ({
  ignoreDashboardFilters = false,
}) => {
  const {
    language,
    t,
    requests,
    updateRequestStatus,
    setActiveSection,
    locationFilter,
    setLocationFilter,
    timeframe,
  } = useApp();

  const maxDays = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : 90;

  const scoped = ignoreDashboardFilters
    ? requests
    : requests.filter(
        (r) =>
          r.daysAgo <= maxDays &&
          (locationFilter === 'all' || r.locationId === locationFilter)
      );

  const displayRequests = scoped.slice(0, ignoreDashboardFilters ? 10 : 4);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.requestedItemsTitle}
        subtitle={t.dashboard.requestedItemsSubtitle}
        action={
          !ignoreDashboardFilters ? (
            <button
              type="button"
              onClick={() => setActiveSection('inventory')}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent transition-colors hover:underline whitespace-nowrap"
            >
              <span>{t.common.viewAll}</span>
              <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
            </button>
          ) : undefined
        }
      />

      {displayRequests.length === 0 ? (
        <EmptyState
          title={t.dashboard.noRequestsTitle}
          subtitle={t.dashboard.noRequestsSubtitle}
          actionLabel={
            !ignoreDashboardFilters && locationFilter !== 'all'
              ? t.common.resetFilters
              : undefined
          }
          onAction={
            !ignoreDashboardFilters && locationFilter !== 'all'
              ? () => setLocationFilter('all')
              : undefined
          }
        />
      ) : (
        <ul className="flex-1 divide-y divide-line">
          {displayRequests.map((req) => (
            <li key={req.id} className="px-5 py-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-ink">
                    {req.itemName[language]}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-ink-muted">
                    <span className="font-mono tabular-nums">{req.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{req.requester[language]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrencyEgp(req.estimatedCostEgp, language)}
                    </span>
                  </div>
                </div>
                <StatusText status={req.status} className="text-[11px]" />
              </div>

              {req.status === 'pending_approval' && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateRequestStatus(req.id, 'approved')}
                    className="rounded-md bg-accent px-3 py-1 text-[11px] font-medium text-white transition-colors hover:bg-accent-hover whitespace-nowrap"
                  >
                    {t.common.approve}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateRequestStatus(req.id, 'declined')}
                    className="rounded-md border border-line bg-surface-elevated px-3 py-1 text-[11px] font-medium text-[#B91C1C] transition-colors hover:bg-surface-hover dark:text-[#F87171] whitespace-nowrap"
                  >
                    {t.common.decline}
                  </button>
                </div>
              )}

              {req.status === 'approved' && (
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateRequestStatus(req.id, 'ordered')}
                    className="rounded-md border border-line bg-surface-elevated px-3 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink whitespace-nowrap"
                  >
                    {t.common.markOrdered}
                  </button>
                </div>
              )}

              {req.status === 'ordered' && (
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateRequestStatus(req.id, 'fulfilled')}
                    className="rounded-md border border-line bg-surface-elevated px-3 py-1 text-[11px] font-medium text-[#047857] transition-colors hover:bg-surface-hover dark:text-[#34D399] whitespace-nowrap"
                  >
                    {t.common.markFulfilled}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};
