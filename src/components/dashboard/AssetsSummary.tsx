import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ASSETS_SUMMARY_CATEGORIES } from '../../data/sampleData';
import { useApp } from '../../context/AppContext';
import { formatCurrencyEgp, formatNumber } from '../../i18n/translations';
import { Card, CardHeader } from '../ui/Card';

export const AssetsSummary: React.FC = () => {
  const { language, t, setActiveSection } = useApp();

  const totalAssets = ASSETS_SUMMARY_CATEGORIES.reduce((acc, row) => acc + row.total, 0);
  const totalActive = ASSETS_SUMMARY_CATEGORIES.reduce((acc, row) => acc + row.active, 0);
  const totalValue = ASSETS_SUMMARY_CATEGORIES.reduce((acc, row) => acc + row.valueEgp, 0);
  const utilization = Math.round((totalActive / totalAssets) * 100);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.assetsSummaryTitle}
        subtitle={t.dashboard.assetsSummarySubtitle}
        action={
          <button
            type="button"
            onClick={() => setActiveSection('assets')}
            className="inline-flex items-center gap-1 text-xs font-medium text-accent transition-colors hover:underline whitespace-nowrap"
          >
            <span>{t.common.viewAll}</span>
            <ArrowUpRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 border-y border-line px-5 py-3.5">
        <div>
          <p className="text-[11px] text-ink-muted">{t.dashboard.totalAssetValue}</p>
          <p className="mt-0.5 font-mono text-base font-semibold text-ink tabular-nums">
            {formatCurrencyEgp(totalValue, language)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-ink-muted">{t.dashboard.activeUtilization}</p>
          <p className="mt-0.5 font-mono text-base font-semibold text-[#047857] dark:text-[#34D399] tabular-nums">
            {utilization}%{' '}
            <span className="text-xs font-normal text-ink-muted">
              ({formatNumber(totalActive, language)}/{formatNumber(totalAssets, language)})
            </span>
          </p>
        </div>
      </div>

      <div className="flex-1 space-y-3.5 px-5 py-4">
        {ASSETS_SUMMARY_CATEGORIES.map((row) => {
          const pct = Math.round((row.active / row.total) * 100);
          return (
            <div key={row.key}>
              <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-ink">{t.categories[row.key]}</span>
                <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                  <span className="font-semibold text-ink">
                    {formatNumber(row.active, language)}
                  </span>
                  <span className="text-ink-muted">/ {formatNumber(row.total, language)}</span>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-hover">
                <div
                  className="h-full rounded-full bg-[#3B82F6]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
