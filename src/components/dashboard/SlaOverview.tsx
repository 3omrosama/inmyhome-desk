import React, { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { formatNumber, formatPercent } from '../../i18n/translations';
import { PriorityLevel } from '../../types/itsm';
import { Card, CardHeader } from '../ui/Card';

const TIER_META: Array<{ priority: PriorityLevel; target: string; barColor: string }> = [
  { priority: 'critical', target: '1h', barColor: 'bg-[#EF4444]' },
  { priority: 'high', target: '4h', barColor: 'bg-[#F59E0B]' },
  { priority: 'medium', target: '8h', barColor: 'bg-[#3B82F6]' },
  { priority: 'low', target: '24h', barColor: 'bg-[#10B981]' },
];

export const SlaOverview: React.FC = () => {
  const { language, t, tickets, locationFilter, timeframe } = useApp();

  const maxDays = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : 90;

  const stats = useMemo(() => {
    const scoped = tickets.filter(
      (item) =>
        item.daysAgo <= maxDays &&
        (locationFilter === 'all' || item.locationId === locationFilter)
    );

    const breached = scoped.filter((item) => item.slaRemainingMinutes < 0).length;
    const atRisk = scoped.filter(
      (item) =>
        item.slaRemainingMinutes >= 0 &&
        item.slaRemainingMinutes <= 120 &&
        item.status !== 'resolved' &&
        item.status !== 'closed'
    ).length;

    const compliance =
      scoped.length === 0 ? 100 : ((scoped.length - breached) / scoped.length) * 100;

    const avgFirstResponse =
      scoped.length === 0
        ? 0
        : Math.round(
            scoped.reduce((sum, item) => sum + item.firstResponseMinutes, 0) / scoped.length
          );

    const avgResolution =
      scoped.length === 0
        ? 0
        : scoped.reduce((sum, item) => sum + item.resolutionHours, 0) / scoped.length;

    const tiers = TIER_META.map((meta) => {
      const subset = scoped.filter((item) => item.priority === meta.priority);
      const subsetBreached = subset.filter((item) => item.slaRemainingMinutes < 0).length;
      const pct =
        subset.length === 0
          ? null
          : ((subset.length - subsetBreached) / subset.length) * 100;
      return {
        ...meta,
        volume: subset.length,
        compliance: pct,
      };
    });

    return {
      total: scoped.length,
      breached,
      atRisk,
      compliance,
      avgFirstResponse,
      avgResolution,
      tiers,
    };
  }, [tickets, maxDays, locationFilter]);

  const kpis = [
    {
      label: t.dashboard.firstResponse,
      value:
        stats.total === 0
          ? '—'
          : language === 'ar'
            ? `${formatNumber(stats.avgFirstResponse, language)} د`
            : `${formatNumber(stats.avgFirstResponse, language)}m`,
    },
    {
      label: t.dashboard.avgResolution,
      value:
        stats.total === 0
          ? '—'
          : language === 'ar'
            ? `${stats.avgResolution.toFixed(1)} س`
            : `${stats.avgResolution.toFixed(1)}h`,
    },
    {
      label: t.dashboard.breachedTickets,
      value: formatNumber(stats.breached, language),
      tone: stats.breached > 0 ? 'text-[#B91C1C] dark:text-[#F87171]' : 'text-ink',
    },
    {
      label: t.dashboard.atRiskTickets,
      value: formatNumber(stats.atRisk, language),
      tone: stats.atRisk > 0 ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-ink',
    },
  ];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.slaOverviewTitle}
        subtitle={t.dashboard.slaOverviewSubtitle}
        action={
          <span
            className={`font-mono text-sm font-semibold tabular-nums ${
              stats.compliance >= 92
                ? 'text-[#047857] dark:text-[#34D399]'
                : 'text-[#B45309] dark:text-[#FBBF24]'
            }`}
          >
            {stats.total === 0 ? '—' : formatPercent(stats.compliance, language, 1)}
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-line px-5 py-4">
        {kpis.map((item) => (
          <div key={item.label}>
            <p className="text-[11px] text-ink-muted">{item.label}</p>
            <p
              className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${
                item.tone ?? 'text-ink'
              }`}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex-1 px-5 py-4">
        <p className="mb-3 text-xs font-medium text-ink-secondary">{t.dashboard.slaByPriority}</p>
        {stats.total === 0 ? (
          <p className="py-6 text-center text-xs text-ink-muted">{t.dashboard.noSlaData}</p>
        ) : (
          <div className="space-y-3.5">
            {stats.tiers.map((tier) => (
              <div key={tier.priority}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-ink">{t.priorities[tier.priority]}</span>
                    <span className="text-ink-muted" aria-hidden="true">·</span>
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                      {t.dashboard.target} {tier.target} ({formatNumber(tier.volume, language)})
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                    {tier.compliance === null
                      ? '—'
                      : formatPercent(tier.compliance, language, 1)}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${tier.barColor}`}
                    style={{ width: `${tier.compliance ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
};
