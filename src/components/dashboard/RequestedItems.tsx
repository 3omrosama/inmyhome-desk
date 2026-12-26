import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrencyEgp } from '../../i18n/translations';
import { Card, CardHeader } from '../ui/Card';
import { StatusText } from '../ui/StatusText';

export const RequestedItems: React.FC = () => {
  const { language, t, requests, updateRequestStatus, setActiveSection, locationFilter } = useApp();

  const scoped =
    locationFilter === 'all'
      ? requests
      : requests.filter((r) => r.locationId === locationFilter);
  const displayRequests = (scoped.length > 0 ? scoped : requests).slice(0, 4);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.requestedItemsTitle}
        subtitle={t.dashboard.requestedItemsSubtitle}
        action={
          <button
            type="button"
            onClick={() => setActiveSection('inventory')}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent transition-colors hover:underline whitespace-nowrap"
          >
            <span>{t.common.viewAll}</span>
            <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
          </button>
        }
      />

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
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateRequestStatus(req.id, 'approved')}
                  className="rounded-md bg-accent px-3 py-1 text-[11px] font-medium text-white transition-colors hover:bg-accent-hover whitespace-nowrap"
                >
                  {t.common.approve}
                </button>
                <button
                  type="button"
                  onClick={() => updateRequestStatus(req.id, 'ordered')}
                  className="rounded-md border border-line bg-surface-elevated px-3 py-1 text-[11px] font-medium text-ink-secondary transition-colors hover:bg-surface-hover hover:text-ink whitespace-nowrap"
                >
                  {t.statuses.ordered}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
};
