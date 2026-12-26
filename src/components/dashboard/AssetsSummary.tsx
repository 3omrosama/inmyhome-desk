import React, { useMemo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrencyEgp, formatNumber, formatPercent } from '../../i18n/translations';
import { AssetCategoryKey } from '../../types/itsm';
import { Card, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

const ASSET_CATEGORIES: AssetCategoryKey[] = [
  'laptops',
  'monitors',
  'networking',
  'servers',
  'mobile',
];

export const AssetsSummary: React.FC = () => {
  const { language, t, assets, locationFilter, setLocationFilter, setActiveSection } = useApp();

  const summary = useMemo(() => {
    const scoped =
      locationFilter === 'all'
        ? assets
        : assets.filter((item) => item.locationId === locationFilter);

    const totalAssets = scoped.length;
    const totalActive = scoped.filter((item) => item.status === 'in_use').length;
    const totalValue = scoped.reduce((sum, item) => sum + item.valueEgp, 0);
    const utilization = totalAssets > 0 ? Math.round((totalActive / totalAssets) * 100) : 0;

    const byCategory = ASSET_CATEGORIES.map((key) => {
      const catItems = scoped.filter((item) => item.categoryKey === key);
      const active = catItems.filter((item) => item.status === 'in_use').length;
      return {
        key,
        total: catItems.length,
        active,
      };
    }).filter((row) => row.total > 0);

    return { totalAssets, totalActive, totalValue, utilization, byCategory };
  }, [assets, locationFilter]);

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

      {summary.totalAssets === 0 ? (
        <EmptyState
          title={t.dashboard.noAssetsTitle}
          subtitle={t.dashboard.noAssetsSubtitle}
          actionLabel={locationFilter !== 'all' ? t.common.resetFilters : undefined}
          onAction={locationFilter !== 'all' ? () => setLocationFilter('all') : undefined}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 border-y border-line px-5 py-3.5">
            <div>
              <p className="text-[11px] text-ink-muted">{t.dashboard.totalAssetValue}</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-ink tabular-nums">
                {formatCurrencyEgp(summary.totalValue, language)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-ink-muted">{t.dashboard.activeUtilization}</p>
              <p className="mt-0.5 font-mono text-base font-semibold text-[#047857] dark:text-[#34D399] tabular-nums">
                {formatPercent(summary.utilization, language, 0)}{' '}
                <span className="text-xs font-normal text-ink-muted">
                  ({formatNumber(summary.totalActive, language)}/
                  {formatNumber(summary.totalAssets, language)})
                </span>
              </p>
            </div>
          </div>

          <div className="flex-1 space-y-3.5 px-5 py-4">
            {summary.byCategory.map((row) => {
              const pct = row.total > 0 ? Math.round((row.active / row.total) * 100) : 0;
              return (
                <div key={row.key}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-ink">{t.categories[row.key]}</span>
                    <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
                      <span className="font-semibold text-ink">
                        {formatNumber(row.active, language)}
                      </span>
                      <span className="text-ink-muted">
                        / {formatNumber(row.total, language)}
                      </span>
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
        </>
      )}
    </Card>
  );
};
