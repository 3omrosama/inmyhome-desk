import React from 'react';
import { SLA_TIERS_DATA } from '../../data/sampleData';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../i18n/translations';
import { Card, CardHeader } from '../ui/Card';

const TIER_BAR_COLOR: Record<string, string> = {
  critical: 'bg-[#EF4444]',
  high: 'bg-[#F59E0B]',
  medium: 'bg-[#3B82F6]',
  low: 'bg-[#10B981]',
};

export const SlaOverview: React.FC = () => {
  const { language, t, tickets, locationFilter } = useApp();

  const scoped =
    locationFilter === 'all'
      ? tickets
      : tickets.filter((item) => item.locationId === locationFilter);

  const breached = scoped.filter((item) => item.slaRemainingMinutes < 0).length;
  const atRisk = scoped.filter(
    (item) =>
      item.slaRemainingMinutes >= 0 &&
      item.slaRemainingMinutes <= 120 &&
      item.status !== 'resolved' &&
      item.status !== 'closed'
  ).length;

  const kpis = [
    { label: t.dashboard.firstResponse, value: language === 'ar' ? '14 د' : '14m' },
    { label: t.dashboard.avgResolution, value: language === 'ar' ? '3.4 س' : '3.4h' },
    {
      label: t.dashboard.breachedTickets,
      value: formatNumber(breached, language),
      tone: breached > 0 ? 'text-[#B91C1C] dark:text-[#F87171]' : 'text-ink',
    },
    {
      label: t.dashboard.atRiskTickets,
      value: formatNumber(atRisk, language),
      tone: atRisk > 0 ? 'text-[#B45309] dark:text-[#FBBF24]' : 'text-ink',
    },
  ];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.slaOverviewTitle}
        subtitle={t.dashboard.slaOverviewSubtitle}
        action={
          <span className="font-mono text-sm font-semibold text-[#047857] dark:text-[#34D399] tabular-nums">
            94.4%
          </span>
        }
      />

      <div className="grid grid-cols-2 gap-x-6 gap-y-3 border-y border-line px-5 py-4">
        {kpis.map((item) => (
          <div key={item.label}>
            <p className="text-[11px] text-ink-muted">{item.label}</p>
            <p className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${item.tone ?? 'text-ink'}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex-1 px-5 py-4">
        <p className="mb-3 text-xs font-medium text-ink-secondary">{t.dashboard.slaByPriority}</p>
        <div className="space-y-3.5">
          {SLA_TIERS_DATA.map((tier) => (
            <div key={tier.priority}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-ink">{t.priorities[tier.priority]}</span>
                  <span className="text-ink-muted" aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {t.dashboard.target} {tier.target}
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                  {tier.compliance.toFixed(1)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${TIER_BAR_COLOR[tier.priority]}`}
                  style={{ width: `${tier.compliance}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
};
