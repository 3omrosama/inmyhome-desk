import React from 'react';
import { MapPin, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TimeframeFilter } from '../../types/itsm';
import { WelcomeCard } from './WelcomeCard';
import { QuickActions } from './QuickActions';
import { TicketsAnalytics } from './TicketsAnalytics';
import { InventoryAnalytics } from './InventoryAnalytics';
import { SlaOverview } from './SlaOverview';
import { RecentTicketsFeed } from './RecentTicketsFeed';
import { TasksOverview } from './TasksOverview';
import { RequestedItems } from './RequestedItems';
import { AssetsSummary } from './AssetsSummary';
import { NotificationsPanel } from './NotificationsPanel';

export const DashboardView: React.FC = () => {
  const {
    language,
    t,
    locations,
    timeframe,
    setTimeframe,
    locationFilter,
    setLocationFilter,
    globalSearch,
    setGlobalSearch,
  } = useApp();

  const timeframeOptions: TimeframeFilter[] = ['7d', '30d', '90d'];
  const hasActiveFilters =
    locationFilter !== 'all' || timeframe !== '30d' || globalSearch.trim().length > 0;

  return (
    <div className="space-y-5">
      {/* Compact Executive Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs text-ink-muted">{t.dashboard.pageSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Location Filter (workspace-scoped) */}
          <div className="relative flex items-center">
            <MapPin
              className="pointer-events-none absolute start-2.5 h-3.5 w-3.5 text-ink-muted"
              strokeWidth={1.7}
            />
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              aria-label={t.common.location}
              className="h-9 rounded-lg border border-line bg-surface ps-8 pe-7 text-xs font-medium text-ink transition-colors hover:border-line-strong focus:border-accent focus:outline-none"
            >
              <option value="all">{t.common.allLocations}</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name[language]}
                </option>
              ))}
            </select>
          </div>

          {/* Timeframe Segmented Control */}
          <div
            role="group"
            aria-label={t.a11y.timeframeFilter}
            className="inline-flex h-9 items-center rounded-lg border border-line bg-surface p-0.5"
          >
            {timeframeOptions.map((tf) => {
              const active = timeframe === tf;
              return (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`h-full rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-accent-soft text-accent'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {t.timeframes[tf]}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setLocationFilter('all');
                setTimeframe('30d');
                setGlobalSearch('');
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-hover hover:text-ink whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{t.common.resetFilters}</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 1: Welcome Card + Quick Actions */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-stretch">
        <div className="xl:col-span-8">
          <WelcomeCard />
        </div>
        <div className="xl:col-span-4">
          <QuickActions />
        </div>
      </div>

      {/* Row 2: Tickets Doughnut Analytics + Inventory Bar Analytics */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5">
          <TicketsAnalytics />
        </div>
        <div className="lg:col-span-7">
          <InventoryAnalytics />
        </div>
      </div>

      {/* Row 3: SLA Overview + Recent Tickets Feed */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5">
          <SlaOverview />
        </div>
        <div className="lg:col-span-7">
          <RecentTicketsFeed />
        </div>
      </div>

      {/* Row 4: Tasks Overview + Requested Items + Assets Summary */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-12 items-stretch">
        <div className="xl:col-span-4">
          <TasksOverview />
        </div>
        <div className="xl:col-span-4">
          <RequestedItems />
        </div>
        <div className="md:col-span-2 xl:col-span-4">
          <AssetsSummary />
        </div>
      </div>

      {/* Row 5: Notifications Panel */}
      <NotificationsPanel />
    </div>
  );
};
