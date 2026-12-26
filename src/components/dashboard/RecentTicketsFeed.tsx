import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Card, CardHeader } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { PriorityText, StatusText } from '../ui/StatusText';
import { EmptyState } from '../ui/EmptyState';
import { formatMinutesDuration } from '../../utils/domainUtils';

type FeedTab = 'all' | 'open' | 'in_progress' | 'resolved';

export const RecentTicketsFeed: React.FC = () => {
  const {
    language,
    t,
    tickets,
    timeframe,
    locationFilter,
    setLocationFilter,
    globalSearch,
    setSelectedTicketId,
    setActiveSection,
    setGlobalSearch,
  } = useApp();

  const [tab, setTab] = useState<FeedTab>('all');
  const maxDays = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : 90;

  const rows = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return tickets
      .filter((item) => {
        if (item.daysAgo > maxDays) return false;
        if (locationFilter !== 'all' && item.locationId !== locationFilter) return false;
        if (tab === 'open' && item.status !== 'open') return false;
        if (tab === 'in_progress' && item.status !== 'in_progress' && item.status !== 'pending')
          return false;
        if (tab === 'resolved' && item.status !== 'resolved' && item.status !== 'closed')
          return false;
        if (q) {
          const hay = `${item.id} ${item.title.en} ${item.title.ar} ${item.requester.en} ${item.requester.ar} ${item.department.en} ${item.department.ar} ${item.location.en} ${item.location.ar}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice(0, 6);
  }, [tickets, maxDays, locationFilter, tab, globalSearch]);

  const tabs: Array<{ key: FeedTab; label: string }> = [
    { key: 'all', label: t.dashboard.allFilter },
    { key: 'open', label: t.statuses.open },
    { key: 'in_progress', label: t.statuses.in_progress },
    { key: 'resolved', label: t.statuses.resolved },
  ];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.recentTicketsTitle}
        subtitle={t.dashboard.recentTicketsSubtitle}
        action={
          <button
            type="button"
            onClick={() => setActiveSection('tickets')}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent transition-colors hover:underline whitespace-nowrap"
          >
            <span>{t.common.viewAll}</span>
            <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
          </button>
        }
      />

      <div className="flex items-center gap-1 overflow-x-auto border-b border-line px-5 pb-3">
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-accent-soft text-accent'
                  : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title={t.common.noResultsTitle}
          subtitle={t.common.noResultsSubtitle}
          actionLabel={t.common.resetFilters}
          onAction={() => {
            setTab('all');
            setGlobalSearch('');
            setLocationFilter('all');
          }}
        />
      ) : (
        <div className="divide-y divide-line">
          {rows.map((ticket) => {
            const breached = ticket.slaRemainingMinutes < 0;
            return (
              <button
                key={ticket.id}
                type="button"
                onClick={() => setSelectedTicketId(ticket.id)}
                className="flex w-full items-start justify-between gap-4 px-5 py-3.5 text-start transition-colors hover:bg-surface-hover"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-mono text-[11px] font-medium text-ink-muted tabular-nums">
                      {ticket.id}
                    </span>
                    <span className="text-ink-muted" aria-hidden="true">·</span>
                    <PriorityText priority={ticket.priority} />
                    <span className="text-ink-muted" aria-hidden="true">·</span>
                    <StatusText status={ticket.status} />
                    {breached && (
                      <>
                        <span className="text-ink-muted" aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] font-medium text-[#B91C1C] dark:text-[#F87171] tabular-nums">
                          {t.dashboard.breachedBy} {formatMinutesDuration(ticket.slaRemainingMinutes, language)}
                        </span>
                      </>
                    )}
                  </div>
                  <p className="mt-1 truncate text-[13px] font-medium text-ink">
                    {ticket.title[language]}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-ink-muted">
                    <span>{ticket.requester[language]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ticket.location[language]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{ticket.relativeTime[language]}</span>
                  </div>
                </div>

                <div className="hidden shrink-0 items-center gap-2 pt-1 sm:flex">
                  <Avatar
                    src={ticket.assigneeAvatar}
                    alt={ticket.assignee[language]}
                    initials={ticket.assigneeInitials}
                    size="xs"
                  />
                  <span className="text-[11px] text-ink-secondary">
                    {ticket.assignee[language]}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
};
