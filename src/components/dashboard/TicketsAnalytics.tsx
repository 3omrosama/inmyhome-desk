import React, { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useApp } from '../../context/AppContext';
import { formatNumber, formatPercent } from '../../i18n/translations';
import { Card, CardHeader } from '../ui/Card';

const SERIES_META = [
  { key: 'open', color: '#3B82F6' },
  { key: 'in_progress', color: '#F59E0B' },
  { key: 'pending', color: '#8B5CF6' },
  { key: 'resolved', color: '#10B981' },
  { key: 'closed', color: '#64748B' },
] as const;

export const TicketsAnalytics: React.FC = () => {
  const { language, t, tickets, timeframe, locationFilter } = useApp();

  const maxDays = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : 90;

  const { data, total, resolvedPct } = useMemo(() => {
    const scoped = tickets.filter(
      (item) =>
        item.daysAgo <= maxDays &&
        (locationFilter === 'all' || item.locationId === locationFilter)
    );
    const counts = {
      open: 0,
      in_progress: 0,
      pending: 0,
      resolved: 0,
      closed: 0,
    };
    scoped.forEach((item) => {
      counts[item.status] += 1;
    });

    const chartData = SERIES_META.map((meta) => ({
      key: meta.key,
      name: t.statuses[meta.key],
      value: counts[meta.key],
      color: meta.color,
    }));

    const resolvedCount = counts.resolved + counts.closed;
    const pct = scoped.length > 0 ? Math.round((resolvedCount / scoped.length) * 100) : 0;

    return { data: chartData, total: scoped.length, resolvedPct: pct };
  }, [tickets, maxDays, locationFilter, t.statuses]);

  const activeData = data.filter((d) => d.value > 0);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.ticketsAnalyticsTitle}
        subtitle={t.dashboard.ticketsAnalyticsSubtitle}
        action={
          <span className="font-mono text-xs text-ink-muted tabular-nums">
            {t.dashboard.resolutionRate}:{' '}
            <span className="font-semibold text-[#047857] dark:text-[#34D399]">
              {formatPercent(resolvedPct, language, 0)}
            </span>
          </span>
        }
      />

      <div className="flex flex-1 flex-col items-center gap-5 px-5 pb-5 sm:flex-row">
        <div className="relative h-[196px] w-[196px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={
                  activeData.length > 0
                    ? activeData
                    : [{ name: '—', value: 1, color: '#334155' }]
                }
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={62}
                outerRadius={86}
                paddingAngle={activeData.length > 1 ? 2 : 0}
                stroke="none"
                isAnimationActive={false}
              >
                {(activeData.length > 0
                  ? activeData
                  : [{ name: '—', value: 1, color: '#334155' }]
                ).map((entry, index) => (
                  <Cell key={`${entry.name}-${index}`} fill={entry.color} />
                ))}
              </Pie>
              {activeData.length > 0 && (
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatNumber(Number(value), language),
                    String(name),
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--chart-tooltip-bg)',
                    borderColor: 'var(--chart-tooltip-border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: 'var(--text-primary)',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
                  }}
                  itemStyle={{ color: 'var(--text-primary)' }}
                />
              )}
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="font-mono text-2xl font-semibold tracking-tight text-ink tabular-nums">
              {formatNumber(total, language)}
            </span>
            <span className="mt-0.5 text-[11px] text-ink-muted">
              {t.dashboard.totalTickets}
            </span>
          </div>
        </div>

        <div className="w-full flex-1 divide-y divide-line">
          {data.map((row) => {
            const share = total > 0 ? Math.round((row.value / total) * 100) : 0;
            return (
              <div
                key={row.key}
                className="flex items-center justify-between gap-3 py-2.5 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                    style={{ backgroundColor: row.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-ink-secondary">{row.name}</span>
                </div>
                <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                  <span className="font-semibold text-ink">
                    {formatNumber(row.value, language)}
                  </span>
                  <span className="w-10 text-end text-ink-muted">
                    {formatPercent(share, language, 0)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
};
