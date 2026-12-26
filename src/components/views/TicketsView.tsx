import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PriorityLevel, TicketStatus } from '../../types/itsm';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { PriorityText, StatusText } from '../ui/StatusText';
import { EmptyState } from '../ui/EmptyState';

type TicketSort = 'newest' | 'priority' | 'sla';

const PRIORITY_RANK: Record<PriorityLevel, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const TicketsView: React.FC = () => {
  const {
    language,
    t,
    tickets,
    globalSearch,
    setGlobalSearch,
    setSelectedTicketId,
    setQuickActionModal,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'all' | TicketStatus>('all');
  const [sortBy, setSortBy] = useState<TicketSort>('newest');

  const query = globalSearch.trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = tickets.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (query) {
        const hay = `${item.id} ${item.title.en} ${item.title.ar} ${item.requester.en} ${item.requester.ar} ${item.location.en} ${item.location.ar} ${item.department.en} ${item.department.ar} ${item.assignee.en} ${item.assignee.ar}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'priority') return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (sortBy === 'sla') return a.slaRemainingMinutes - b.slaRemainingMinutes;
      return a.daysAgo - b.daysAgo;
    });
  }, [tickets, statusFilter, query, sortBy]);

  const filters: Array<'all' | TicketStatus> = [
    'all',
    'open',
    'in_progress',
    'pending',
    'resolved',
    'closed',
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">{t.nav.tickets}</h1>
          <p className="mt-0.5 text-xs text-ink-muted">{t.modules.ticketsSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setQuickActionModal('ticket')}
          className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-xs font-medium text-white transition-colors hover:bg-accent-hover whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{t.dashboard.newTicket}</span>
        </button>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-1 overflow-x-auto">
            {filters.map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-secondary hover:bg-surface-hover hover:text-ink'
                  }`}
                >
                  {st === 'all' ? t.dashboard.allFilter : t.statuses[st]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as TicketSort)}
              aria-label={t.common.sortBy}
              className="h-8 rounded-lg border border-line bg-surface-elevated px-2.5 text-xs text-ink focus:border-accent focus:outline-none"
            >
              <option value="newest">{t.modules.sortNewest}</option>
              <option value="priority">{t.modules.sortPriority}</option>
              <option value="sla">{t.modules.sortSla}</option>
            </select>

            <div className="relative flex-1 sm:flex-none">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={t.common.searchPlaceholder}
                aria-label={t.common.searchPlaceholder}
                className="h-8 w-full rounded-lg border border-line bg-surface-elevated ps-8 pe-7 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none sm:w-56"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  aria-label={t.common.searchClear}
                  className="absolute end-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title={t.common.noResultsTitle}
            subtitle={t.common.noResultsSubtitle}
            actionLabel={t.common.resetFilters}
            onAction={() => {
              setStatusFilter('all');
              setGlobalSearch('');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-start text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-elevated/60 text-ink-muted">
                  <th className="px-5 py-3 text-start font-medium">{t.table.ticketId}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.table.subject}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.common.status}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.common.priority}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.common.location}</th>
                  <th className="px-4 py-3 text-start font-medium">{t.common.assignee}</th>
                  <th className="px-5 py-3 text-end font-medium">{t.common.updated}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    tabIndex={0}
                    onClick={() => setSelectedTicketId(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedTicketId(item.id);
                      }
                    }}
                    className="cursor-pointer transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none"
                  >
                    <td className="px-5 py-3.5 font-mono text-ink-muted tabular-nums whitespace-nowrap">
                      {item.id}
                    </td>
                    <td className="max-w-xs px-4 py-3.5">
                      <p className="truncate font-medium text-ink">{item.title[language]}</p>
                      <p className="mt-0.5 text-[11px] text-ink-muted">
                        {item.requester[language]} · {item.category[language]}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusText status={item.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      <PriorityText priority={item.priority} />
                    </td>
                    <td className="px-4 py-3.5 text-ink-secondary whitespace-nowrap">
                      {item.location[language]}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <Avatar
                          src={item.assigneeAvatar}
                          alt={item.assignee[language]}
                          initials={item.assigneeInitials}
                          size="xs"
                        />
                        <span className="text-ink-secondary whitespace-nowrap">
                          {item.assignee[language]}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-end font-mono text-ink-muted tabular-nums whitespace-nowrap">
                      {item.relativeTime[language]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
