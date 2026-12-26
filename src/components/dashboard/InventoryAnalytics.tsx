import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { formatNumber } from '../../i18n/translations';
import { InventoryCategoryKey } from '../../types/itsm';
import { Card, CardHeader } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';

const CATEGORY_ORDER: InventoryCategoryKey[] = [
  'laptops',
  'monitors',
  'networking',
  'peripherals',
  'spare_parts',
  'licenses',
];

export const InventoryAnalytics: React.FC = () => {
  const { language, t, isRtl, inventory, locationFilter, setLocationFilter } = useApp();

  const { chartData, hasItems } = useMemo(() => {
    const scoped =
      locationFilter === 'all'
        ? inventory
        : inventory.filter((item) => item.locationId === locationFilter);

    const grouped = new Map<
      InventoryCategoryKey,
      { inStock: number; lowStock: number; outOfStock: number }
    >();

    CATEGORY_ORDER.forEach((key) => {
      grouped.set(key, { inStock: 0, lowStock: 0, outOfStock: 0 });
    });

    scoped.forEach((item) => {
      const bucket = grouped.get(item.categoryKey);
      if (!bucket) return;
      if (item.status === 'in_stock') {
        bucket.inStock += item.quantity;
      } else if (item.status === 'low_stock') {
        bucket.lowStock += item.quantity;
      } else {
        // Count deficit units needed to reach minimum threshold for out-of-stock visibility
        bucket.outOfStock += Math.max(1, item.minThreshold);
      }
    });

    const rows = CATEGORY_ORDER.map((key) => {
      const bucket = grouped.get(key) ?? { inStock: 0, lowStock: 0, outOfStock: 0 };
      return {
        key,
        name: t.categories[key],
        inStock: bucket.inStock,
        lowStock: bucket.lowStock,
        outOfStock: bucket.outOfStock,
      };
    }).filter((row) => row.inStock > 0 || row.lowStock > 0 || row.outOfStock > 0);

    return { chartData: rows, hasItems: scoped.length > 0 };
  }, [inventory, locationFilter, t.categories]);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title={t.dashboard.inventoryAnalyticsTitle}
        subtitle={t.dashboard.inventoryAnalyticsSubtitle}
        action={
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-secondary">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#3B82F6]" aria-hidden="true" />
              {t.dashboard.inStockLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#F59E0B]" aria-hidden="true" />
              {t.dashboard.lowStockLabel}
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-[#EF4444]" aria-hidden="true" />
              {t.dashboard.outOfStockLabel}
            </span>
          </div>
        }
      />

      {!hasItems ? (
        <EmptyState
          title={t.dashboard.noInventoryTitle}
          subtitle={t.dashboard.noInventorySubtitle}
          actionLabel={t.common.resetFilters}
          onAction={() => setLocationFilter('all')}
        />
      ) : (
        <div className="h-[228px] w-full px-3 pb-4" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={isRtl ? [...chartData].reverse() : chartData}
              margin={{ top: 8, right: 12, left: -14, bottom: 4 }}
              barGap={3}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => formatNumber(v, language)}
                tick={{ fill: 'var(--chart-axis)', fontSize: 11 }}
              />
              <Tooltip
                cursor={{ fill: 'var(--bg-surface-hover)', opacity: 0.45 }}
                formatter={(value: unknown, name: unknown) => [
                  `${formatNumber(Number(value), language)} ${t.common.units}`,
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
              <Bar
                dataKey="inStock"
                name={t.dashboard.inStockLabel}
                fill="#3B82F6"
                radius={[3, 3, 0, 0]}
                maxBarSize={18}
                isAnimationActive={false}
              />
              <Bar
                dataKey="lowStock"
                name={t.dashboard.lowStockLabel}
                fill="#F59E0B"
                radius={[3, 3, 0, 0]}
                maxBarSize={18}
                isAnimationActive={false}
              />
              <Bar
                dataKey="outOfStock"
                name={t.dashboard.outOfStockLabel}
                fill="#EF4444"
                radius={[3, 3, 0, 0]}
                maxBarSize={18}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
};
